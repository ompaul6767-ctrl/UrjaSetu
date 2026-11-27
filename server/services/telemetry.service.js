import bcrypt from 'bcryptjs';
import Alert from '../models/Alert.model.js';
import EnergySource from '../models/EnergySource.model.js';
import Telemetry from '../models/Telemetry.model.js';
import User from '../models/User.model.js';
import { AppError } from '../middleware/error.middleware.js';

export const DEFAULT_DEMO_USERS = [
  {
    name: 'Arjun Mehta (Grid Operator)',
    email: 'operator@techforce.dev',
    password: 'Operator@1234',
    role: 'operator',
  },
  {
    name: 'Priya Nair (Plant Manager)',
    email: 'manager@techforce.dev',
    password: 'Manager@1234',
    role: 'manager',
  },
];

export const DEFAULT_PLANTS = [
  {
    name: 'Bhadla Solar Array A',
    type: 'solar',
    location: { city: 'Jodhpur', state: 'Rajasthan', lat: 27.5395, lng: 71.9154 },
    ratedCapacityMW: 250,
    status: 'optimal',
    efficiencyPercent: 91,
  },
  {
    name: 'Pavagada Solar Park B',
    type: 'solar',
    location: { city: 'Tumakuru', state: 'Karnataka', lat: 14.1023, lng: 77.456 },
    ratedCapacityMW: 180,
    status: 'optimal',
    efficiencyPercent: 89,
  },
  {
    name: 'Muppandal Wind Farm',
    type: 'wind',
    location: { city: 'Kanyakumari', state: 'Tamil Nadu', lat: 8.2584, lng: 77.5515 },
    ratedCapacityMW: 200,
    status: 'optimal',
    efficiencyPercent: 87,
  },
  {
    name: 'Jaisalmer Wind Cluster',
    type: 'wind',
    location: { city: 'Jaisalmer', state: 'Rajasthan', lat: 26.9157, lng: 70.9083 },
    ratedCapacityMW: 150,
    status: 'optimal',
    efficiencyPercent: 84,
  },
  {
    name: 'Tehri Hydro Unit 2',
    type: 'hydro',
    location: { city: 'Tehri Garhwal', state: 'Uttarakhand', lat: 30.3778, lng: 78.4806 },
    ratedCapacityMW: 220,
    status: 'optimal',
    efficiencyPercent: 94,
  },
  {
    name: 'Pune Biomass Plant',
    type: 'biomass',
    location: { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
    ratedCapacityMW: 80,
    status: 'optimal',
    efficiencyPercent: 88,
  },
  {
    name: 'Puga Geothermal Unit 1',
    type: 'geothermal',
    location: { city: 'Leh', state: 'Ladakh', lat: 33.2266, lng: 78.3168 },
    ratedCapacityMW: 40,
    status: 'optimal',
    efficiencyPercent: 92,
  },
];

// CO2 offset factor: ~0.72 metric tons CO2 saved per MWh of clean generation vs coal baseline
const CO2_TONS_PER_MWH = 0.72;

function round2(value) {
  return Math.round(value * 100) / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getIstHour(date = new Date()) {
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  const istMinutes = (utcMinutes + 330) % 1440;
  return istMinutes / 60;
}

/**
 * Deterministic-feeling diurnal weather fallback so charts & live refresh never break
 * if Open-Meteo is unreachable or times out.
 */
export function buildDiurnalWeatherFallback(location, date = new Date()) {
  const hour = getIstHour(date);
  const geoOffset = ((Math.abs(location?.lat || 20) + Math.abs(location?.lng || 75)) % 7) * 0.15;

  // Solar irradiance curve: sunrise ~6:00, solar noon ~12:30, sunset ~19:00 IST
  let irradianceWm2 = 0;
  if (hour >= 6 && hour <= 19) {
    const dayProgress = (hour - 6) / 13;
    const bell = Math.sin(dayProgress * Math.PI);
    const cloudNoise = 0.9 + (Math.sin(hour * 1.7 + geoOffset) * 0.08);
    irradianceWm2 = Math.max(0, 920 * Math.pow(bell, 1.15) * cloudNoise);
  }

  // Wind speed typically strengthens late afternoon / night
  const baseWind = 6.2 + Math.sin(((hour - 14) / 24) * 2 * Math.PI) * 2.8;
  const gust = Math.cos(hour * 2.3 + geoOffset) * 1.4;
  const windSpeedMs = clamp(baseWind + gust, 2.2, 16.5);

  const temperatureC =
    25 + Math.sin(((hour - 9) / 24) * 2 * Math.PI) * 7 + (location?.lat < 15 ? 2 : 0);

  return {
    irradianceWm2: round2(irradianceWm2),
    windSpeedMs: round2(windSpeedMs),
    temperatureC: round2(temperatureC),
    source: 'diurnal-fallback',
  };
}

/**
 * Fetch live weather from Open-Meteo (free, no API key required) with graceful fallback.
 */
export async function fetchPlantWeather(location) {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(location.lat)}` +
      `&longitude=${encodeURIComponent(location.lng)}` +
      `&current=temperature_2m,shortwave_radiation,wind_speed_10m&wind_speed_unit=ms`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const payload = await response.json();
    const current = payload?.current;

    if (!current) {
      throw new Error('Missing current weather payload');
    }

    return {
      irradianceWm2: round2(Number(current.shortwave_radiation ?? 0)),
      windSpeedMs: round2(Number(current.wind_speed_10m ?? 0)),
      temperatureC: round2(Number(current.temperature_2m ?? 26)),
      source: 'open-meteo',
    };
  } catch {
    return buildDiurnalWeatherFallback(location, new Date());
  }
}

/**
 * Convert weather + plant characteristics into realistic MW output and efficiency.
 */
export function computeGeneration(plant, weather, options = {}) {
  const {
    outputMultiplier = 1,
    forceOutputFactor = null,
    gridFrequencyHz = null,
  } = options;

  if (plant.status === 'fault' || plant.status === 'offline') {
    return {
      outputMW: 0,
      efficiencyPercent: 0,
      gridFrequencyHz: gridFrequencyHz ?? 49.84,
    };
  }

  const statusFactor = plant.status === 'degraded' ? 0.4 : 1.0;
  let rawOutputMW = 0;
  let efficiencyPercent = 88;

  if (plant.type === 'solar') {
    const irradiance = Math.max(0, weather.irradianceWm2 || 0);
    const thermalDerating = 1 - Math.max(0, (weather.temperatureC || 25) - 25) * 0.004;
    const capacityFactor = clamp((irradiance / 920) * thermalDerating, 0, 1);
    rawOutputMW = plant.ratedCapacityMW * capacityFactor;
    efficiencyPercent =
      irradiance > 30
        ? clamp(84 + capacityFactor * 10 - (weather.temperatureC > 36 ? 4 : 0), 50, 96)
        : 0;
  } else if (plant.type === 'wind') {
    const v = Math.max(0, weather.windSpeedMs || 0);
    const cutIn = 3.0;
    const rated = 12.5;
    const cutOut = 25.0;

    let capacityFactor = 0;
    if (v >= cutIn && v <= cutOut) {
      capacityFactor = v >= rated ? 0.96 : Math.pow((v - cutIn) / (rated - cutIn), 2.1);
    }

    rawOutputMW = plant.ratedCapacityMW * clamp(capacityFactor, 0, 0.98);
    efficiencyPercent = v >= cutIn ? clamp(78 + capacityFactor * 16, 62, 95) : 0;
  } else if (plant.type === 'hydro') {
    const jitter = 0.8 + ((Math.sin(Date.now() / 120000) + 1) * 0.05);
    const factor = forceOutputFactor ?? jitter;
    rawOutputMW = plant.ratedCapacityMW * clamp(factor, 0.55, 0.96);
    efficiencyPercent = clamp(90 + factor * 5, 80, 97);
  } else if (plant.type === 'biomass') {
    const jitter = 0.83 + ((Math.cos(Date.now() / 140000) + 1) * 0.04);
    const factor = forceOutputFactor ?? jitter;
    rawOutputMW = plant.ratedCapacityMW * clamp(factor, 0.6, 0.94);
    efficiencyPercent = clamp(85 + factor * 5, 76, 93);
  } else if (plant.type === 'geothermal' || plant.type === 'other') {
    const jitter = 0.88 + ((Math.sin(Date.now() / 180000) + 1) * 0.03);
    const factor = forceOutputFactor ?? jitter;
    rawOutputMW = plant.ratedCapacityMW * clamp(factor, 0.7, 0.96);
    efficiencyPercent = clamp(88 + factor * 5, 82, 95);
  }

  const adjustedOutput = clamp(
    rawOutputMW * statusFactor * outputMultiplier,
    0,
    plant.ratedCapacityMW
  );

  if (plant.status === 'degraded') {
    efficiencyPercent = Math.min(efficiencyPercent || 54, 54);
  }

  return {
    outputMW: round2(adjustedOutput),
    efficiencyPercent: round2(efficiencyPercent),
    gridFrequencyHz:
      gridFrequencyHz ?? round2(49.97 + (Math.random() - 0.5) * 0.08),
  };
}

/**
 * Seed 24 hours of hourly telemetry snapshots for a list of EnergySource documents.
 */
export async function generate24hHistory(sources) {
  const now = Date.now();
  const docs = [];

  for (let hoursAgo = 24; hoursAgo >= 0; hoursAgo -= 1) {
    const timestamp = new Date(now - hoursAgo * 3600 * 1000);
    const hour = getIstHour(timestamp);

    for (const plant of sources) {
      const weather = buildDiurnalWeatherFallback(plant.location, timestamp);
      let factor = null;
      if (plant.type === 'hydro') {
        factor = 0.78 + Math.sin((hour / 24) * 2 * Math.PI) * 0.08;
      } else if (plant.type === 'biomass') {
        factor = 0.84 + Math.cos((hour / 24) * 2 * Math.PI) * 0.05;
      } else if (plant.type === 'geothermal' || plant.type === 'other') {
        factor = 0.9 + Math.sin((hour / 24) * 2 * Math.PI) * 0.02;
      }

      const generated = computeGeneration(plant, weather, {
        forceOutputFactor: factor,
        gridFrequencyHz: round2(49.98 + Math.sin(hoursAgo + plant.location.lat) * 0.04),
      });

      docs.push({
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
        timestamp,
      });
    }
  }

  if (docs.length > 0) {
    await Telemetry.insertMany(docs);
  }

  return docs.length;
}

/**
 * Create an alert only if an active alert with the same title for this plant
 * hasn't been created in the last 10 minutes.
 */
async function createAlertIfNew({ sourceId, severity, title, description }) {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const existing = await Alert.findOne({
    sourceId,
    title,
    status: { $in: ['active', 'acknowledged'] },
    createdAt: { $gte: tenMinutesAgo },
  });

  if (existing) return null;

  return Alert.create({
    sourceId,
    severity,
    title,
    description,
    status: 'active',
  });
}

/**
 * Pull fresh readings for all plants (Open-Meteo + physics + anomaly detection).
 */
export async function refreshAllTelemetry() {
  const sources = await EnergySource.find().sort({ type: 1, name: 1 });
  if (sources.length === 0) {
    return { refreshedCount: 0, alertsCreated: 0, weatherProvider: 'none' };
  }

  const latestReadings = await Telemetry.aggregate([
    { $sort: { timestamp: -1 } },
    { $group: { _id: '$sourceId', doc: { $first: '$$ROOT' } } },
  ]);
  const prevBySourceId = new Map(
    latestReadings.map((item) => [item._id.toString(), item.doc])
  );

  let weatherProvider = 'open-meteo';
  let alertsCreated = 0;

  const weatherResults = await Promise.all(
    sources.map((plant) => fetchPlantWeather(plant.location))
  );

  const telemetryDocs = [];
  const now = new Date();

  for (let i = 0; i < sources.length; i += 1) {
    const plant = sources[i];
    const weather = weatherResults[i];
    if (weather.source !== 'open-meteo') {
      weatherProvider = 'mixed/fallback';
    }

    const generated = computeGeneration(plant, weather);
    const prev = prevBySourceId.get(plant._id.toString());

    telemetryDocs.push({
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
      timestamp: now,
    });

    plant.efficiencyPercent = generated.efficiencyPercent;
    plant.lastUpdated = now;
    await plant.save();

    // Anomaly detection
    if (plant.status !== 'offline' && plant.status !== 'fault') {
      const isNightSolar =
        plant.type === 'solar' && weather.irradianceWm2 < 25;

      if (!isNightSolar && generated.efficiencyPercent < 60) {
        const created = await createAlertIfNew({
          sourceId: plant._id,
          severity: 'warning',
          title: 'Low Conversion Efficiency Detected',
          description: `${plant.name} efficiency dropped to ${generated.efficiencyPercent}% (output ${generated.outputMW} MW).`,
        });
        if (created) alertsCreated += 1;
      } else if (
        prev &&
        prev.outputMW > 15 &&
        generated.outputMW < prev.outputMW * 0.65 &&
        !isNightSolar
      ) {
        const dropPct = Math.round(
          ((prev.outputMW - generated.outputMW) / prev.outputMW) * 100
        );
        const created = await createAlertIfNew({
          sourceId: plant._id,
          severity: 'warning',
          title: 'Sudden Output Drop (>35%)',
          description: `${plant.name} output fell ${dropPct}% from ${prev.outputMW} MW to ${generated.outputMW} MW.`,
        });
        if (created) alertsCreated += 1;
      }
    }
  }

  await Telemetry.insertMany(telemetryDocs);

  return {
    refreshedCount: telemetryDocs.length,
    alertsCreated,
    weatherProvider,
    timestamp: now,
  };
}

/**
 * Execute 1-click judge demo scenarios.
 */
export async function simulateScenario(scenario) {
  const validScenarios = [
    'cloud_cover_drop',
    'wind_surge',
    'inverter_fault',
    'restore_normal',
  ];

  if (!validScenarios.includes(scenario)) {
    throw new AppError(
      `Invalid scenario "${scenario}". Expected one of: ${validScenarios.join(', ')}`,
      400
    );
  }

  const sources = await EnergySource.find();
  if (sources.length === 0) {
    throw new AppError('No energy sources configured in database.', 404);
  }

  const now = new Date();

  if (scenario === 'restore_normal') {
    await EnergySource.updateMany(
      {},
      { $set: { status: 'optimal', lastUpdated: now } }
    );
    await Alert.updateMany(
      { status: { $in: ['active', 'acknowledged'] } },
      { $set: { status: 'resolved' } }
    );
    const refreshResult = await refreshAllTelemetry();
    return {
      scenario,
      message: 'All plants restored to optimal live-data operation.',
      ...refreshResult,
    };
  }

  const latestReadings = await Telemetry.aggregate([
    { $sort: { timestamp: -1 } },
    { $group: { _id: '$sourceId', doc: { $first: '$$ROOT' } } },
  ]);
  const latestMap = new Map(
    latestReadings.map((item) => [item._id.toString(), item.doc])
  );

  const newTelemetry = [];
  let affectedCount = 0;

  if (scenario === 'cloud_cover_drop') {
    for (const plant of sources) {
      if (plant.type !== 'solar') continue;
      affectedCount += 1;
      plant.status = 'degraded';
      plant.efficiencyPercent = 52;
      plant.lastUpdated = now;
      await plant.save();

      const prev = latestMap.get(plant._id.toString());
      const baselineMW =
        prev && prev.outputMW > 20 ? prev.outputMW : plant.ratedCapacityMW * 0.72;
      const droppedMW = round2(baselineMW * 0.4); // 60% drop

      newTelemetry.push({
        sourceId: plant._id,
        sourceType: plant.type,
        outputMW: droppedMW,
        efficiencyPercent: 52,
        gridFrequencyHz: 49.91,
        weatherContext: {
          irradianceWm2: 260,
          windSpeedMs: prev?.weatherContext?.windSpeedMs ?? 5.1,
          temperatureC: prev?.weatherContext?.temperatureC ?? 31,
        },
        timestamp: now,
      });

      await Alert.create({
        sourceId: plant._id,
        severity: 'warning',
        title: 'Cloud Cover Transient — 60% Solar Drop',
        description: `Dense convective cloud cover cut ${plant.name} irradiance to 260 W/m², reducing generation to ${droppedMW} MW.`,
        status: 'active',
        createdAt: now,
      });
    }
  } else if (scenario === 'wind_surge') {
    for (const plant of sources) {
      if (plant.type !== 'wind') continue;
      affectedCount += 1;
      plant.status = 'optimal';
      plant.efficiencyPercent = 94;
      plant.lastUpdated = now;
      await plant.save();

      const surgeMW = round2(plant.ratedCapacityMW * 0.96);
      newTelemetry.push({
        sourceId: plant._id,
        sourceType: plant.type,
        outputMW: surgeMW,
        efficiencyPercent: 94,
        gridFrequencyHz: 50.06,
        weatherContext: {
          irradianceWm2: 520,
          windSpeedMs: 13.8,
          temperatureC: 27,
        },
        timestamp: now,
      });

      await Alert.create({
        sourceId: plant._id,
        severity: 'info',
        title: 'High Wind Corridor Surge',
        description: `${plant.name} sustained 13.8 m/s gusts, ramping wind dispatch to ${surgeMW} MW (96% rated).`,
        status: 'active',
        createdAt: now,
      });
    }
  } else if (scenario === 'inverter_fault') {
    const target =
      sources.find((s) => s.type === 'solar' && s.status !== 'fault') ||
      sources.find((s) => s.type === 'wind' && s.status !== 'fault') ||
      sources[0];

    affectedCount = 1;
    target.status = 'fault';
    target.efficiencyPercent = 0;
    target.lastUpdated = now;
    await target.save();

    const prev = latestMap.get(target._id.toString());
    newTelemetry.push({
      sourceId: target._id,
      sourceType: target.type,
      outputMW: 0,
      efficiencyPercent: 0,
      gridFrequencyHz: 49.81,
      weatherContext: {
        irradianceWm2: prev?.weatherContext?.irradianceWm2 ?? 740,
        windSpeedMs: prev?.weatherContext?.windSpeedMs ?? 7.4,
        temperatureC: prev?.weatherContext?.temperatureC ?? 35,
      },
      timestamp: now,
    });

    await Alert.create({
      sourceId: target._id,
      severity: 'critical',
      title: 'Critical Inverter Trip — 0 MW Output',
      description: `${target.name} experienced a DC-link / inverter fault. Output dropped to 0 MW; grid frequency dipped to 49.81 Hz.`,
      status: 'active',
      createdAt: now,
    });
  }

  if (newTelemetry.length > 0) {
    await Telemetry.insertMany(newTelemetry);
  }

  return {
    scenario,
    affectedCount,
    message: `Simulated scenario "${scenario}" across ${affectedCount} unit(s).`,
    timestamp: now,
  };
}

/**
 * Fetch all plants enriched with their latest telemetry reading.
 */
export async function getLatestPlantsWithTelemetry() {
  const [sources, latestReadings] = await Promise.all([
    EnergySource.find().sort({ type: 1, name: 1 }).lean(),
    Telemetry.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$sourceId', doc: { $first: '$$ROOT' } } },
    ]),
  ]);

  const readingMap = new Map(
    latestReadings.map((r) => [r._id.toString(), r.doc])
  );

  return sources.map((plant) => {
    const latest = readingMap.get(plant._id.toString()) || null;
    return {
      id: plant._id,
      name: plant.name,
      type: plant.type,
      location: plant.location,
      ratedCapacityMW: plant.ratedCapacityMW,
      status: plant.status,
      efficiencyPercent: latest?.efficiencyPercent ?? plant.efficiencyPercent,
      lastUpdated: plant.lastUpdated,
      currentOutputMW: latest?.outputMW ?? 0,
      gridFrequencyHz: latest?.gridFrequencyHz ?? 50.0,
      weatherContext: latest?.weatherContext ?? {
        irradianceWm2: 0,
        windSpeedMs: 0,
        temperatureC: 25,
      },
    };
  });
}

function estimateRegionalDemandMW(totalCapacityMW, date = new Date()) {
  const hour = getIstHour(date);
  // Typical Indian grid diurnal load curve: morning & evening peaks, lower overnight base
  const loadFactor =
    0.56 +
    0.12 * Math.sin(((hour - 8) / 24) * 2 * Math.PI) +
    0.07 * Math.cos(((hour - 19) / 12) * 2 * Math.PI);
  return round2(Math.max(100, totalCapacityMW * clamp(loadFactor, 0.42, 0.82)));
}

/**
 * Build unified grid overview KPIs, grid balance, energy mix, and 24-hour stacked series.
 */
export async function getGridOverview() {
  const [plants, activeAlertsCount, recentTelemetry] = await Promise.all([
    getLatestPlantsWithTelemetry(),
    Alert.countDocuments({ status: { $in: ['active', 'acknowledged'] } }),
    Telemetry.find({
      timestamp: { $gte: new Date(Date.now() - 25 * 3600 * 1000) },
    })
      .sort({ timestamp: 1 })
      .lean(),
  ]);

  const totalCapacityMW = round2(
    plants.reduce((sum, p) => sum + (p.ratedCapacityMW || 0), 0)
  );
  const totalOutputMW = round2(
    plants.reduce((sum, p) => sum + (p.currentOutputMW || 0), 0)
  );
  const capacityUtilizationPercent =
    totalCapacityMW > 0 ? round2((totalOutputMW / totalCapacityMW) * 100) : 0;

  const activeSourcesOnline = plants.filter(
    (p) => p.status !== 'offline' && p.status !== 'fault'
  ).length;

  const activePlants = plants.filter((p) => (p.currentOutputMW || 0) > 0);
  const fleetEfficiencyPercent =
    activePlants.length > 0
      ? round2(
          activePlants.reduce((sum, p) => sum + (p.efficiencyPercent || 0), 0) /
            activePlants.length
        )
      : 0;

  const avgGridFrequencyHz =
    plants.length > 0
      ? round2(
          plants.reduce((sum, p) => sum + (p.gridFrequencyHz || 50), 0) /
            plants.length
        )
      : 50.0;

  // Grid Balance metrics (Supply vs Regional Demand)
  const demandMW = estimateRegionalDemandMW(totalCapacityMW, new Date());
  const netBalanceMW = round2(totalOutputMW - demandMW);
  const balanceStatus =
    Math.abs(netBalanceMW) <= demandMW * 0.05
      ? 'Balanced'
      : netBalanceMW > 0
      ? 'Surplus'
      : 'Deficit';
  const reserveMarginPercent =
    demandMW > 0 ? round2(((totalOutputMW - demandMW) / demandMW) * 100) : 0;

  // Estimate daily CO2 offset based on current generation rate projected across active hours
  const estimatedCO2SavedTonsDay = round2(
    totalOutputMW * 24 * 0.55 * CO2_TONS_PER_MWH
  );

  // Energy mix breakdown (include geothermal/other when present)
  const mixTotals = {
    solar: 0,
    wind: 0,
    hydro: 0,
    biomass: 0,
    geothermal: 0,
    other: 0,
  };
  for (const p of plants) {
    mixTotals[p.type] = round2((mixTotals[p.type] || 0) + (p.currentOutputMW || 0));
  }

  const activeTypes = ['solar', 'wind', 'hydro', 'biomass'];
  if (plants.some((p) => p.type === 'geothermal') || mixTotals.geothermal > 0) {
    activeTypes.push('geothermal');
  }
  if (plants.some((p) => p.type === 'other') || mixTotals.other > 0) {
    activeTypes.push('other');
  }

  const energyMix = activeTypes.map((type) => ({
    type,
    name: type.charAt(0).toUpperCase() + type.slice(1),
    outputMW: mixTotals[type] || 0,
    sharePercent:
      totalOutputMW > 0
        ? round2(((mixTotals[type] || 0) / totalOutputMW) * 100)
        : 0,
  }));

  // Group telemetry into 15-minute buckets and carry forward each active plant's
  // latest output so single-source simulations never zero out other sources.
  const validPlantIds = new Set(plants.map((p) => p.id.toString()));
  const bucketMap = new Map();

  for (const row of recentTelemetry) {
    const srcId = row.sourceId.toString();
    if (!validPlantIds.has(srcId)) continue;

    const dt = new Date(row.timestamp);
    dt.setSeconds(0, 0);
    dt.setMinutes(Math.floor(dt.getMinutes() / 15) * 15);
    const key = dt.toISOString();

    if (!bucketMap.has(key)) {
      bucketMap.set(key, {
        timestamp: key,
        date: dt,
        label: dt.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: 'Asia/Kolkata',
        }),
        _updates: new Map(),
      });
    }

    bucketMap.get(key)._updates.set(srcId, {
      type: row.sourceType,
      mw: row.outputMW,
    });
  }

  const sortedBuckets = Array.from(bucketMap.values()).sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );

  const runningBySource = new Map();
  const fullSeries = sortedBuckets.map((bucket) => {
    for (const [srcId, entry] of bucket._updates.entries()) {
      runningBySource.set(srcId, entry);
    }

    const totals = {
      solar: 0,
      wind: 0,
      hydro: 0,
      biomass: 0,
      geothermal: 0,
      other: 0,
    };
    for (const entry of runningBySource.values()) {
      totals[entry.type] = round2((totals[entry.type] || 0) + entry.mw);
    }

    const bucketDemand = estimateRegionalDemandMW(totalCapacityMW, bucket.date);
    return {
      timestamp: bucket.timestamp,
      label: bucket.label,
      ...totals,
      total: round2(
        totals.solar +
          totals.wind +
          totals.hydro +
          totals.biomass +
          totals.geothermal +
          totals.other
      ),
      demandMW: bucketDemand,
    };
  });

  // Guarantee the rightmost point matches live KPIs & plant cards 1:1
  const timeSeries = fullSeries.slice(-32);
  if (timeSeries.length > 0) {
    const lastIdx = timeSeries.length - 1;
    timeSeries[lastIdx] = {
      ...timeSeries[lastIdx],
      solar: mixTotals.solar,
      wind: mixTotals.wind,
      hydro: mixTotals.hydro,
      biomass: mixTotals.biomass,
      geothermal: mixTotals.geothermal,
      other: mixTotals.other,
      total: totalOutputMW,
      demandMW,
    };
  }

  return {
    kpis: {
      totalOutputMW,
      totalCapacityMW,
      capacityUtilizationPercent,
      fleetEfficiencyPercent,
      activeSourcesOnline,
      totalSources: plants.length,
      activeAlertsCount,
      estimatedCO2SavedTonsDay,
      gridFrequencyHz: avgGridFrequencyHz,
      demandMW,
      netBalanceMW,
      balanceStatus,
      reserveMarginPercent,
    },
    energyMix,
    timeSeries,
    plants,
  };
}

/**
 * Automatically seed demo users, plants, 24h telemetry, and sample alerts on a fresh database.
 */
export async function ensureInitialDataSeeded() {
  for (const demo of DEFAULT_DEMO_USERS) {
    const exists = await User.exists({ email: demo.email });
    if (!exists) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(demo.password, salt);
      await User.create({
        name: demo.name,
        email: demo.email,
        passwordHash,
        role: demo.role,
      });
      console.log(`[Seed] Auto-created demo user: ${demo.email} (${demo.role})`);
    }
  }

  const count = await EnergySource.countDocuments();
  if (count > 0) return false;

  const sources = await EnergySource.insertMany(DEFAULT_PLANTS);
  await generate24hHistory(sources);

  const solarPlant = sources.find((s) => s.type === 'solar');
  const windPlant = sources.find((s) => s.type === 'wind');

  const sampleAlerts = [];
  if (solarPlant) {
    sampleAlerts.push({
      sourceId: solarPlant._id,
      severity: 'warning',
      title: 'Panel Soiling Advisory — String 4',
      description: `Routine optical check indicates mild dust accumulation on ${solarPlant.name}; schedule robotic dry-cleaning cycle.`,
      status: 'active',
    });
  }
  if (windPlant) {
    sampleAlerts.push({
      sourceId: windPlant._id,
      severity: 'info',
      title: 'Yaw Alignment Optimization Completed',
      description: `Automated nacelle yaw calibration improved ${windPlant.name} wake recovery by 2.4%.`,
      status: 'active',
    });
  }

  if (sampleAlerts.length > 0) {
    await Alert.insertMany(sampleAlerts);
  }

  console.log(
    `[Seed] Auto-initialized ${sources.length} renewable plants, 24h telemetry, and ${sampleAlerts.length} sample alerts.`
  );
  return true;
}
