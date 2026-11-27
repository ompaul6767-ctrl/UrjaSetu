import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { AppError, asyncHandler } from '../middleware/error.middleware.js';
import Alert from '../models/Alert.model.js';
import {
  analyzeGridWithGemini,
  askGridCopilot,
  getDefaultModel,
  isGeminiConfigured,
} from '../services/gemini.service.js';
import {
  calcDailyCO2Tons,
  calcUtilizationPct,
  getGridOverview,
} from '../services/telemetry.service.js';

const router = Router();
router.use(protect);

async function buildLiveGridContext() {
  const [overview, activeAlerts] = await Promise.all([
    getGridOverview(),
    Alert.find({ status: { $in: ['active', 'acknowledged'] } })
      .populate('sourceId', 'name type')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const totalRatedMW = Number(
    overview.plants
      .reduce((sum, p) => sum + (p.ratedCapacityMW || 0), 0)
      .toFixed(2)
  );
  const totalOutputMW = Number(
    overview.plants
      .reduce((sum, p) => sum + (p.currentOutputMW || 0), 0)
      .toFixed(2)
  );
  const overallUtilizationPct = calcUtilizationPct(totalOutputMW, totalRatedMW);
  const verifiedCO2SavedTonsDay = calcDailyCO2Tons(totalOutputMW);

  return {
    verifiedTotals: {
      totalRatedMW,
      totalOutputMW,
      overallUtilizationPct,
      verifiedCO2SavedTonsDay,
      emissionFactorTonsPerMWh: 0.82,
    },
    kpis: overview.kpis,
    energyMix: overview.energyMix,
    plants: overview.plants.map((p) => ({
      name: p.name,
      type: p.type,
      city: p.location?.city,
      state: p.location?.state,
      status: p.status,
      ratedCapacityMW: p.ratedCapacityMW,
      currentOutputMW: p.currentOutputMW,
      expectedOutputMW: p.expectedOutputMW,
      utilizationPct: calcUtilizationPct(p.currentOutputMW, p.ratedCapacityMW),
      lastReadingSource: p.lastReadingSource,
      weatherContext: p.weatherContext,
    })),
    activeAlerts: activeAlerts.map((a) => ({
      severity: a.severity,
      status: a.status,
      plant: a.sourceId?.name || 'Unknown',
      type: a.sourceId?.type || 'unknown',
      title: a.title,
      description: a.description,
    })),
  };
}

/**
 * GET /api/ai/status
 */
router.get('/status', (_req, res) => {
  res.status(200).json({
    success: true,
    configured: isGeminiConfigured(),
    model: getDefaultModel(),
  });
});

/**
 * POST /api/ai/analyze-grid
 * Structured Gemini executive grid health, grid balance & dispatch recommendations.
 */
router.post(
  '/analyze-grid',
  asyncHandler(async (_req, res) => {
    const gridContext = await buildLiveGridContext();
    const result = await analyzeGridWithGemini(gridContext);

    res.status(200).json({
      success: true,
      model: result.model,
      analysis: result.data,
      usageMetadata: result.usageMetadata,
    });
  })
);

/**
 * POST /api/ai/ask
 * Natural-language operator Q&A grounded in live MongoDB grid telemetry.
 */
router.post(
  '/ask',
  asyncHandler(async (req, res) => {
    const { question } = req.body;
    if (!question?.trim()) {
      throw new AppError('Please provide a question for the AI Grid Copilot.', 400);
    }

    const gridContext = await buildLiveGridContext();
    const result = await askGridCopilot({
      question: question.trim(),
      gridContext,
    });

    res.status(200).json({
      success: true,
      model: result.model,
      answer: result.text,
      usageMetadata: result.usageMetadata,
    });
  })
);

export default router;
