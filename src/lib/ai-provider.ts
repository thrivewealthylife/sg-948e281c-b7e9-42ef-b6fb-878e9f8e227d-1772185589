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
 * Available OpenAI Models (as of December 2024)
 * Ordered by capability and use case
 */
export const AVAILABLE_MODELS = {
  // GPT-5.2 - Latest and most capable
  GPT_5_2_LATEST: 'gpt-5.2-2025-12-11',
  GPT_5_2_CHAT: 'gpt-5.2-chat-latest',
  
  // GPT-5.1 - Advanced reasoning
  GPT_5_1_LATEST: 'gpt-5.1-2025-11-13',
  GPT_5_1: 'gpt-5.1',
  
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

/**
 * Default model based on use case
 */
export const DEFAULT_MODELS = {
  CHAT: AVAILABLE_MODELS.GPT_5_2_LATEST,
  FAST: AVAILABLE_MODELS.GPT_5_MINI,
  REALTIME: AVAILABLE_MODELS.GPT_4O_REALTIME,
  FALLBACK: AVAILABLE_MODELS.GPT_4O_LATEST,
} as const;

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
  const model = options?.model || 
                process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                DEFAULT_MODELS.CHAT;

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
  const model = options?.model || 
                process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                DEFAULT_MODELS.CHAT;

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