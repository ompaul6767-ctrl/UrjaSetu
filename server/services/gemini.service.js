import { GoogleGenAI, Type } from '@google/genai';
import { AppError } from '../middleware/error.middleware.js';

const DEFAULT_MODEL = 'gemini-4-hydrogen';

let cachedClient = null;
let cachedApiKey = null;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      'Gemini AI is not configured. Set GEMINI_API_KEY in server/.env.',
      503
    );
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }

  return cachedClient;
}

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getDefaultModel() {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

async function generateWithFallback({ model, contents, config }) {
  const ai = getClient();
  const envFallback = process.env.GEMINI_FALLBACK_MODEL?.trim();
  const candidates = Array.from(
    new Set(
      [
        model,
        envFallback,
        'gemini-3.5-flash-lite',
        'gemini-3.5-flash',
        'gemini-3-flash-preview',
      ].filter(Boolean)
    )
  );

  let lastError;
  for (let i = 0; i < candidates.length; i += 1) {
    const activeModel = candidates[i];
    try {
      const response = await ai.models.generateContent({
        model: activeModel,
        contents,
        config,
      });
      return { response, usedModel: activeModel };
    } catch (err) {
      lastError = err;
      const isRetryable =
        err?.status === 503 || err?.status === 429 || err?.status === 404;
      if (!isRetryable) throw err;

      // Retry primary once after a short pause before trying fallback models
      if (i === 0 && err?.status !== 404) {
        await new Promise((r) => setTimeout(r, 600));
        try {
          const retryResponse = await ai.models.generateContent({
            model: activeModel,
            contents,
            config,
          });
          return { response: retryResponse, usedModel: activeModel };
        } catch (retryErr) {
          lastError = retryErr;
        }
      }
    }
  }

  throw lastError;
}

/**
 * Generate plain text or markdown from Gemini.
 */
export async function generateText({
  prompt,
  systemInstruction,
  model = getDefaultModel(),
  temperature = 0.7,
  maxOutputTokens,
}) {
  if (!prompt || typeof prompt !== 'string') {
    throw new AppError('A non-empty string prompt is required.', 400);
  }

  const config = {
    temperature,
    ...(systemInstruction ? { systemInstruction } : {}),
    ...(maxOutputTokens ? { maxOutputTokens } : {}),
  };

  const { response, usedModel } = await generateWithFallback({
    model,
    contents: prompt,
    config,
  });

  return {
    text: response.text || '',
    model: usedModel,
    usageMetadata: response.usageMetadata || null,
  };
}

/**
 * Generate structured JSON from Gemini with optional responseSchema.
 */
export async function generateStructuredJSON({
  prompt,
  systemInstruction,
  responseSchema,
  model = getDefaultModel(),
  temperature = 0.2,
}) {
  if (!prompt || typeof prompt !== 'string') {
    throw new AppError('A non-empty string prompt is required.', 400);
  }

  const config = {
    temperature,
    responseMimeType: 'application/json',
    ...(systemInstruction ? { systemInstruction } : {}),
    ...(responseSchema ? { responseSchema } : {}),
  };

  const { response, usedModel } = await generateWithFallback({
    model,
    contents: prompt,
    config,
  });

  const rawText = (response.text || '').trim();
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    const data = JSON.parse(cleaned);
    return {
      data,
      rawText,
      model: usedModel,
      usageMetadata: response.usageMetadata || null,
    };
  } catch {
    throw new AppError('AI returned invalid JSON output.', 502, { rawText });
  }
}

/**
 * Post-response verification: clamp optimizationScore (0-100), enforce deterministic
 * CO2 offset from Node.js totals, and cross-check cited plant names/MW values.
 */
export function verifyGridAnalysis(rawAnalysis, gridContext) {
  const verified = gridContext.verifiedTotals || {};
  const plants = gridContext.plants || [];
  const kpis = gridContext.kpis || {};

  const totalOutputMW = verified.totalOutputMW ?? kpis.totalOutputMW ?? 0;
  const totalRatedMW = verified.totalRatedMW ?? kpis.totalCapacityMW ?? 0;
  const verifiedCO2SavedTons =
    verified.verifiedCO2SavedTonsDay ??
    Number((totalOutputMW * 24 * 0.82).toFixed(1));

  const clampedScore = Math.min(
    100,
    Math.max(0, Math.round(Number(rawAnalysis?.optimizationScore) || 0))
  );

  const combinedText = [
    rawAnalysis?.gridHealthSummary || '',
    rawAnalysis?.rootCauseAnalysis || '',
    ...(Array.isArray(rawAnalysis?.dispatchRecommendations)
      ? rawAnalysis.dispatchRecommendations
      : []),
  ].join(' ');

  const citedPlantsFound = [];
  const mismatchedClaims = [];

  for (const plant of plants) {
    if (combinedText.toLowerCase().includes(plant.name.toLowerCase())) {
      citedPlantsFound.push(plant.name);
      // Check if any MW number close to this plant name exceeds its rated capacity
      const escaped = plant.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const nearPattern = new RegExp(`${escaped}[^.\\n]{0,60}?(\\d+(?:\\.\\d+)?)\\s*MW`, 'gi');
      let match;
      while ((match = nearPattern.exec(combinedText)) !== null) {
        const citedMW = Number(match[1]);
        if (citedMW > plant.ratedCapacityMW * 1.01) {
          mismatchedClaims.push(
            `${plant.name} cited at ${citedMW} MW exceeds rated ${plant.ratedCapacityMW} MW`
          );
        }
      }
    }
  }

  return {
    gridHealthSummary: String(
      rawAnalysis?.gridHealthSummary ||
        `Grid generating ${totalOutputMW} MW of ${totalRatedMW} MW rated capacity.`
    ),
    rootCauseAnalysis: String(
      rawAnalysis?.rootCauseAnalysis || 'Telemetry verification complete.'
    ),
    dispatchRecommendations: Array.isArray(rawAnalysis?.dispatchRecommendations)
      ? rawAnalysis.dispatchRecommendations.map(String)
      : [],
    estimatedCO2SavedTons: verifiedCO2SavedTons,
    optimizationScore: clampedScore,
    factCheck: {
      verified: mismatchedClaims.length === 0,
      totalRatedMW,
      totalOutputMW,
      overallUtilizationPct:
        verified.overallUtilizationPct ?? kpis.capacityUtilizationPercent ?? 0,
      verifiedCO2SavedTons,
      citedPlantsFound,
      mismatchedClaims,
    },
  };
}

/**
 * Analyze multi-source renewable grid telemetry and active alerts into structured JSON.
 */
export async function analyzeGridWithGemini(gridContext) {
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      gridHealthSummary: {
        type: Type.STRING,
        description: 'A crisp 2-sentence executive summary of overall grid health.',
      },
      rootCauseAnalysis: {
        type: Type.STRING,
        description:
          'Concise root-cause diagnosis of any active faults, drops, or degraded units (or confirm nominal operation).',
      },
      dispatchRecommendations: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description:
          '3 to 4 concrete, actionable grid dispatch or maintenance steps referencing actual plant names and MW values.',
      },
      estimatedCO2SavedTons: {
        type: Type.NUMBER,
        description:
          'Must equal verifiedTotals.verifiedCO2SavedTonsDay from the input snapshot.',
      },
      optimizationScore: {
        type: Type.NUMBER,
        description: 'Integer grid optimization score from 0 to 100.',
      },
    },
    required: [
      'gridHealthSummary',
      'rootCauseAnalysis',
      'dispatchRecommendations',
      'estimatedCO2SavedTons',
      'optimizationScore',
    ],
  };

  const systemInstruction =
    'You are an expert Renewable Grid Operations AI Copilot for UrjaSetu, monitoring Solar, Wind, Hydro, Biomass, Geothermal, and other renewable sources. Use ONLY the verifiedTotals and plant records in the JSON snapshot. Never invent plant names or MW values exceeding ratedCapacityMW.';

  const prompt = `Analyze this live multi-source renewable grid snapshot and return structured recommendations:\n${JSON.stringify(
    gridContext,
    null,
    2
  )}`;

  try {
    const result = await generateStructuredJSON({
      prompt,
      systemInstruction,
      responseSchema,
      temperature: 0.25,
    });
    return {
      ...result,
      data: verifyGridAnalysis(result.data, gridContext),
    };
  } catch {
    const verified = gridContext.verifiedTotals || {};
    const kpis = gridContext.kpis || {};
    const plants = gridContext.plants || [];
    const alerts = gridContext.activeAlerts || [];
    const faulted = plants.filter(
      (p) => p.status === 'fault' || p.status === 'degraded'
    );
    const dispatchable = plants.filter(
      (p) =>
        (p.type === 'hydro' || p.type === 'biomass' || p.type === 'geothermal') &&
        p.status === 'optimal'
    );

    const recs = [];
    if (faulted.length > 0) {
      recs.push(
        `Dispatch field diagnostics for ${faulted.map((p) => p.name).join(', ')} to restore lost generation capacity.`
      );
    }
    if (dispatchable.length > 0) {
      recs.push(
        `Increase baseload dispatch on ${dispatchable[0].name} (${dispatchable[0].currentOutputMW}/${dispatchable[0].ratedCapacityMW} MW) to stabilize grid frequency at 50.00 Hz.`
      );
    }
    if (kpis.balanceStatus === 'Deficit') {
      recs.push(
        `Cover the ${Math.abs(kpis.netBalanceMW || 0)} MW supply deficit using spinning hydro reserves and demand-response load shifting.`
      );
    } else {
      recs.push(
        `Route excess ${Math.max(0, kpis.netBalanceMW || 0)} MW renewable generation toward battery storage or pumped-hydro charging.`
      );
    }

    const score = Math.max(
      35,
      Math.min(
        98,
        Math.round(
          (verified.overallUtilizationPct ?? kpis.capacityUtilizationPercent ?? 60) * 0.7 +
            (kpis.activeSourcesOnline / Math.max(1, kpis.totalSources)) * 30 -
            faulted.length * 8
        )
      )
    );

    const fallbackRaw = {
      gridHealthSummary: `Grid is generating ${verified.totalOutputMW ?? kpis.totalOutputMW ?? 0} MW of ${verified.totalRatedMW ?? kpis.totalCapacityMW ?? 0} MW rated (${verified.overallUtilizationPct ?? kpis.capacityUtilizationPercent ?? 0}% utilization) against ${kpis.demandMW ?? 0} MW demand at ${kpis.gridFrequencyHz ?? 50} Hz.`,
      rootCauseAnalysis:
        alerts.length > 0
          ? `${alerts.length} open operational alert(s): ${alerts
              .slice(0, 2)
              .map((a) => `${a.plant} (${a.title})`)
              .join('; ')}.`
          : 'All synchronized renewable units are operating within nominal parameters.',
      dispatchRecommendations: recs,
      estimatedCO2SavedTons:
        verified.verifiedCO2SavedTonsDay ?? kpis.estimatedCO2SavedTonsDay ?? 0,
      optimizationScore: score,
    };

    return {
      data: verifyGridAnalysis(fallbackRaw, gridContext),
      model: 'urjasetu-telemetry-fallback',
      usageMetadata: null,
    };
  }
}

/**
 * Answer an operator's natural-language question grounded in live MongoDB grid telemetry.
 */
export async function askGridCopilot({ question, gridContext }) {
  const systemInstruction =
    'You are the UrjaSetu Renewable Grid Operations Copilot. Answer operator questions concisely (3-5 sentences or bullet points) using ONLY the provided live plant telemetry, grid balance, energy mix, and active alerts. Cite exact plant names and MW numbers.';

  const prompt = `Live Grid Context:\n${JSON.stringify(
    gridContext,
    null,
    2
  )}\n\nOperator Question: ${question}`;

  try {
    return await generateText({
      prompt,
      systemInstruction,
      temperature: 0.35,
    });
  } catch {
    const kpis = gridContext.kpis || {};
    const plants = [...(gridContext.plants || [])];
    const getUtil = (p) => p.utilizationPct ?? p.efficiencyPercent ?? 0;
    const topEff = [...plants].sort((a, b) => getUtil(b) - getUtil(a))[0];
    const degraded = plants.filter(
      (p) => p.status === 'fault' || p.status === 'degraded'
    );

    const summary = [
      `Live grid generation is ${kpis.totalOutputMW ?? 0} MW vs ${kpis.demandMW ?? 0} MW demand (${kpis.balanceStatus || 'Balanced'}, net ${kpis.netBalanceMW ?? 0} MW) at ${kpis.gridFrequencyHz ?? 50} Hz.`,
      topEff
        ? `Highest-utilization unit right now is ${topEff.name} (${topEff.type}) at ${getUtil(topEff)}% (${topEff.currentOutputMW}/${topEff.ratedCapacityMW} MW).`
        : '',
      degraded.length > 0
        ? `Attention needed on ${degraded.map((d) => `${d.name} (${d.status}, ${d.currentOutputMW} MW)`).join(', ')}.`
        : 'All monitored renewable units are currently online without faults.',
    ]
      .filter(Boolean)
      .join(' ');

    return {
      text: summary,
      model: 'urjasetu-telemetry-fallback',
      usageMetadata: null,
    };
  }
}

/**
 * Diagnose a single plant alert using recent telemetry context.
 */
export async function diagnoseAlertWithGemini({ alert, plant, recentTelemetry }) {
  const systemInstruction =
    'You are a Senior Renewable Plant Reliability Engineer. Provide a concise 3-part diagnosis: (1) Likely Root Cause, (2) Immediate Grid Mitigation, and (3) Field Inspection Step. Keep it under 110 words.';

  const prompt = `Alert Details:\n${JSON.stringify(
    {
      severity: alert.severity,
      title: alert.title,
      description: alert.description,
      plant: plant
        ? {
            name: plant.name,
            type: plant.type,
            status: plant.status,
            ratedCapacityMW: plant.ratedCapacityMW,
            location: plant.location,
          }
        : null,
      recentTelemetry: recentTelemetry.slice(0, 5),
    },
    null,
    2
  )}`;

  try {
    return await generateText({
      prompt,
      systemInstruction,
      temperature: 0.3,
    });
  } catch {
    const plantName = plant?.name || 'affected unit';
    return {
      text: `1) Likely Root Cause: ${alert.title} on ${plantName} (${plant?.type || 'renewable'}) based on recent telemetry drop.\n2) Immediate Grid Mitigation: Ramp dispatchable hydro/biomass reserves to offset output shortfall and hold 50.00 Hz.\n3) Field Inspection: Inspect inverter/SCADA telemetry bus and weather sensor feed at ${plant?.location?.city || 'site'}.`,
      model: 'urjasetu-telemetry-fallback',
      usageMetadata: null,
    };
  }
}
