/**
 * Vercel AI Provider Configuration
 * 
 * This wraps OpenAI API calls with Vercel's AI infrastructure:
 * - AI Gateway with intelligent caching
 * - Edge runtime optimization
 * - Request deduplication
 * - Built-in monitoring
 * 
 * IMPORTANT: This is used by openAiService.ts - don't call directly
 */

import { createOpenAI } from '@ai-sdk/openai';
import { streamText, generateText } from 'ai';

/**
 * AVAILABLE OPENAI MODELS (December 2024 - Project Whitelist)
 * 
 * Chat Models:
 * - GPT-5.2: Latest and most capable (gpt-5.2-2025-12-11, gpt-5.2, gpt-5.2-chat-latest)
 * - GPT-5.1: Advanced reasoning (gpt-5.1-2025-11-13, gpt-5.1, gpt-5.1-chat-latest)
 * - GPT-5: Balanced performance (gpt-5-2025-08-07, gpt-5)
 * - GPT-4o: Optimized multimodal (gpt-4o-2024-11-20, gpt-4o-realtime-preview-2024-12-17)
 * - GPT-4 Turbo: Legacy but reliable (gpt-4-turbo)
 * - Mini: Fast and cost-effective (gpt-5-mini-2025-08-07)
 * 
 * Audio Models:
 * - TTS: tts-1-hd (high quality), tts-1 (standard)
 * - Audio Processing: gpt-audio-2025-08-28
 * - Speech-to-Text: whisper-1
 */

export const AVAILABLE_CHAT_MODELS = {
  // GPT-5.2 - Latest and most capable
  GPT_5_2_LATEST: 'gpt-5.2-2025-12-11',
  GPT_5_2: 'gpt-5.2',
  GPT_5_2_CHAT_LATEST: 'gpt-5.2-chat-latest',
  
  // GPT-5.1 - Advanced reasoning
  GPT_5_1_LATEST: 'gpt-5.1-2025-11-13',
  GPT_5_1: 'gpt-5.1',
  GPT_5_1_CHAT_LATEST: 'gpt-5.1-chat-latest',
  
  // GPT-5 - Balanced performance
  GPT_5_LATEST: 'gpt-5-2025-08-07',
  GPT_5: 'gpt-5',
  
  // GPT-4o - Optimized multimodal
  GPT_4O_LATEST: 'gpt-4o-2024-11-20',
  GPT_4O_REALTIME: 'gpt-4o-realtime-preview-2024-12-17',
  
  // Legacy models
  GPT_4_TURBO: 'gpt-4-turbo',
  
  // Mini models - Fast and cost-effective
  GPT_5_MINI: 'gpt-5-mini-2025-08-07',
} as const;

export const AVAILABLE_AUDIO_MODELS = {
  // Text-to-Speech
  TTS_HD: 'tts-1-hd',
  TTS_STANDARD: 'tts-1',
  
  // Audio Processing
  GPT_AUDIO: 'gpt-audio-2025-08-28',
  
  // Speech-to-Text
  WHISPER: 'whisper-1',
} as const;

/**
 * Default models based on use case
 */
export const DEFAULT_MODELS = {
  CHAT: AVAILABLE_CHAT_MODELS.GPT_5_2_LATEST,
  CHAT_LATEST: AVAILABLE_CHAT_MODELS.GPT_5_2_CHAT_LATEST,
  FAST: AVAILABLE_CHAT_MODELS.GPT_5_MINI,
  REALTIME: AVAILABLE_CHAT_MODELS.GPT_4O_REALTIME,
  FALLBACK: AVAILABLE_CHAT_MODELS.GPT_4O_LATEST,
  TTS_HIGH_QUALITY: AVAILABLE_AUDIO_MODELS.TTS_HD,
  TTS_STANDARD: AVAILABLE_AUDIO_MODELS.TTS_STANDARD,
  TRANSCRIPTION: AVAILABLE_AUDIO_MODELS.WHISPER,
  AUDIO_PROCESSING: AVAILABLE_AUDIO_MODELS.GPT_AUDIO,
} as const;

/**
 * All allowed models (for validation)
 */
export const ALLOWED_MODELS = [
  ...Object.values(AVAILABLE_CHAT_MODELS),
  ...Object.values(AVAILABLE_AUDIO_MODELS),
] as const;

export type AllowedModel = typeof ALLOWED_MODELS[number];

/**
 * Validate if a model is allowed
 */
export function isAllowedModel(model: string): model is AllowedModel {
  return ALLOWED_MODELS.includes(model as AllowedModel);
}

/**
 * Get the best available model from a preference list
 */
export function getBestAvailableModel(preferences: string[]): string {
  for (const model of preferences) {
    if (isAllowedModel(model)) {
      return model;
    }
  }
  return DEFAULT_MODELS.CHAT;
}

export interface AIProviderConfig {
  apiKey?: string;
  model?: string;
  baseURL?: string;
}

/**
 * Create OpenAI provider with Vercel AI SDK
 * Automatically uses AI Gateway when deployed to Vercel
 */
export function createAIProvider(config?: AIProviderConfig) {
  const apiKey = config?.apiKey || process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error('OpenAI API key is required');
  }

  // Use createOpenAI factory to create a custom provider instance
  return createOpenAI({
    apiKey,
    baseURL: config?.baseURL || process.env.OPENAI_API_BASE,
  });
}

/**
 * Generate streaming response with AI Gateway optimization
 * Automatically cached and deduplicated by Vercel
 */
export async function generateStreamingResponse(
  messages: Array<{ role: string; content: string }>,
  options?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    userId?: string;
  }
) {
  const provider = createAIProvider();
  const requestedModel = options?.model || 
                          process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                          DEFAULT_MODELS.CHAT;
  
  // Validate and fallback if needed
  const model = isAllowedModel(requestedModel) 
    ? requestedModel 
    : DEFAULT_MODELS.CHAT;

  if (!isAllowedModel(requestedModel)) {
    console.warn(`[AI Provider] Model ${requestedModel} not allowed, using ${model}`);
  }

  return streamText({
    model: provider(model),
    messages: messages.map(m => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    })),
    temperature: options?.temperature ?? 0.7,
    // Enable Vercel AI Gateway features
    experimental_telemetry: {
      isEnabled: true,
      functionId: 'twl-ai-chat',
      metadata: {
        userId: options?.userId ?? 'anonymous',
        model,
      },
    },
  });
}

/**
 * Generate non-streaming response with AI Gateway optimization
 */
export async function generateNonStreamingResponse(
  messages: Array<{ role: string; content: string }>,
  options?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    userId?: string;
  }
) {
  const provider = createAIProvider();
  const requestedModel = options?.model || 
                          process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                          DEFAULT_MODELS.CHAT;
  
  // Validate and fallback if needed
  const model = isAllowedModel(requestedModel) 
    ? requestedModel 
    : DEFAULT_MODELS.CHAT;

  if (!isAllowedModel(requestedModel)) {
    console.warn(`[AI Provider] Model ${requestedModel} not allowed, using ${model}`);
  }

  return generateText({
    model: provider(model),
    messages: messages.map(m => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    })),
    temperature: options?.temperature ?? 0.7,
    experimental_telemetry: {
      isEnabled: true,
      functionId: 'twl-ai-chat',
      metadata: {
        userId: options?.userId ?? 'anonymous',
        model,
      },
    },
  });
}

/**
 * Cache configuration for different request types
 * Vercel AI Gateway will automatically cache based on these hints
 */
export const CACHE_CONFIG = {
  // High cache - content rarely changes
  meditation: { maxAge: 3600, staleWhileRevalidate: 7200 }, // 1h cache, 2h stale
  affirmation: { maxAge: 3600, staleWhileRevalidate: 7200 },
  course_content: { maxAge: 86400, staleWhileRevalidate: 172800 }, // 24h cache, 48h stale
  
  // Medium cache - content changes occasionally
  practice_recommendation: { maxAge: 1800, staleWhileRevalidate: 3600 }, // 30min cache, 1h stale
  pillar_guidance: { maxAge: 1800, staleWhileRevalidate: 3600 },
  
  // Low cache - personalized content
  general_chat: { maxAge: 300, staleWhileRevalidate: 600 }, // 5min cache, 10min stale
  journaling: { maxAge: 0, staleWhileRevalidate: 0 }, // No cache
  
  // No cache - highly personalized
  visualization: { maxAge: 0, staleWhileRevalidate: 0 },
};

/**
 * Get cache configuration for request type
 */
export function getCacheConfig(requestType?: string) {
  if (!requestType) return CACHE_CONFIG.general_chat;
  return CACHE_CONFIG[requestType as keyof typeof CACHE_CONFIG] || CACHE_CONFIG.general_chat;
}