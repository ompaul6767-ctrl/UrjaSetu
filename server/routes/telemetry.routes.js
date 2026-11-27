import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { AppError, asyncHandler } from '../middleware/error.middleware.js';
import {
  getGridOverview,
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
 * Pull live Open-Meteo irradiance & wind speed, compute MW output, and check anomalies.
 */
router.post(
  '/refresh',
  asyncHandler(async (_req, res) => {
    const result = await refreshAllTelemetry();
    const overview = await getGridOverview();
    res.status(200).json({
      success: true,
      refresh: result,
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
