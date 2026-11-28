import { Router } from 'express';
import { asyncHandler } from '../middleware/error.middleware.js';
import { getPublicGridSummary } from '../services/telemetry.service.js';

const router = Router();
const CACHE_DURATION_MS = 10_000;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 30;
let cachedSummary = null;
let cacheExpiresAt = 0;
const requestsByIp = new Map();

router.get(
  '/summary',
  (req, res, next) => {
    const now = Date.now();
    for (const [ip, entry] of requestsByIp) {
      if (now - entry.windowStartedAt >= RATE_WINDOW_MS) {
        requestsByIp.delete(ip);
      }
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const entry = requestsByIp.get(ip);
    if (!entry || now - entry.windowStartedAt >= RATE_WINDOW_MS) {
      requestsByIp.set(ip, { windowStartedAt: now, count: 1 });
      return next();
    }

    if (entry.count >= RATE_LIMIT) {
      res.set('Retry-After', String(Math.ceil((entry.windowStartedAt + RATE_WINDOW_MS - now) / 1000)));
      return res.status(429).json({ success: false, message: 'Too many summary requests.' });
    }

    entry.count += 1;
    return next();
  },
  asyncHandler(async (_req, res) => {
    try {
      const now = Date.now();
      if (cachedSummary && now < cacheExpiresAt) {
        return res.status(200).json(cachedSummary);
      }

      const summary = await getPublicGridSummary();
      cachedSummary = summary;
      cacheExpiresAt = Date.now() + CACHE_DURATION_MS;
      return res.status(200).json(summary);
    } catch (error) {
      console.error('[Public summary] Failed to build response:', error.message);
      throw error;
    }
  })
);

export default router;
