// routes/chatbot.js
import express from 'express';
import { getResponse } from '../controllers/chatbotController.js';

const router = express.Router();

// Quick health check: http://localhost:5002/api/chat/ping
router.get('/ping', (_req, res) => res.json({ ok: true }));

// Final endpoint: POST http://localhost:5002/api/chat
router.post('/', getResponse);

export default router;
