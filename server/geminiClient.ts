import { GoogleGenAI, ThinkingLevel, type GenerateContentResponse } from '@google/genai';
import type { ThinkingPreset, WebSource } from '../src/types/debate.ts';

const GEMINI_4_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-4-argon',
]);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Brak klucza GEMINI_API_KEY po stronie serwera. Sprawdź ustawienia w panelu Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapThinkingLevel(level: ThinkingPreset): ThinkingLevel {
  switch (level) {
    case 'HIGH':
      return ThinkingLevel.HIGH;
    case 'MEDIUM':
      return ThinkingLevel.MEDIUM;
    case 'LOW':
    default:
      return ThinkingLevel.LOW;
  }
}

function extractDomain(uri: string): string {
  try {
    const parsed = new URL(uri);
    const host = parsed.hostname.replace(/^www\./, '');
    if (
      host.includes('vertexaisearch.cloud.google.com') ||
      parsed.pathname.includes('grounding-api-redirect')
    ) {
      return '';
    }
    return host;
  } catch {
    return '';
  }
}

function extractGrounding(response: GenerateContentResponse): {
  sources: WebSource[];
  searchQueries: string[];
} {
  const candidate = response.candidates?.[0];
  const metadata = candidate?.groundingMetadata;
  const chunks = metadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: WebSource[] = [];

  for (const chunk of chunks) {
    const web = chunk?.web;
    if (web?.uri && !seen.has(web.uri)) {
      seen.add(web.uri);
      const cleanDomain = extractDomain(web.uri);
      const title = web.title?.trim() || cleanDomain || 'Źródło internetowe';
      sources.push({
        uri: web.uri,
        title,
        domain: cleanDomain.toLowerCase() === title.toLowerCase() ? '' : cleanDomain,
      });
    }
  }

  const searchQueries = (metadata?.webSearchQueries ?? []).filter(
    (q): q is string => typeof q === 'string' && q.trim().length > 0
  );

  return { sources, searchQueries };
}

function formatGeminiError(err: unknown, model: string): Error {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('403')) {
    return new Error(
      `Odmowa dostępu dla modelu ${model}. Sprawdź swój klucz API w panelu Settings > Secrets.`
    );
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return new Error(
      `Przekroczono limit zapytań (429) dla modelu ${model}. Jeśli korzystasz z modelu płatnego (np. Neon/Carbon), wybierz klucz z włączonym rozliczaniem w Settings > Secrets lub przełącz debatę na Gemini 4 Hydrogen.`
    );
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return new Error(
      `Model ${model} nie jest obecnie dostępny dla tego klucza API (404). Wybierz inny model Google w Konfiguracji (np. Gemini 4 Hydrogen).`
    );
  }
  return new Error(`Błąd wywołania modelu ${model}: ${raw}`);
}

export interface GeminiCallOptions {
  model: string;
  systemInstruction: string;
  userPrompt: string;
  useGoogleSearch?: boolean;
  thinkingLevel?: ThinkingPreset;
}

export interface GeminiCallResult {
  text: string;
  sources: WebSource[];
  searchQueries: string[];
}

export async function callGemini(options: GeminiCallOptions): Promise<GeminiCallResult> {
  const ai = getAiClient();
  const isGemini4 = GEMINI_4_MODELS.has(options.model);

  const config: Record<string, unknown> = {
    systemInstruction: options.systemInstruction,
  };

  if (options.useGoogleSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  if (isGemini4 && options.thinkingLevel) {
    config.thinkingConfig = {
      thinkingLevel: mapThinkingLevel(options.thinkingLevel),
    };
  }

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: options.model,
        contents: options.userPrompt,
        config,
      });

      const text = (response.text ?? '').trim();
      const { sources, searchQueries } = extractGrounding(response);

      if (!text) {
        throw new Error(`Model ${options.model} zwrócił pustą odpowiedź.`);
      }

      return { text, sources, searchQueries };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const isRetryable =
        msg.includes('500') ||
        msg.includes('502') ||
        msg.includes('503') ||
        msg.includes('504') ||
        msg.includes('unavailable') ||
        msg.includes('overloaded');
      if (isRetryable && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
        continue;
      }
      throw formatGeminiError(err, options.model);
    }
  }

  throw formatGeminiError(lastErr, options.model);
}
