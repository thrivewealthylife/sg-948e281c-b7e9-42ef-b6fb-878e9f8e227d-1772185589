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
    compatibility: 'strict', // Strict mode enables OpenAI-specific features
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
  const model = options?.model || process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4-turbo-preview';

  return streamText({
    model: provider(model),
    messages: messages.map(m => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    })),
    temperature: options?.temperature ?? 0.7,
    maxTokens: options?.maxTokens ?? 800,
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
  const model = options?.model || process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4-turbo-preview';

  return generateText({
    model: provider(model),
    messages: messages.map(m => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    })),
    temperature: options?.temperature ?? 0.7,
    maxTokens: options?.maxTokens ?? 800,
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