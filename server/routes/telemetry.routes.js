import { Router } from 'express';
import { authorize, protect } from '../middleware/auth.middleware.js';
import { AppError, asyncHandler } from '../middleware/error.middleware.js';
import {
  getGridOverview,
  recordManualReading,
  refreshAllTelemetry,
  simulateScenario,
} from '../services/telemetry.service.js';

const router = Router();
router.use(protect);

/**
 * GET /api/telemetry/overview
 * Consolidated grid KPIs, energy mix, 24h time-series, and live plant cards.
 */
router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const overview = await getGridOverview();
    res.status(200).json({
      success: true,
      ...overview,
    });
  })
);

/**
 * POST /api/telemetry/refresh
 * Pull live Open-Meteo irradiance & wind speed, honoring manualOverrideUntil unless forceSync=true.
 */
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const { forceSync = false, sourceId = null } = req.body || {};
    const result = await refreshAllTelemetry({
      forceSync: Boolean(forceSync),
      sourceId: sourceId || null,
    });
    const overview = await getGridOverview();
    res.status(200).json({
      success: true,
      refresh: result,
      ...overview,
    });
  })
);

/**
 * POST /api/telemetry/manual
 * Plant Manager / Admin only: log a manual reading with strict [0, ratedCapacityMW] bounds
 * and a 10-minute manualOverrideUntil lock against Open-Meteo overwrites.
 */
router.post(
  '/manual',
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { sourceId, outputMW, status } = req.body || {};
    const manual = await recordManualReading({ sourceId, outputMW, status });
    const overview = await getGridOverview();
    res.status(200).json({
      success: true,
      message: 'Manual telemetry logged (auto-sync paused for 10 min).',
      manual,
      ...overview,
    });
  })
);

/**
 * POST /api/telemetry/simulate
 * Trigger a 1-click judge demo scenario.
 */
router.post(
  '/simulate',
  asyncHandler(async (req, res) => {
    const { scenario } = req.body;
    if (!scenario) {
      throw new AppError('Scenario name is required.', 400);
    }

    const simulation = await simulateScenario(scenario);
    const overview = await getGridOverview();

    res.status(200).json({
      success: true,
      simulation,
      ...overview,
    });
  })
);

export default router;
