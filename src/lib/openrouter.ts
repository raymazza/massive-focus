import type {
  OpenRouterMessage,
  OpenRouterResponse,
  OpenRouterModel,
} from '@/types/openrouter';
import { OpenRouterError } from '@/types/openrouter';

const BASE_URL = 'https://openrouter.ai/api/v1';
const APP_REFERER = 'https://massivefocus.com';
const APP_TITLE = 'Massive Focus';

interface ChatOptions {
  model: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

function buildHeaders(apiKey: string): Record<string, string> {
  return {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': APP_REFERER,
    'X-Title': APP_TITLE,
  };
}

export async function chatCompletion(
  apiKey: string,
  options: ChatOptions,
): Promise<string> {
  const controller = new AbortController();
  const timeout = options.timeoutMs ?? 60_000; // default 60s
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: buildHeaders(apiKey),
      signal: controller.signal,
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.8,
        max_tokens: options.maxTokens ?? 500,
        ...(options.jsonMode && { response_format: { type: 'json_object' } }),
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new OpenRouterError(response.status, error);
    }

    const data: OpenRouterResponse = await response.json();
    return data.choices[0].message.content;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeout / 1000)}s. The model may be overloaded — try again or switch models.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function streamChatCompletion(
  apiKey: string,
  options: ChatOptions,
): Promise<ReadableStream<Uint8Array>> {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: buildHeaders(apiKey),
    body: JSON.stringify({
      model: options.model,
      messages: options.messages,
      temperature: options.temperature ?? 0.8,
      max_tokens: options.maxTokens ?? 500,
      stream: true,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Unknown error' }));
    throw new OpenRouterError(response.status, error);
  }

  if (!response.body) {
    throw new Error('No response body from OpenRouter');
  }

  return response.body;
}

let modelCache: { models: OpenRouterModel[]; fetchedAt: number } | null = null;
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

export async function listModels(apiKey: string): Promise<OpenRouterModel[]> {
  if (modelCache && Date.now() - modelCache.fetchedAt < CACHE_DURATION_MS) {
    return modelCache.models;
  }

  const response = await fetch(`${BASE_URL}/models`, {
    headers: { 'Authorization': `Bearer ${apiKey}` },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Unknown error' }));
    throw new OpenRouterError(response.status, error);
  }

  const data = await response.json();
  const models: OpenRouterModel[] = data.data;

  modelCache = { models, fetchedAt: Date.now() };
  return models;
}

export function clearModelCache() {
  modelCache = null;
}
