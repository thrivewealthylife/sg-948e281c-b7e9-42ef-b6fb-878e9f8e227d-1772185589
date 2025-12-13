import { supabase } from "@/integrations/supabase/client";
import { openAiService, ChatMessage, UserContext } from "./openAiService";
import { tokenLimitService, estimateTokenCount, calculateMessageTokens } from "./tokenLimitService";

export type CoachingTask = "general_chat";

export interface MemoryContext {
  userId: string;
  sessionId: string;
  conversationHistory: ChatMessage[];
  userProfile?: {
    name: string;
    primaryFocus?: string;
    goals?: string[];
    currentStreak?: number;
    recentPractices?: string[];
    preferences?: Record<string, unknown>;
  };
  pillarContext?: {
    pillarId: string;
    pillarName: string;
    pillarSlug: string;
    agentConfig?: unknown;
  };
  taskHistory: {
    task: CoachingTask;
    timestamp: string;
    success: boolean;
  }[];
}

export interface AIBrainResponse {
  message: string;
  task: CoachingTask;
  confidence: number;
  sources?: string[];
  suggestedActions?: string[];
  nextSteps?: string[];
  metadata?: Record<string, unknown>;
}

class UnifiedAIBrain {
  private memoryCache: Map<string, MemoryContext> = new Map();

  async processMessage(
    message: string,
    userId: string,
    options?: {
      sessionId?: string;
      pillarSlug?: string;
      temperature?: number;
      useStreaming?: boolean;
      onChunk?: (chunk: string) => void;
      language?: "en" | "fr" | "es" | "ar";
    }
  ): Promise<AIBrainResponse> {
    try {
      const memoryContext = await this.getMemoryContext(
        userId,
        options?.sessionId,
        options?.pillarSlug
      );

      const userProfile = memoryContext.userProfile;
      const userPlan =
        (userProfile?.preferences as Record<string, unknown> | undefined)?.["plan"] ?? "free";
      const userRole =
        (userProfile?.preferences as Record<string, unknown> | undefined)?.["role"] ?? "";

      const inputTokens = estimateTokenCount(message);
      const conversationTokens = calculateMessageTokens(memoryContext.conversationHistory);
      const estimatedResponseTokens = 2000;
      const totalEstimatedTokens = inputTokens + conversationTokens + estimatedResponseTokens;

      console.log(
        `[AIBrain] Token check: ${totalEstimatedTokens} tokens estimated for user plan: ${String(
          userPlan
        )}`
      );

      const tokenCheck = await tokenLimitService.canUseTokens(
        userId,
        totalEstimatedTokens,
        String(userPlan),
        String(userRole)
      );
      if (!tokenCheck.allowed) {
        console.warn(
          `[AIBrain] Token limit exceeded for user ${userId}: ${tokenCheck.reason}`
        );
        const limitMessages: Record<"en" | "fr" | "es" | "ar", string> = {
          en: `⚠️ ${tokenCheck.reason}\n\nUpgrade to Premium for 5x more tokens and unlimited access to all features!`,
          fr: `⚠️ ${tokenCheck.reason}\n\nPassez à Premium pour 5x plus de jetons et un accès illimité à toutes les fonctionnalités !`,
          es: `⚠️ ${tokenCheck.reason}\n\n¡Actualiza a Premium para 5x más tokens y acceso ilimitado a todas las funciones!`,
          ar: `⚠️ ${tokenCheck.reason}\n\nقم بالترقية إلى Premium للحصول على 5 أضعاف الرموز والوصول غير المحدود إلى جميع الميزات!`,
        };
        const lang = options?.language ?? "en";
        return {
          message: limitMessages[lang] ?? limitMessages.en,
          task: "general_chat",
          confidence: 1,
          metadata: {
            tokenLimitExceeded: true,
            usage: tokenCheck.usage,
            reason: tokenCheck.reason,
          },
        };
      }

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

      const history = memoryContext.conversationHistory;

      let responseMessage = '';
      
      if (options?.useStreaming && options.onChunk) {
        await openAiService.sendMessageStream(
          message,
          userContext,
          history,
          options.onChunk,
          {
            temperature: options?.temperature ?? 0.7,
            pillarSlug: options?.pillarSlug,
          }
        );
        responseMessage = "Streaming response completed";
      } else {
        const response = await openAiService.sendMessage(
          message,
          userContext,
          history,
          {
            temperature: options?.temperature ?? 0.7,
            pillarSlug: options?.pillarSlug,
          }
        );
        responseMessage = response.message;
      }

      await this.updateMemory(memoryContext, message, responseMessage, 'general_chat');

      const actualTokensUsed = inputTokens + estimateTokenCount(responseMessage);
      tokenLimitService.incrementUsage(userId, actualTokensUsed).catch((err: unknown) => {
        console.error("[AIBrain] Failed to track token usage:", err);
      });

      await this.logInteraction(userId, message, {
        message: responseMessage,
        task: 'general_chat',
        confidence: 1,
      });

      return {
        message: responseMessage,
        task: 'general_chat',
        confidence: 1,
      };

    } catch (error: unknown) {
      console.error("[AIBrain] Error processing message:", error);
      return {
        message: "I'm experiencing technical difficulties. Please try again in a moment.",
        task: "general_chat",
        confidence: 0,
        metadata: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      };
    }
  }

  private async getMemoryContext(
    userId: string,
    sessionId?: string,
    pillarSlug?: string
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
      taskHistory: [],
    };

    this.memoryCache.set(key, context);
    return context;
  }

  private async updateMemory(
    memoryContext: MemoryContext,
    userMessage: string,
    aiMessage: string,
    task: CoachingTask
  ): Promise<void> {
    const userChat: ChatMessage = { role: "user", content: userMessage };
    const assistantChat: ChatMessage = { role: "assistant", content: aiMessage };

    memoryContext.conversationHistory.push(userChat, assistantChat);
    memoryContext.taskHistory.push({
      task,
      timestamp: new Date().toISOString(),
      success: true,
    });
  }

  private async logInteraction(
    userId: string,
    message: string,
    response: AIBrainResponse
  ): Promise<void> {
    try {
      await (supabase as any).from("ai_interactions").insert({
        user_id: userId,
        input: message,
        output: response.message,
        task: "general_chat",
        confidence: response.confidence,
        metadata: response.metadata ?? {},
        created_at: new Date().toISOString(),
      });
    } catch (error: unknown) {
      console.warn("[AIBrain] Failed to log interaction:", error);
    }
  }

  clearMemoryCache(): void {
    this.memoryCache.clear();
    console.log("[AIBrain] Memory cache cleared.");
  }
}

export const unifiedAIBrain = new UnifiedAIBrain();