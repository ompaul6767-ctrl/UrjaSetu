import { GoogleGenAI } from '@google/genai';
import { AppError } from '../middleware/error.middleware.js';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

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
  return process.env.GEMINI_MODEL || DEFAULT_MODEL;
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

  const ai = getClient();
  const config = {
    temperature,
    ...(systemInstruction ? { systemInstruction } : {}),
    ...(maxOutputTokens ? { maxOutputTokens } : {}),
  };

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config,
  });

  return {
    text: response.text || '',
    model,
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

  const ai = getClient();
  const config = {
    temperature,
    responseMimeType: 'application/json',
    ...(systemInstruction ? { systemInstruction } : {}),
    ...(responseSchema ? { responseSchema } : {}),
  };

  const response = await ai.models.generateContent({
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
      model,
      usageMetadata: response.usageMetadata || null,
    };
  } catch {
    throw new AppError('AI returned invalid JSON output.', 502, { rawText });
  }
}
