import { Router } from 'express';
import { authorize, protect } from '../middleware/auth.middleware.js';
import { AppError, asyncHandler } from '../middleware/error.middleware.js';
import Alert from '../models/Alert.model.js';
import EnergySource from '../models/EnergySource.model.js';
import Telemetry from '../models/Telemetry.model.js';
import {
  computeGeneration,
  fetchPlantWeather,
  getLatestPlantsWithTelemetry,
} from '../services/telemetry.service.js';

const router = Router();
router.use(protect);

/**
 * GET /api/plants
 * List all renewable generation units enriched with latest telemetry.
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const plants = await getLatestPlantsWithTelemetry();
    res.status(200).json({
      success: true,
      count: plants.length,
      plants,
    });
  })
);

/**
 * POST /api/plants
 * Plant Manager / Admin only: add a new renewable plant unit and record initial reading.
 */
router.post(
  '/',
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { name, type, location, ratedCapacityMW, status = 'optimal' } = req.body;

    if (!name?.trim() || !type || !location?.city || !location?.state) {
      throw new AppError(
        'Plant name, type, and location (city, state, lat, lng) are required.',
        400
      );
    }

    const lat = Number(location.lat);
    const lng = Number(location.lng);
    const capacity = Number(ratedCapacityMW);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      throw new AppError('Valid numeric latitude and longitude are required.', 400);
    }
    if (Number.isNaN(capacity) || capacity <= 0) {
      throw new AppError('ratedCapacityMW must be a positive number.', 400);
    }

    const plant = await EnergySource.create({
      name: name.trim(),
      type,
      location: {
        city: location.city.trim(),
        state: location.state.trim(),
        lat,
        lng,
      },
      ratedCapacityMW: capacity,
      status,
    });

    const weather = await fetchPlantWeather(plant.location);
    const generated = computeGeneration(plant, weather);

    plant.efficiencyPercent = generated.efficiencyPercent;
    plant.lastUpdated = new Date();
    await plant.save();

    await Telemetry.create({
      sourceId: plant._id,
      sourceType: plant.type,
      outputMW: generated.outputMW,
      efficiencyPercent: generated.efficiencyPercent,
      gridFrequencyHz: generated.gridFrequencyHz,
      weatherContext: {
        irradianceWm2: weather.irradianceWm2,
        windSpeedMs: weather.windSpeedMs,
        temperatureC: weather.temperatureC,
      },
      timestamp: plant.lastUpdated,
    });

    res.status(201).json({
      success: true,
      message: `${plant.name} added to grid monitoring.`,
      plant: {
        ...plant.toJSON(),
        currentOutputMW: generated.outputMW,
        gridFrequencyHz: generated.gridFrequencyHz,
        weatherContext: weather,
      },
    });
  })
);

/**
 * PATCH /api/plants/:id
 * Plant Manager / Admin only: update unit status, capacity, or metadata.
 */
router.patch(
  '/:id',
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { name, type, location, ratedCapacityMW, status } = req.body;
    const plant = await EnergySource.findById(req.params.id);

    if (!plant) {
      throw new AppError('Energy source unit not found.', 404);
    }

    if (name !== undefined) plant.name = name.trim();
    if (type !== undefined) plant.type = type;
    if (ratedCapacityMW !== undefined) {
      const cap = Number(ratedCapacityMW);
      if (Number.isNaN(cap) || cap <= 0) {
        throw new AppError('ratedCapacityMW must be positive.', 400);
      }
      plant.ratedCapacityMW = cap;
    }
    if (status !== undefined) plant.status = status;
    if (location !== undefined) {
      plant.location = {
        city: location.city ?? plant.location.city,
        state: location.state ?? plant.location.state,
        lat: location.lat !== undefined ? Number(location.lat) : plant.location.lat,
        lng: location.lng !== undefined ? Number(location.lng) : plant.location.lng,
      };
    }

    const weather = await fetchPlantWeather(plant.location);
    const generated = computeGeneration(plant, weather);
    plant.efficiencyPercent = generated.efficiencyPercent;
    plant.lastUpdated = new Date();
    await plant.save();

    await Telemetry.create({
      sourceId: plant._id,
      sourceType: plant.type,
      outputMW: generated.outputMW,
      efficiencyPercent: generated.efficiencyPercent,
      gridFrequencyHz: generated.gridFrequencyHz,
      weatherContext: {
        irradianceWm2: weather.irradianceWm2,
        windSpeedMs: weather.windSpeedMs,
        temperatureC: weather.temperatureC,
      },
      timestamp: plant.lastUpdated,
    });

    res.status(200).json({
      success: true,
      message: `${plant.name} updated.`,
      plant: plant.toJSON(),
    });
  })
);

/**
 * DELETE /api/plants/:id
 * Plant Manager / Admin only: decommission plant and remove associated records.
 */
router.delete(
  '/:id',
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const plant = await EnergySource.findById(req.params.id);
    if (!plant) {
      throw new AppError('Energy source unit not found.', 404);
    }

    await Promise.all([
      Telemetry.deleteMany({ sourceId: plant._id }),
      Alert.deleteMany({ sourceId: plant._id }),
      plant.deleteOne(),
    ]);

    res.status(200).json({
      success: true,
      message: `${plant.name} removed from grid.`,
    });
  })
);

export default router;
