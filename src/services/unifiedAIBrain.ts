import { supabase } from "@/integrations/supabase/client";
import { openAiService, ChatMessage, UserContext } from "./openAiService";
import { tokenLimitService, estimateTokenCount, calculateMessageTokens } from "./tokenLimitService";

/**
 * SIMPLIFIED UNIFIED AI BRAIN
 * 
 * Simple pass-through to OpenAI service with token management.
 * No task detection, no intent analysis, no complexity.
 * 
 * CRITICAL: Filters out any contaminated conversation history
 * that might contain meditation suggestions from old responses.
 */

export interface MemoryContext {
  userId: string;
  sessionId: string;
  conversationHistory: ChatMessage[];
  userProfile?: {
    name: string;
    primaryFocus?: string;
    goals?: string[];
    currentStreak?: number;
    preferences?: Record<string, unknown>;
  };
}

export interface AIBrainResponse {
  message: string;
  confidence: number;
  metadata?: Record<string, unknown>;
}

class UnifiedAIBrain {
  private memoryCache: Map<string, MemoryContext> = new Map();

  /**
   * Filter contaminated messages from conversation history
   * Removes any messages that contain meditation/practice suggestions
   */
  private filterContaminatedHistory(history: ChatMessage[]): ChatMessage[] {
    const contaminatedPhrases = [
      "i've selected meditations",
      "i've chosen meditations",
      "here are some meditations",
      "based on what you need",
      "these meditations will help",
      "i recommend these meditations",
      "would you like to try a meditation",
      "let me suggest some meditations",
      "meditation library",
      "practice library",
      "i've found some practices"
    ];

    return history.filter(msg => {
      if (msg.role !== "assistant") return true; // Keep user messages
      
      const content = msg.content.toLowerCase();
      const isContaminated = contaminatedPhrases.some(phrase => content.includes(phrase));
      
      if (isContaminated) {
        console.log("[AIBrain] 🧹 Filtered contaminated message from history");
      }
      
      return !isContaminated;
    });
  }

  async processMessage(
    message: string,
    userId: string,
    options?: {
      sessionId?: string;
      temperature?: number;
      useStreaming?: boolean;
      onChunk?: (chunk: string) => void;
      language?: "en" | "fr" | "es" | "ar";
    }
  ): Promise<AIBrainResponse> {
    try {
      const memoryContext = await this.getMemoryContext(userId, options?.sessionId);

      const userProfile = memoryContext.userProfile;
      const userPlan = (userProfile?.preferences as Record<string, unknown> | undefined)?.["plan"] ?? "free";
      const userRole = (userProfile?.preferences as Record<string, unknown> | undefined)?.["role"] ?? "";

      // Token limit check
      const inputTokens = estimateTokenCount(message);
      const conversationTokens = calculateMessageTokens(memoryContext.conversationHistory);
      const estimatedResponseTokens = 2000;
      const totalEstimatedTokens = inputTokens + conversationTokens + estimatedResponseTokens;

      const tokenCheck = await tokenLimitService.canUseTokens(
        userId,
        totalEstimatedTokens,
        String(userPlan),
        String(userRole)
      );

      if (!tokenCheck.allowed) {
        const limitMessages: Record<"en" | "fr" | "es" | "ar", string> = {
          en: `⚠️ ${tokenCheck.reason}\n\nUpgrade to Premium for 5x more tokens and unlimited access to all features!`,
          fr: `⚠️ ${tokenCheck.reason}\n\nPassez à Premium pour 5x plus de jetons et un accès illimité à toutes les fonctionnalités !`,
          es: `⚠️ ${tokenCheck.reason}\n\n¡Actualiza a Premium para 5x más tokens y acceso ilimitado a todas las funciones!`,
          ar: `⚠️ ${tokenCheck.reason}\n\nقم بالترقية إلى Premium للحصول على 5 أضعاف الرموز والوصول غير المحدود إلى جميع الميزات!`,
        };
        const lang = options?.language ?? "en";
        return {
          message: limitMessages[lang] ?? limitMessages.en,
          confidence: 1,
          metadata: {
            tokenLimitExceeded: true,
            usage: tokenCheck.usage,
            reason: tokenCheck.reason,
          },
        };
      }

      // Build user context
      const userContext: UserContext = {
        userId: memoryContext.userId,
        userName: memoryContext.userProfile?.name ?? "there",
        primaryFocus: memoryContext.userProfile?.primaryFocus,
        goals: memoryContext.userProfile?.goals,
        currentStreak: memoryContext.userProfile?.currentStreak,
        coachingTone: (memoryContext.userProfile?.preferences as Record<string, unknown> | undefined)?.[
          "coachingTone"
        ] as string | undefined,
      };

      // CRITICAL: Filter out contaminated history before sending to AI
      const cleanHistory = this.filterContaminatedHistory(memoryContext.conversationHistory);
      
      console.log(`[AIBrain] History: ${memoryContext.conversationHistory.length} total, ${cleanHistory.length} after filtering`);

      let responseMessage = '';
      
      // Stream or regular response
      if (options?.useStreaming && options.onChunk) {
        await openAiService.sendMessageStream(
          message,
          userContext,
          cleanHistory, // Use filtered history
          options.onChunk,
          {
            temperature: options?.temperature ?? 0.7,
          }
        );
        responseMessage = "Streaming response completed";
      } else {
        const response = await openAiService.sendMessage(
          message,
          userContext,
          cleanHistory, // Use filtered history
          {
            temperature: options?.temperature ?? 0.7,
          }
        );
        responseMessage = response.message;
      }

      // Update memory
      await this.updateMemory(memoryContext, message, responseMessage);

      // Track token usage
      const actualTokensUsed = inputTokens + estimateTokenCount(responseMessage);
      tokenLimitService.incrementUsage(userId, actualTokensUsed).catch((err: unknown) => {
        console.error("[AIBrain] Failed to track token usage:", err);
      });

      return {
        message: responseMessage,
        confidence: 1,
      };

    } catch (error: unknown) {
      console.error("[AIBrain] Error processing message:", error);
      return {
        message: "I'm experiencing technical difficulties. Please try again in a moment.",
        confidence: 0,
        metadata: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      };
    }
  }

  private async getMemoryContext(
    userId: string,
    sessionId?: string
  ): Promise<MemoryContext> {
    const key = `${userId}:${sessionId ?? "default"}`;
    const existing = this.memoryCache.get(key);
    if (existing) {
      return existing;
    }

    const context: MemoryContext = {
      userId,
      sessionId: sessionId ?? "default",
      conversationHistory: [],
    };

    this.memoryCache.set(key, context);
    return context;
  }

  private async updateMemory(
    memoryContext: MemoryContext,
    userMessage: string,
    aiMessage: string
  ): Promise<void> {
    const userChat: ChatMessage = { role: "user", content: userMessage };
    const assistantChat: ChatMessage = { role: "assistant", content: aiMessage };

    memoryContext.conversationHistory.push(userChat, assistantChat);
    
    // Keep only last 20 messages to prevent context bloat
    if (memoryContext.conversationHistory.length > 20) {
      memoryContext.conversationHistory = memoryContext.conversationHistory.slice(-20);
    }
  }

  clearMemoryCache(): void {
    this.memoryCache.clear();
    console.log("[AIBrain] 🧹 Memory cache cleared - all conversation history removed.");
  }

  /**
   * Clear all conversation history for a specific user
   */
  async clearUserConversationHistory(userId: string): Promise<void> {
    try {
      // Clear from database
      const { error } = await supabase
        .from("ai_coaching_sessions")
        .delete()
        .eq("user_id", userId);

      if (error) throw error;

      // Clear from memory cache
      const keysToDelete: string[] = [];
      this.memoryCache.forEach((context, key) => {
        if (context.userId === userId) {
          keysToDelete.push(key);
        }
      });

      keysToDelete.forEach(key => this.memoryCache.delete(key));

      console.log("[AIBrain] 🧹 Cleared all conversation history for user:", userId);
    } catch (error) {
      console.error("[AIBrain] Error clearing conversation history:", error);
    }
  }
}

export const unifiedAIBrain = new UnifiedAIBrain();