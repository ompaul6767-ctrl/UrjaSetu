import { Router } from 'express';
import { getDbStatus } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'techforce-api',
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.round(process.uptime()),
    database: getDbStatus(),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

export default router;
