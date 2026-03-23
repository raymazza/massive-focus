export type OpenRouterContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string; detail?: 'auto' | 'low' | 'high' } };

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | OpenRouterContentPart[];
}

export interface OpenRouterRequest {
  model: string;
  messages: OpenRouterMessage[];
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  response_format?: { type: 'json_object' };
}

export interface OpenRouterChoice {
  message: {
    role: string;
    content: string;
  };
  finish_reason: string;
}

export interface OpenRouterResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: OpenRouterChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface OpenRouterStreamDelta {
  content?: string;
  role?: string;
}

export interface OpenRouterStreamChoice {
  delta: OpenRouterStreamDelta;
  finish_reason: string | null;
  index: number;
}

export interface OpenRouterStreamChunk {
  id: string;
  object: 'chat.completion.chunk';
  created: number;
  model: string;
  choices: OpenRouterStreamChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface OpenRouterModel {
  id: string;
  name: string;
  description: string;
  context_length: number;
  pricing: {
    prompt: string;
    completion: string;
  };
  top_provider: {
    context_length: number;
    is_moderated: boolean;
  };
}

export interface OpenRouterModelTier {
  id: string;
  label: string;
  description: string;
  tier: 'premium' | 'budget';
}

export const RECOMMENDED_MODELS: OpenRouterModelTier[] = [
  {
    id: 'anthropic/claude-sonnet-4',
    label: 'Claude Sonnet 4',
    description: 'Excellent at staying in character, nuanced responses',
    tier: 'premium',
  },
  {
    id: 'openai/gpt-4o',
    label: 'GPT-4o',
    description: 'Strong general performance, fast',
    tier: 'premium',
  },
  {
    id: 'google/gemini-2.5-pro-preview',
    label: 'Gemini 2.5 Pro',
    description: 'Large context window, good for long sessions',
    tier: 'premium',
  },
  {
    id: 'anthropic/claude-haiku-3.5',
    label: 'Claude 3.5 Haiku',
    description: 'Fast and affordable, good for testing',
    tier: 'budget',
  },
  {
    id: 'openai/gpt-4o-mini',
    label: 'GPT-4o Mini',
    description: 'Cheapest option, suitable for quick iterations',
    tier: 'budget',
  },
];

export class OpenRouterError extends Error {
  constructor(
    public statusCode: number,
    public errorBody: Record<string, unknown>,
  ) {
    super(`OpenRouter API error (${statusCode}): ${JSON.stringify(errorBody)}`);
    this.name = 'OpenRouterError';
  }
}
