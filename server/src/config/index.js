// server/src/config/index.js
const path = require('path');

module.exports = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    PORT: process.env.PORT || 5000,
    CONFIDENCE_THRESHOLD: Number(process.env.CONFIDENCE_THRESHOLD) || 85,
    UPLOAD_DIR: process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'),
    DB_PATH: process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'db.json'),
    OCR_LANGUAGES: process.env.OCR_LANGUAGES || 'eng+urd',
};
