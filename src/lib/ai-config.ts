/**
 * AI SDK CONFIGURATION
 * 
 * Centralized configuration for Vercel AI SDK with AI Gateway
 */

import { openai } from "@ai-sdk/openai";

// AI Gateway configuration
const aiGatewayConfig = process.env.VERCEL_AI_GATEWAY_ENABLED === "true"
  ? {
      // Vercel AI Gateway automatically uses the AI_GATEWAY_API_KEY from env
      // No additional configuration needed - it just works!
    }
  : undefined;

/**
 * Get configured OpenAI model with AI Gateway support
 */
export function getAIModel(modelName = "gpt-4o-mini") {
  return openai(modelName, aiGatewayConfig);
}

/**
 * Default chat configuration
 */
export const defaultChatConfig = {
  temperature: 0.7,
  maxTokens: 800,
  model: "gpt-4o-mini",
};

/**
 * Streaming configuration
 */
export const streamConfig = {
  ...defaultChatConfig,
  stream: true,
};