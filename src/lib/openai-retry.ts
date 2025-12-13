/**
 * OpenAI API Retry Logic with Exponential Backoff
 * Handles transient failures (rate limits, server errors) gracefully
 */

import OpenAI from "openai";
import { openaiCircuitBreaker } from "./circuit-breaker";
import { DEFAULT_MODELS } from "./ai-provider";

const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 1000;

/**
 * Create chat completion with automatic retry on transient failures
 * Uses circuit breaker to prevent cascading failures
 */
export async function createChatCompletionWithRetry(
  openai: OpenAI,
  params: OpenAI.ChatCompletionCreateParams,
  retries = MAX_RETRIES
): Promise<OpenAI.ChatCompletion> {
  // Streaming is not used in this implementation, so we ensure it's disabled.
  const nonStreamParams: OpenAI.ChatCompletionCreateParams = { ...params, stream: false };

  return await openaiCircuitBreaker.execute(
    async () => {
      try {
        // The return type is guaranteed to be ChatCompletion because stream is false
        return await openai.chat.completions.create(nonStreamParams) as OpenAI.ChatCompletion;
      } catch (error: any) {
        // Check if error is retryable
        const isRetryable = error?.status && [429, 500, 502, 503, 504].includes(error.status);
        
        if (retries > 0 && isRetryable) {
          // Calculate exponential backoff delay
          const attempt = MAX_RETRIES - retries + 1;
          const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
          
          console.log(
            `[OpenAI Retry] Attempt ${attempt}/${MAX_RETRIES} failed with status ${error.status}. ` +
            `Retrying after ${delay}ms... (${retries} attempts left)`
          );
          
          await new Promise(resolve => setTimeout(resolve, delay));
          
          // Recursive retry
          return createChatCompletionWithRetry(openai, nonStreamParams, retries - 1);
        }
        
        // Non-retryable error or out of retries
        console.error(`[OpenAI Retry] Failed after ${MAX_RETRIES - retries + 1} attempts:`, {
          status: error?.status,
          message: error?.message,
          code: error?.code,
        });
        
        throw error;
      }
    },
    // Fallback: Return error response instead of crashing
    async () => {
      console.warn('[OpenAI Retry] Circuit breaker open - returning fallback response');
      
      return {
        id: 'fallback-' + Date.now(),
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: params.model || DEFAULT_MODELS.CHAT,
        choices: [{
          index: 0,
          message: {
            role: 'assistant',
            content: "I apologize, but I'm experiencing technical difficulties right now. Our AI service is temporarily unavailable. Please try again in a few moments.",
          },
          finish_reason: 'stop',
        }],
        usage: {
          prompt_tokens: 0,
          completion_tokens: 0,
          total_tokens: 0,
        },
      } as OpenAI.ChatCompletion;
    }
  );
}

/**
 * Create TTS audio with automatic retry
 */
export async function createTTSWithRetry(
  openai: OpenAI,
  params: {
    model: "tts-1" | "tts-1-hd";
    voice: string;
    input: string;
    speed?: number;
  },
  retries = MAX_RETRIES
): Promise<Response> {
  return await openaiCircuitBreaker.execute(
    async () => {
      try {
        return await openai.audio.speech.create(params);
      } catch (error: any) {
        const isRetryable = error?.status && [429, 500, 502, 503, 504].includes(error.status);
        
        if (retries > 0 && isRetryable) {
          const attempt = MAX_RETRIES - retries + 1;
          const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
          
          console.log(`[OpenAI TTS Retry] Retrying after ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          
          return createTTSWithRetry(openai, params, retries - 1);
        }
        
        throw error;
      }
    }
  );
}
