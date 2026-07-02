// server/src/app.js
const express = require('express');
const cors = require('cors');
const documentRoutes = require('./routes/documentRoutes');
const { errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/documents', documentRoutes);

app.get('/', (req, res) => res.send('Insurance RPA Backend is running'));

app.use(errorHandler);

module.exports = app;