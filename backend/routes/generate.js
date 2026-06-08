// backend/routes/generate.js
const express = require('express');
const router = express.Router();
const { generateAgenda, healthCheck } = require('../controllers/agendaController');

// Route: POST /api/generate
router.post('/generate', generateAgenda);

// Route: GET /api/health
router.get('/health', healthCheck);

module.exports = router;