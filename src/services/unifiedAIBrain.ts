import { supabase } from "@/integrations/supabase/client";
import { openAiService, ChatMessage, UserContext } from "./openAiService";
import { tokenLimitService, estimateTokenCount, calculateMessageTokens } from "./tokenLimitService";
import { profileService } from "./profileService";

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
      "i've found some practices",
      "i've selected practices",
      "i've chosen practices",
      "here are some practices",
      "these practices will help",
      "i recommend these practices",
      "would you like to try a practice",
      "let me suggest some practices",
      "breathing exercise",
      "visualization exercise",
      "affirmation practice",
      "content library",
      "exercises from",
      "i've found exercises",
      "try this meditation",
      "try this practice",
      "try this exercise"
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
      systemOverride?: string;
    }
  ): Promise<AIBrainResponse> {
    try {
      const memoryContext = await this.getMemoryContext(userId, options?.sessionId);

      // 🔥 TOKEN LIMITS COMPLETELY DISABLED - NO CHECKS
      console.log("[AIBrain] ⚠️ TOKEN LIMITS DISABLED - Admin mode");

      // 🆕 LOAD ACTUAL USER PROFILE
      let userName = "there";
      let primaryFocus: string | undefined;
      
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, metadata")
          .eq("id", userId)
          .single();
        
        if (profile) {
          userName = profile.full_name || "there";
          primaryFocus = (profile.metadata as any)?.primary_focus;
          console.log("[AIBrain] ✅ Loaded user profile:", { userName, primaryFocus });
        }
      } catch (profileError) {
        console.warn("[AIBrain] ⚠️ Could not load user profile, using defaults");
      }

      // Build user context WITH REAL USERNAME
      const userContext: UserContext = {
        userId: memoryContext.userId,
        userName, // ✅ Now uses real username from database
        primaryFocus,
        goals: memoryContext.userProfile?.goals,
        currentStreak: memoryContext.userProfile?.currentStreak,
        coachingTone: (memoryContext.userProfile?.preferences as Record<string, unknown> | undefined)?.[
          "coachingTone"
        ] as string | undefined,
      };

      console.log("[AIBrain] 👤 User context:", userContext);

      // CRITICAL: Filter out contaminated history before sending to AI
      const cleanHistory = this.filterContaminatedHistory(memoryContext.conversationHistory);
      
      console.log(`[AIBrain] History: ${memoryContext.conversationHistory.length} total, ${cleanHistory.length} after filtering`);

      let responseMessage = '';
      
      // Stream or regular response
      if (options?.useStreaming && options.onChunk) {
        console.log("[AIBrain] 🌊 Starting streaming response...");
        
        // Call streaming service and WAIT for it to complete
        await openAiService.sendMessageStream(
          message,
          userContext,
          cleanHistory,
          (chunk: string) => {
            responseMessage += chunk;
            options.onChunk!(chunk);
          },
          {
            temperature: options?.temperature ?? 0.7,
            systemOverride: options?.systemOverride
          }
        );
        
        console.log("[AIBrain] ✅ Streaming completed, total length:", responseMessage.length);
        
        if (!responseMessage || responseMessage.length === 0) {
          console.error("[AIBrain] ❌ No response received from streaming!");
          responseMessage = "I apologize, but I didn't receive a complete response. Please try again.";
        }
      } else {
        console.log("[AIBrain] 📝 Starting non-streaming response...");
        const response = await openAiService.sendMessage(
          message,
          userContext,
          cleanHistory,
          {
            temperature: options?.temperature ?? 0.7,
            systemOverride: options?.systemOverride
          }
        );
        responseMessage = response.message;
        console.log("[AIBrain] ✅ Response received, length:", responseMessage.length);
      }

      // Update memory
      await this.updateMemory(memoryContext, message, responseMessage);

      // 🔥 TOKEN TRACKING DISABLED - No usage tracking
      console.log("[AIBrain] ⚠️ TOKEN TRACKING DISABLED - Admin mode");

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