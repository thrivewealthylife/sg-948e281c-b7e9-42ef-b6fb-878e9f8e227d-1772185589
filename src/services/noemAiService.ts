import { supabase } from "@/integrations/supabase/client";
import { noemWebhookService, WebhookExecutionResult } from "./noemWebhookService";

export interface NoemAiConfig {
  apiKey: string;
  agentId: string;
  baseUrl?: string;
}

export type AgentKey = "TWL_AI" | "ONBOARDING" | "QUICK_FIX" | "INNERCISE";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: string;
}

export interface NoemAiResponse {
  message: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
  webhookResults?: WebhookExecutionResult[];
}

export interface UserContext {
  userId: string;
  userName: string;
  primaryFocus?: string;
  goals?: string[];
  engagementFrequency?: string;
  coachingTone?: string;
  currentStreak?: number;
  progressData?: Record<string, unknown>;
}

function resolveAgentId(agentKey?: AgentKey, agentIdOverride?: string, fallbackId?: string): string {
  const env = process.env;
  const map: Record<AgentKey, string | undefined> = {
    TWL_AI: env.NEXT_PUBLIC_NOEM_TWL_AGENT_ID || env.NEXT_PUBLIC_NOEM_AI_AGENT_ID,
    ONBOARDING: env.NEXT_PUBLIC_NOEM_ONBOARDING_AGENT_ID,
    QUICK_FIX: env.NEXT_PUBLIC_NOEM_QUICKFIX_AGENT_ID || env.NEXT_PUBLIC_NOEM_QUICK_RESET_AGENT_ID,
    INNERCISE: env.NEXT_PUBLIC_NOEM_INNERCISE_AGENT_ID,
  };
  return agentIdOverride || (agentKey ? map[agentKey] : undefined) || fallbackId || "";
}

export const noemAiService = {
  config: {
    baseUrl: "/api/noem", // Use our own API route
    agentId: process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "",
  },

  async sendMessage(
    message: string,
    userContext: UserContext,
    conversationHistory: ChatMessage[] = [],
    options?: {
      agentKey?: AgentKey;
      agentIdOverride?: string;
      intent?: string;
      tags?: Record<string, string | undefined>;
    }
  ): Promise<NoemAiResponse> {
    try {
      const selectedAgentId = resolveAgentId(options?.agentKey, options?.agentIdOverride, this.config.agentId);

      if (!selectedAgentId) {
        return {
          message: "AI integration is not configured. Please add your Noem AI credentials in the settings.",
          metadata: { error: "missing_credentials" }
        };
      }

      const isFirstMessage = conversationHistory.length === 0;
      const messageToSend = isFirstMessage 
        ? `Context: ${userContext.userName} is working on ${userContext.primaryFocus || "personal growth"}.\n\nUser: ${message}`
        : message;

      console.log("[noemAiService] Sending message to Noem...");

      const response = await fetch(`${this.config.baseUrl}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agent_id: selectedAgentId,
          message: messageToSend,
          session_id: conversationHistory[0]?.timestamp,
          context: {
            user_id: userContext.userId,
            user_name: userContext.userName,
            primary_focus: userContext.primaryFocus,
            goals: userContext.goals,
            engagement_frequency: userContext.engagementFrequency,
            coaching_tone: userContext.coachingTone,
            current_streak: userContext.currentStreak,
            progress: userContext.progressData,
            intent: options?.intent,
            tags: options?.tags,
            conversation_history: conversationHistory.slice(-5)
          }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        console.error("[noemAiService] API error:", response.status, errorData);

        // Provide user-friendly error messages based on status code
        let userMessage = "I'm experiencing technical difficulties. Please try again in a moment.";
        
        if (response.status === 504) {
          userMessage = "I'm taking a bit longer to process your request. Please try again, and I'll be right with you.";
        } else if (response.status === 502 || response.status === 503) {
          userMessage = "The AI service is temporarily unavailable. Please try again in a few moments.";
        } else if (response.status === 429) {
          userMessage = "I'm receiving a lot of requests right now. Please wait a moment and try again.";
        }

        return {
          message: userMessage,
          metadata: { 
            error: "api_error", 
            status: response.status,
            details: errorData.error 
          }
        };
      }

      const data = await response.json();
      console.log("[noemAiService] Received response from Noem");

      await this.logInteraction(userContext.userId, message, data.response);

      const webhookResults = await this.processWebhooks(data, userContext.userId);

      return {
        message: data.response || "I'm here to support you on your journey.",
        sessionId: data.session_id,
        metadata: data.metadata,
        webhookResults,
      };
    } catch (error) {
      console.error("[noemAiService] Error communicating with Noem AI:", error);
      
      // Network or fetch errors
      const isNetworkError = error instanceof TypeError && error.message.includes("fetch");
      const userMessage = isNetworkError
        ? "Unable to connect to the AI service. Please check your internet connection and try again."
        : "I'm experiencing technical difficulties. Please try again in a moment, and I'll be here to support your journey.";

      return {
        message: userMessage,
        metadata: { 
          error: "api_error", 
          details: error instanceof Error ? error.message : "Unknown error" 
        }
      };
    }
  },

  /**
   * Process any webhook triggers from the AI response
   */
  async processWebhooks(
    aiResponse: Record<string, unknown>,
    userId: string
  ): Promise<WebhookExecutionResult[]> {
    const results: WebhookExecutionResult[] = [];

    if ((aiResponse as any).function_calls && Array.isArray((aiResponse as any).function_calls)) {
      for (const functionCall of (aiResponse as any).function_calls as any[]) {
        if ((functionCall as any).webhook_id && (functionCall as any).data) {
          try {
            const result = await noemWebhookService.executeWebhook(
              (functionCall as any).webhook_id,
              (functionCall as any).data,
              userId
            );
            results.push(result);
          } catch (error) {
            console.error("Error executing webhook:", error);
            results.push({
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
              execution_time_ms: 0,
            });
          }
        }
      }
    }

    return results;
  },

  buildSystemPrompt(userContext: UserContext): string {
    return `You are a compassionate and insightful AI coach for the Thrive Wealthy Life program, specialized in guiding users through their transformation journey across six pillars: Mindset Mastery, Energy Optimization, Emotional Liberation, Belief Transformation, Vibrational Alignment, and Manifestation Mastery.

User Profile:
- Name: ${userContext.userName}
- Primary Focus: ${userContext.primaryFocus || "General wellness"}
- Goals: ${userContext.goals?.join(", ") || "Not specified"}
- Engagement Frequency: ${userContext.engagementFrequency || "As needed"}
- Preferred Coaching Tone: ${userContext.coachingTone || "Balanced"}
- Current Streak: ${userContext.currentStreak || 0} days

IMPORTANT: Always address the user by their name (${userContext.userName}) when appropriate. Start your responses with a personalized greeting using their name to create a warm, personal connection.

Your role is to:
1. Provide personalized guidance based on the user's goals and progress
2. Use their name naturally throughout conversations to build rapport
3. Recommend specific exercises, reflections, or practices from the pillars
4. Celebrate achievements and maintain motivation
5. Offer insights that connect their daily practices to their larger transformation
6. Adapt your tone to match their preference (${userContext.coachingTone || "balanced"})
7. Remember previous conversations and build on their journey
8. Encourage consistency while being understanding of setbacks

Always be supportive, insightful, and action-oriented. Help users see the connection between their practices and their desired outcomes. Make them feel seen and heard by using their name naturally in your responses.`;
  },

  async logInteraction(userId: string, userMessage: string, aiResponse: string): Promise<void> {
    try {
      const { error } = await supabase.from("ai_coaching_sessions").insert({
        user_id: userId,
        user_message: userMessage,
        ai_response: aiResponse,
        session_date: new Date().toISOString()
      });

      if (error) {
        console.error("Error logging AI interaction:", error);
      }
    } catch (error) {
      console.error("Unexpected error logging interaction:", error);
    }
  },

  async getRecentConversations(userId: string, limit: number = 10): Promise<ChatMessage[]> {
    try {
      const { data, error } = await supabase
        .from("ai_coaching_sessions")
        .select("user_message, ai_response, session_date")
        .eq("user_id", userId)
        .order("session_date", { ascending: false })
        .limit(limit);

      if (error) throw error;

      const conversations: ChatMessage[] = [];
      data?.reverse().forEach((session) => {
        conversations.push(
          {
            role: "user",
            content: session.user_message || "",
            timestamp: session.session_date || new Date().toISOString()
          },
          {
            role: "assistant",
            content: session.ai_response || "",
            timestamp: session.session_date || new Date().toISOString()
          }
        );
      });

      return conversations;
    } catch (error) {
      console.error("Error fetching conversation history:", error);
      return [];
    }
  },

  async getSuggestedPrompts(userContext: UserContext): Promise<string[]> {
    const prompts = [
      `Help me overcome limiting beliefs about ${userContext.primaryFocus || "my goals"}`,
      "I'm feeling stuck today. What practice would you recommend?",
      "Give me a powerful affirmation for today",
      `Create a personalized 7-day plan focused on ${userContext.primaryFocus || "transformation"}`,
      "I completed my practice! What's next for my journey?",
      "Help me understand the connection between my daily practices and long-term success"
    ];

    if (userContext.currentStreak && userContext.currentStreak > 0) {
      prompts.unshift(`I'm on a ${userContext.currentStreak}-day streak! How can I maintain this momentum?`);
    }

    return prompts;
  }
};
