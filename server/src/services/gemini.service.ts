import { getGeminiClient, getGeminiModel } from '../config/gemini.ts';
import { env } from '../config/env.ts';
import { AppError } from '../middleware/errorHandler.ts';

export async function withTimeout<T>(promise: Promise<T>, timeoutMs = env.aiTimeoutMs): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new AppError(504, 'The AI request timed out. Please try again.', 'AI_TIMEOUT', true)),
      timeoutMs
    );
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer!);
  }
}

export function extractJsonFromText(text: string): any {
  if (!text) return null;
  const cleaned = text.trim();
  const markdownRegex = /```(?:json)?\s*([\s\S]*?)\s*```/i;
  const match = cleaned.match(markdownRegex);
  const target = (match ? match[1] : cleaned).trim();

  try {
    return JSON.parse(target);
  } catch {
    const startObj = target.indexOf('{');
    const startArr = target.indexOf('[');
    let start = -1;
    let endChar = '';
    if (startObj !== -1 && (startArr === -1 || startObj < startArr)) {
      start = startObj;
      endChar = '}';
    } else if (startArr !== -1) {
      start = startArr;
      endChar = ']';
    }
    if (start !== -1) {
      const end = target.lastIndexOf(endChar);
      if (end !== -1 && end > start) {
        try {
          return JSON.parse(target.substring(start, end + 1));
        } catch {
          return null;
        }
      }
    }
    return null;
  }
}

function mapGeminiError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  const status = (error as any)?.status || (error as any)?.statusCode;
  const message = error instanceof Error ? error.message : String(error || '');

  if (status === 429 || /rate limit|quota|resource_exhausted|429/i.test(message)) {
    return new AppError(
      429,
      'Gemini API rate limit or quota reached. Please wait a short moment and try again.',
      'GEMINI_RATE_LIMIT',
      true
    );
  }

  if (status === 401 || status === 403 || /api key|unauthorized|permission/i.test(message)) {
    return new AppError(
      503,
      'Gemini API authentication failed. Please verify the server GEMINI_API_KEY configuration.',
      'GEMINI_AUTH_ERROR',
      false
    );
  }

  if (status === 503 || /UNAVAILABLE|high demand/i.test(message)) {
    return new AppError(
      503,
      'Gemini AI is temporarily experiencing high demand. Please retry in a few seconds.',
      'GEMINI_UNAVAILABLE',
      true
    );
  }

  if (/timeout|timed out|abort/i.test(message)) {
    return new AppError(504, 'Gemini API took too long to respond. Please retry.', 'AI_TIMEOUT', true);
  }

  console.error('[Gemini Service Error]', message);
  return new AppError(
    502,
    'Unable to complete the AI request right now. Please try again.',
    'GEMINI_UPSTREAM_ERROR',
    true
  );
}

function getModelFallbackChain(preferLite?: boolean): string[] {
  const primary = getGeminiModel(false);
  const lite = getGeminiModel(true);
  const candidates = preferLite
    ? [lite, primary, 'gemini-2.5-flash', 'gemini-3.5-flash-lite']
    : [primary, lite, 'gemini-2.5-flash', 'gemini-3.5-flash-lite'];
  return Array.from(new Set(candidates.filter(Boolean)));
}

function isTransientModelError(err: unknown): boolean {
  const status = (err as any)?.status || (err as any)?.statusCode;
  const msg = err instanceof Error ? err.message : String(err || '');
  return status === 503 || status === 404 || /UNAVAILABLE|high demand|not found/i.test(msg);
}

export interface GenerateStructuredOptions {
  prompt: string;
  systemInstruction: string;
  responseSchema?: any;
  preferLite?: boolean;
  timeoutMs?: number;
}

export async function generateStructuredJson<T = any>(options: GenerateStructuredOptions): Promise<T> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new AppError(
      503,
      'Gemini AI is not configured on the server. Set GEMINI_API_KEY in your server .env file.',
      'AI_NOT_CONFIGURED',
      false
    );
  }

  const models = getModelFallbackChain(options.preferLite);
  let lastError: unknown;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: options.prompt,
          config: {
            systemInstruction: options.systemInstruction,
            responseMimeType: 'application/json',
            ...(options.responseSchema ? { responseSchema: options.responseSchema } : {}),
          },
        }),
        options.timeoutMs ?? env.aiTimeoutMs
      );

      const parsed = extractJsonFromText(response.text || '');
      if (!parsed || typeof parsed !== 'object') {
        throw new AppError(
          502,
          'AI returned an unexpected response format. Please retry.',
          'INVALID_AI_RESPONSE',
          true
        );
      }
      return parsed as T;
    } catch (err) {
      lastError = err;
      if (i < models.length - 1 && isTransientModelError(err)) {
        console.warn(`[Gemini Fallback] Model ${model} unavailable, trying ${models[i + 1]}...`);
        continue;
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
}

export async function generatePlainText(options: {
  prompt: string;
  systemInstruction: string;
  preferLite?: boolean;
  timeoutMs?: number;
}): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new AppError(
      503,
      'Gemini AI is not configured on the server. Set GEMINI_API_KEY in your server .env file.',
      'AI_NOT_CONFIGURED',
      false
    );
  }

  const models = getModelFallbackChain(options.preferLite);
  let lastError: unknown;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: options.prompt,
          config: {
            systemInstruction: options.systemInstruction,
          },
        }),
        options.timeoutMs ?? env.aiTimeoutMs
      );

      const text = (response.text || '').trim();
      if (!text) {
        throw new AppError(502, 'AI returned an empty response. Please retry.', 'EMPTY_AI_RESPONSE', true);
      }
      return text;
    } catch (err) {
      lastError = err;
      if (i < models.length - 1 && isTransientModelError(err)) {
        console.warn(`[Gemini Fallback] Model ${model} unavailable, trying ${models[i + 1]}...`);
        continue;
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
}
