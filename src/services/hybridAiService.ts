
import { openAiService, OpenAIResponse } from "./openAiService";
import { noemAiService, NoemAiResponse } from "./noemAiService";
import type { UserContext, ChatMessage } from "./openAiService";

export type AIProvider = "noem" | "openai" | "hybrid";

export interface HybridAIConfig {
  primaryProvider: AIProvider;
  fallbackEnabled: boolean;
}

export interface HybridAIResponse {
  message: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
  provider: "noem" | "openai";
  isFallback?: boolean;
}

/**
 * Hybrid AI Service - Smart routing between Noem and OpenAI
 * 
 * Features:
 * - Automatic failover from Noem to OpenAI
 * - Provider selection
 * - Unified interface for both providers
 * - Error handling and retry logic
 */
export const hybridAiService = {
  config: {
    primaryProvider: (process.env.NEXT_PUBLIC_AI_PROVIDER as AIProvider) || "hybrid",
    fallbackEnabled: true,
  },

  /**
   * Send message with smart provider selection and fallback
   */
  async sendMessage(
    message: string,
    userContext: UserContext,
    conversationHistory: ChatMessage[] = [],
    options?: {
      preferredProvider?: AIProvider;
      disableFallback?: boolean;
    }
  ): Promise<HybridAIResponse> {
    const provider = options?.preferredProvider || this.config.primaryProvider;
    const fallbackEnabled = !options?.disableFallback && this.config.fallbackEnabled;

    // If provider is explicitly set to OpenAI, use it directly
    if (provider === "openai") {
      const response = await openAiService.sendMessage(message, userContext, conversationHistory);
      return {
        ...response,
        provider: "openai",
        isFallback: false,
      };
    }

    // If provider is explicitly set to Noem, use it (with optional fallback)
    if (provider === "noem") {
      try {
        const response = await noemAiService.sendMessage(message, userContext, conversationHistory);
        
        // Check if Noem returned an error
        if (response.metadata?.error && fallbackEnabled) {
          console.log("[HybridAI] Noem error detected, falling back to OpenAI");
          return await this.fallbackToOpenAI(message, userContext, conversationHistory);
        }

        return {
          ...response,
          provider: "noem",
          isFallback: false,
        };
      } catch (error) {
        console.error("[HybridAI] Noem request failed:", error);
        
        if (fallbackEnabled) {
          return await this.fallbackToOpenAI(message, userContext, conversationHistory);
        }

        throw error;
      }
    }

    // Hybrid mode: Try Noem first, fallback to OpenAI on error
    try {
      console.log("[HybridAI] Attempting Noem (primary)...");
      const noemResponse = await noemAiService.sendMessage(message, userContext, conversationHistory);
      
      // Check if Noem returned an error
      if (noemResponse.metadata?.error) {
        console.log("[HybridAI] Noem returned error, falling back to OpenAI");
        return await this.fallbackToOpenAI(message, userContext, conversationHistory);
      }

      return {
        ...noemResponse,
        provider: "noem",
        isFallback: false,
      };
    } catch (error) {
      console.error("[HybridAI] Noem request failed, falling back to OpenAI:", error);
      return await this.fallbackToOpenAI(message, userContext, conversationHistory);
    }
  },

  /**
   * Fallback to OpenAI when primary provider fails
   */
  async fallbackToOpenAI(
    message: string,
    userContext: UserContext,
    conversationHistory: ChatMessage[] = []
  ): Promise<HybridAIResponse> {
    console.log("[HybridAI] Using OpenAI as fallback...");
    
    try {
      const response = await openAiService.sendMessage(message, userContext, conversationHistory);
      
      return {
        ...response,
        provider: "openai",
        isFallback: true,
        metadata: {
          ...response.metadata,
          fallbackReason: "Primary provider unavailable",
        },
      };
    } catch (error) {
      console.error("[HybridAI] OpenAI fallback also failed:", error);
      
      // Both providers failed - return a friendly error message
      return {
        message: "I'm experiencing connectivity issues with both AI services. Please try again in a moment, or check your internet connection.",
        provider: "openai",
        isFallback: true,
        metadata: {
          error: "all_providers_failed",
          details: error instanceof Error ? error.message : "Unknown error",
        },
      };
    }
  },

  /**
   * Get available providers based on configuration
   */
  getAvailableProviders(): Array<{ id: AIProvider; name: string; available: boolean }> {
    return [
      {
        id: "noem",
        name: "Noem AI (Coaching Specialist)",
        available: !!process.env.NEXT_PUBLIC_NOEM_AI_API_KEY,
      },
      {
        id: "openai",
        name: "OpenAI GPT-4 (General AI)",
        available: !!process.env.NEXT_PUBLIC_OPENAI_API_KEY,
      },
      {
        id: "hybrid",
        name: "Hybrid (Smart Fallback)",
        available: !!process.env.NEXT_PUBLIC_NOEM_AI_API_KEY || !!process.env.NEXT_PUBLIC_OPENAI_API_KEY,
      },
    ];
  },

  /**
   * Test connection to a specific provider
   */
  async testProvider(provider: "noem" | "openai", userId: string): Promise<{
    success: boolean;
    responseTime: number;
    error?: string;
  }> {
    const startTime = Date.now();
    
    try {
      const testContext: UserContext = {
        userId,
        userName: "Test User",
        primaryFocus: "Testing",
      };

      if (provider === "noem") {
        const response = await noemAiService.sendMessage(
          "Test connection",
          testContext,
          []
        );
        
        return {
          success: !response.metadata?.error,
          responseTime: Date.now() - startTime,
          error: response.metadata?.error as string | undefined,
        };
      } else {
        const response = await openAiService.sendMessage(
          "Test connection",
          testContext,
          []
        );
        
        return {
          success: !response.metadata?.error,
          responseTime: Date.now() - startTime,
          error: response.metadata?.error as string | undefined,
        };
      }
    } catch (error) {
      return {
        success: false,
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
};
