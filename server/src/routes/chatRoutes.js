import express from 'express';
import { openaiService } from '../services/openaiService.js';
import { validateChatRequest } from '../middleware/validation.js';
import { asyncHandler } from '../utils/helpers.js';

const router = express.Router();

/**
 * POST /api/chat
 * Generate AI response using Azure OpenAI
 */
router.post('/', validateChatRequest, asyncHandler(async (req, res) => {
  const { message, salesData } = req.body;
  
  const result = await openaiService.generateResponse(message, salesData);
  res.json(result);
}));

/**
 * GET /api/chat/health
 * Check if OpenAI service is configured and available
 */
router.get('/health', (req, res) => {
  res.json({
    configured: openaiService.isConfigured(),
    status: openaiService.isConfigured() ? 'available' : 'fallback-mode'
  });
});

export default router;
