// server/src/services/aiService.js
const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai');
const { GEMINI_API_KEY } = require('../config');
const { CATEGORIES } = require('../config/departments');

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const SPECIFICATIONS_SCHEMA = {
    type: SchemaType.OBJECT,
    properties: {
        policyNumber: { type: SchemaType.STRING, nullable: true },
        insuredName: { type: SchemaType.STRING, nullable: true },
        claimAmount: { type: SchemaType.STRING, nullable: true },
        incidentDate: { type: SchemaType.STRING, nullable: true },
        otherFields: {
            type: SchemaType.OBJECT,
            properties: {},
            nullable: true,
        },
    },
};

const CLASSIFICATION_SCHEMA = {
    type: SchemaType.OBJECT,
    properties: {
        category: { type: SchemaType.STRING, enum: CATEGORIES },
        confidence: { type: SchemaType.NUMBER },
        specifications: SPECIFICATIONS_SCHEMA,
        summary: { type: SchemaType.STRING },
    },
    required: ['category', 'confidence', 'specifications', 'summary'],
};

const EXTRACTION_SCHEMA = {
    type: SchemaType.OBJECT,
    properties: {
        specifications: SPECIFICATIONS_SCHEMA,
        summary: { type: SchemaType.STRING },
    },
    required: ['specifications', 'summary'],
};

function getModel(schema) {
    return genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: schema,
        },
    });
}

// Classifies the document into an insurance category and pulls key claim fields,
// with a self-reported confidence score (0-100) used to gate auto-routing vs human review.
async function classifyDocument(text) {
    const model = getModel(CLASSIFICATION_SCHEMA);

    const prompt = `Aap ek Insurance Expert hain. Neeche diya gaya document text (English ya Urdu mein ho sakta hai) analyze karein.

Categories mein se ek chunein: ${CATEGORIES.join(', ')}.
- "Motor" aur "Vehicle" alag categories hain jab tak document khud farq na kare, is surat mein sabse zyada mutabiq category chunein.
- "AC" aur "Fridge" appliance/electronics insurance ke liye hain.
- Agar koi category match na kare to "Other" chunein.

"confidence" field mein apna confidence 0 se 100 ke darmiyan dein ki category ka fesla kitna sahih hai.
"specifications" mein policy number, insured/claimant ka naam, claim amount, incident/policy date, aur koi bhi doosri important fields nikal kar dein (agar na milein to null rakhein).
"summary" mein 1-2 line ka document summary dein.

Document Text:
"""${text.substring(0, 6000)}"""`;

    const result = await model.generateContent(prompt);
    return JSON.parse(result.response.text());
}

// Pulls structured fields from the document without making a category/routing decision.
async function extractSpecifications(text) {
    const model = getModel(EXTRACTION_SCHEMA);

    const prompt = `Aap ek Insurance Document Data-Entry Expert hain. Neeche diye gaye document text (English ya Urdu) se important fields nikalein - policy number, insured/claimant ka naam, claim amount, incident/policy date, aur koi bhi doosri important fields "otherFields" mein. Category ya department decide NA karein, sirf data extract karein.
"summary" mein 1-2 line ka summary dein.

Document Text:
"""${text.substring(0, 6000)}"""`;

    const result = await model.generateContent(prompt);
    return JSON.parse(result.response.text());
}

module.exports = { classifyDocument, extractSpecifications };
