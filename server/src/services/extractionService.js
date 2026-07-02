// server/src/services/extractionService.js
const fs = require('fs');
const path = require('path');
const Tesseract = require('tesseract.js');
const { createCanvas } = require('@napi-rs/canvas');
const { OCR_LANGUAGES } = require('../config');

const MIN_TEXT_LAYER_LENGTH = 30; // below this, a PDF is treated as scanned/image-only

async function ocrImageBuffer(buffer) {
    const { data } = await Tesseract.recognize(buffer, OCR_LANGUAGES);
    return { text: data.text, confidence: data.confidence };
}

// Renders every page of a PDF to a PNG buffer using pdfjs-dist (pure JS, no external
// binaries) + @napi-rs/canvas (prebuilt native binding, no build tools needed on Windows).
async function rasterizePdfPages(filePath) {
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const data = new Uint8Array(fs.readFileSync(filePath));
    const pdfDoc = await pdfjsLib.getDocument({ data }).promise;

    const pageBuffers = [];
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2.0 }); // higher scale improves OCR accuracy
        const canvas = createCanvas(viewport.width, viewport.height);
        const context = canvas.getContext('2d');

        await page.render({ canvasContext: context, viewport }).promise;
        pageBuffers.push(canvas.toBuffer('image/png'));
    }
    return pageBuffers;
}

async function extractFromPdf(filePath) {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const parsed = await pdfParse(dataBuffer);

    if (parsed.text && parsed.text.trim().length >= MIN_TEXT_LAYER_LENGTH) {
        return { text: parsed.text, method: 'pdf-text', confidence: 100 };
    }

    // No usable text layer -> likely a scanned PDF, fall back to OCR per page.
    const pageBuffers = await rasterizePdfPages(filePath);
    const pageResults = [];
    for (const buffer of pageBuffers) {
        pageResults.push(await ocrImageBuffer(buffer));
    }

    const text = pageResults.map((r) => r.text).join('\n\n');
    const confidence = pageResults.length
        ? pageResults.reduce((sum, r) => sum + r.confidence, 0) / pageResults.length
        : 0;

    return { text, method: 'ocr', confidence };
}

async function extractText(filePath) {
    const ext = path.extname(filePath).toLowerCase();

    if (ext === '.pdf') {
        return extractFromPdf(filePath);
    }

    const { text, confidence } = await ocrImageBuffer(fs.readFileSync(filePath));
    return { text, method: 'ocr', confidence };
}

module.exports = { extractText };
