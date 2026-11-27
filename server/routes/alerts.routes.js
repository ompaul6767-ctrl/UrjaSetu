import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { AppError, asyncHandler } from '../middleware/error.middleware.js';
import Alert from '../models/Alert.model.js';
import EnergySource from '../models/EnergySource.model.js';
import Telemetry from '../models/Telemetry.model.js';
import { diagnoseAlertWithGemini } from '../services/gemini.service.js';

const router = Router();
router.use(protect);

/**
 * GET /api/alerts
 * List operational alerts newest-first with source plant details.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status } = req.query;
    const filter = status ? { status } : {};

    const alerts = await Alert.find(filter)
      .populate('sourceId', 'name type location status ratedCapacityMW')
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: alerts.length,
      alerts,
    });
  })
);

/**
 * PATCH /api/alerts/:id
 * Update alert lifecycle status (active | acknowledged | resolved).
 */
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    const allowed = ['active', 'acknowledged', 'resolved'];

    if (!allowed.includes(status)) {
      throw new AppError(
        `Invalid status. Expected one of: ${allowed.join(', ')}`,
        400
      );
    }

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('sourceId', 'name type location status ratedCapacityMW');

    if (!alert) {
      throw new AppError('Alert not found.', 404);
    }

    res.status(200).json({
      success: true,
      message: `Alert marked as ${status}.`,
      alert,
    });
  })
);

/**
 * POST /api/alerts/:id/diagnose
 * Run Gemini AI root-cause & remediation diagnosis on a specific alert.
 */
router.post(
  '/:id/diagnose',
  asyncHandler(async (req, res) => {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      throw new AppError('Alert not found.', 404);
    }

    const [plant, recentTelemetry] = await Promise.all([
      EnergySource.findById(alert.sourceId).lean(),
      Telemetry.find({ sourceId: alert.sourceId })
        .sort({ timestamp: -1 })
        .limit(5)
        .lean(),
    ]);

    const diagnosis = await diagnoseAlertWithGemini({
      alert: alert.toJSON(),
      plant,
      recentTelemetry,
    });

    alert.aiDiagnosis = diagnosis.text;
    await alert.save();
    await alert.populate('sourceId', 'name type location status ratedCapacityMW');

    res.status(200).json({
      success: true,
      model: diagnosis.model,
      alert,
    });
  })
);

export default router;
