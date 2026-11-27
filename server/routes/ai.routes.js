import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { AppError, asyncHandler } from '../middleware/error.middleware.js';
import {
  generateStructuredJSON,
  generateText,
  getDefaultModel,
  isGeminiConfigured,
} from '../services/gemini.service.js';

const router = Router();

/**
 * GET /api/ai/status
 * Public readiness check (never leaks API key).
 */
router.get('/status', (_req, res) => {
  res.status(200).json({
    success: true,
    configured: isGeminiConfigured(),
    model: getDefaultModel(),
  });
});

/**
 * POST /api/ai/test
 * Protected placeholder endpoint to verify @google/genai integration end-to-end.
 */
router.post(
  '/test',
  protect,
  asyncHandler(async (req, res) => {
    const { prompt, systemInstruction, jsonMode = false } = req.body;

    if (!prompt?.trim()) {
      throw new AppError('Please provide a prompt to test the AI service.', 400);
    }

    if (jsonMode) {
      const result = await generateStructuredJSON({
        prompt: prompt.trim(),
        systemInstruction:
          systemInstruction ||
          'Return a concise JSON object with keys: summary (string), highlights (array of strings), confidence (number 0-1).',
      });

      return res.status(200).json({
        success: true,
        mode: 'json',
        model: result.model,
        output: result.data,
        usageMetadata: result.usageMetadata,
      });
    }

    const result = await generateText({
      prompt: prompt.trim(),
      systemInstruction:
        systemInstruction ||
        'You are a concise, helpful engineering assistant for Team TechForce.',
    });

    return res.status(200).json({
      success: true,
      mode: 'text',
      model: result.model,
      output: result.text,
      usageMetadata: result.usageMetadata,
    });
  })
);

export default router;
