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
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL?.trim();
  const candidates =
    fallbackModel && fallbackModel !== model ? [model, fallbackModel] : [model];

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
      const isTransient = err?.status === 503 || err?.status === 429;
      if (!isTransient) throw err;

      // Retry primary once after a short pause before trying fallback model
      if (i === 0) {
        await new Promise((r) => setTimeout(r, 800));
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
        description: 'Estimated daily CO2 offset in metric tons based on live generation.',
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
    'You are an expert Renewable Grid Operations AI Copilot for an integrated multi-source monitoring control room (Solar, Wind, Hydro, Biomass). Analyze the live telemetry snapshot accurately using real plant names, MW figures, weather conditions, and active alerts.';

  const prompt = `Analyze this live multi-source renewable grid snapshot and return structured recommendations:\n${JSON.stringify(
    gridContext,
    null,
    2
  )}`;

  return generateStructuredJSON({
    prompt,
    systemInstruction,
    responseSchema,
    temperature: 0.25,
  });
}

/**
 * Answer an operator's natural-language question grounded in live MongoDB grid telemetry.
 */
export async function askGridCopilot({ question, gridContext }) {
  const systemInstruction =
    'You are the UrjaSetu Renewable Grid Operations Copilot. Answer operator questions concisely (3-5 sentences or bullet points) using ONLY the provided live plant telemetry, energy mix, and active alerts. Cite exact plant names and MW numbers.';

  const prompt = `Live Grid Context:\n${JSON.stringify(
    gridContext,
    null,
    2
  )}\n\nOperator Question: ${question}`;

  return generateText({
    prompt,
    systemInstruction,
    temperature: 0.35,
  });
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

  return generateText({
    prompt,
    systemInstruction,
    temperature: 0.3,
  });
}
