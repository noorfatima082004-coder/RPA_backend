// server/src/models/documentStore.js
const fs = require('fs');
const path = require('path');
const { nanoid } = require('nanoid');
const { DB_PATH } = require('../config');

let dbPromise = null;

async function getDb() {
    if (!dbPromise) {
        dbPromise = (async () => {
            const { Low } = await import('lowdb');
            const { JSONFile } = await import('lowdb/node');

            fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

            const db = new Low(new JSONFile(DB_PATH), { documents: [] });
            await db.read();
            db.data ||= { documents: [] };
            await db.write();
            return db;
        })();
    }
    return dbPromise;
}

async function insertDocument(record) {
    const db = await getDb();
    const doc = { id: nanoid(), createdAt: new Date().toISOString(), ...record };
    db.data.documents.push(doc);
    await db.write();
    return doc;
}

async function updateDocument(id, updates) {
    const db = await getDb();
    const doc = db.data.documents.find((d) => d.id === id);
    if (!doc) return null;
    Object.assign(doc, updates);
    await db.write();
    return doc;
}

async function getAllDocuments({ status, department } = {}) {
    const db = await getDb();
    return db.data.documents.filter((d) => {
        if (status && d.status !== status) return false;
        if (department && d.classification?.department !== department) return false;
        return true;
    });
}

async function getDocumentById(id) {
    const db = await getDb();
    return db.data.documents.find((d) => d.id === id) || null;
}

module.exports = { insertDocument, updateDocument, getAllDocuments, getDocumentById };
