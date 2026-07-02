// server/src/routes/documentRoutes.js
const express = require('express');
const router = express.Router();
const { upload } = require('../middlewares/uploadMiddleware');
const {
    classifyUpload,
    extractUpload,
    listDocuments,
    listReviewQueue,
    getDocument,
    reviewDocument,
} = require('../controllers/documentController');

// Full pipeline: OCR/text-extract -> Gemini classification -> auto-route or human review
router.post('/classify', upload.single('document'), classifyUpload);

// Extraction-only: OCR/text-extract -> structured fields, no category/department decision
router.post('/extract', upload.single('document'), extractUpload);

router.get('/review', listReviewQueue);
router.get('/:id', getDocument);
router.get('/', listDocuments);
router.patch('/:id/review', reviewDocument);

module.exports = router;
