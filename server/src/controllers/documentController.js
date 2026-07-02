// server/src/controllers/documentController.js
const { extractText } = require('../services/extractionService');
const { classifyDocument, extractSpecifications } = require('../services/aiService');
const { getDepartmentForCategory } = require('../config/departments');
const { CONFIDENCE_THRESHOLD } = require('../config');
const {
    insertDocument,
    updateDocument,
    getAllDocuments,
    getDocumentById,
} = require('../models/documentStore');

// Full pipeline: extract text -> classify -> auto-route or send to human review.
async function classifyUpload(req, res, next) {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    try {
        const { text, method, confidence: extractionConfidence } = await extractText(req.file.path);
        const { category, confidence, specifications, summary } = await classifyDocument(text);
        const department = getDepartmentForCategory(category);
        const status = confidence >= CONFIDENCE_THRESHOLD ? 'auto_routed' : 'human_review';

        const doc = await insertDocument({
            fileName: req.file.originalname,
            filePath: req.file.path,
            extractionMethod: method,
            extractionConfidence,
            extractedText: text,
            classification: { category, department, confidence, specifications, summary },
            status,
        });

        res.json({ success: true, document: doc });
    } catch (err) {
        next(err);
    }
}

// Extraction-only pipeline: pulls structured fields but makes no category/routing decision.
async function extractUpload(req, res, next) {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    try {
        const { text, method, confidence: extractionConfidence } = await extractText(req.file.path);
        const { specifications, summary } = await extractSpecifications(text);

        const doc = await insertDocument({
            fileName: req.file.originalname,
            filePath: req.file.path,
            extractionMethod: method,
            extractionConfidence,
            extractedText: text,
            classification: null,
            specifications,
            summary,
            status: 'extracted_only',
        });

        res.json({ success: true, document: doc });
    } catch (err) {
        next(err);
    }
}

async function listDocuments(req, res, next) {
    try {
        const { status, department } = req.query;
        const docs = await getAllDocuments({ status, department });
        res.json({ success: true, documents: docs });
    } catch (err) {
        next(err);
    }
}

async function listReviewQueue(req, res, next) {
    try {
        const docs = await getAllDocuments({ status: 'human_review' });
        res.json({ success: true, documents: docs });
    } catch (err) {
        next(err);
    }
}

async function getDocument(req, res, next) {
    try {
        const doc = await getDocumentById(req.params.id);
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Document not found' });
        }
        res.json({ success: true, document: doc });
    } catch (err) {
        next(err);
    }
}

// Human reviewer confirms/corrects the classification for a document sitting in review.
async function reviewDocument(req, res, next) {
    try {
        const { category, department, reviewedBy } = req.body;
        const existing = await getDocumentById(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Document not found' });
        }

        const updates = {
            status: 'reviewed',
            reviewedBy: reviewedBy || null,
            reviewedAt: new Date().toISOString(),
        };

        if (category || department) {
            const resolvedCategory = category || existing.classification?.category;
            updates.classification = {
                ...existing.classification,
                category: resolvedCategory,
                // Explicit department override wins; otherwise re-derive it from the
                // (possibly corrected) category so the two never go out of sync.
                department: department || getDepartmentForCategory(resolvedCategory),
            };
        }

        const doc = await updateDocument(req.params.id, updates);
        res.json({ success: true, document: doc });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    classifyUpload,
    extractUpload,
    listDocuments,
    listReviewQueue,
    getDocument,
    reviewDocument,
};
