
import { supabase } from "@/integrations/supabase/client";

export interface OpenAIConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: string;
}

export interface OpenAIResponse {
  message: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
  model?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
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

export const openAiService = {
  config: {
    baseUrl: "/api/openai",
    model: process.env.NEXT_PUBLIC_OPENAI_MODEL || "gpt-4-turbo-preview",
  },

  async sendMessage(
    message: string,
    userContext: UserContext,
    conversationHistory: ChatMessage[] = [],
    options?: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
    }
  ): Promise<OpenAIResponse> {
    try {
      const selectedModel = options?.model || this.config.model;

      if (!process.env.NEXT_PUBLIC_OPENAI_API_KEY) {
        return {
          message: "OpenAI integration is not configured. Please add your OpenAI API key in the settings.",
          metadata: { error: "missing_credentials" }
        };
      }

      // Build system prompt with user context
      const systemPrompt = this.buildSystemPrompt(userContext);

      // Prepare messages for OpenAI
      const messages: Array<{ role: string; content: string }> = [
        { role: "system", content: systemPrompt }
      ];

      // Add conversation history (last 10 messages for context)
      const recentHistory = conversationHistory.slice(-10);
      messages.push(...recentHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })));

      // Add current user message
      messages.push({
        role: "user",
        content: message
      });

      console.log("[openAiService] Sending message to OpenAI...");

      const response = await fetch(`${this.config.baseUrl}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages,
          model: selectedModel,
          temperature: options?.temperature || 0.7,
          max_tokens: options?.maxTokens || 1000,
          user: userContext.userId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        console.error("[openAiService] API error:", response.status, errorData);

        let userMessage = "I'm experiencing technical difficulties. Please try again in a moment.";
        
        if (response.status === 429) {
          userMessage = "I'm receiving a lot of requests right now. Please wait a moment and try again.";
        } else if (response.status === 401) {
          userMessage = "OpenAI API authentication failed. Please check your API key configuration.";
        } else if (response.status === 500 || response.status === 502 || response.status === 503) {
          userMessage = "The AI service is temporarily unavailable. Please try again in a few moments.";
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
      console.log("[openAiService] Received response from OpenAI");

      // Log interaction for analytics
      await this.logInteraction(userContext.userId, message, data.message, "openai", selectedModel);

      return {
        message: data.message || "I'm here to support you on your journey.",
        sessionId: data.id,
        metadata: {
          provider: "openai",
          model: selectedModel
        },
        model: selectedModel,
        usage: data.usage
      };
    } catch (error) {
      console.error("[openAiService] Error communicating with OpenAI:", error);
      
      const isNetworkError = error instanceof TypeError && error.message.includes("fetch");
      const userMessage = isNetworkError
        ? "Unable to connect to the AI service. Please check your internet connection and try again."
        : "I'm experiencing technical difficulties. Please try again in a moment.";

      return {
        message: userMessage,
        metadata: { 
          error: "api_error", 
          details: error instanceof Error ? error.message : "Unknown error" 
        }
      };
    }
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

Always be supportive, insightful, and action-oriented. Help users see the connection between their practices and their desired outcomes. Keep responses concise but meaningful (aim for 2-4 paragraphs unless more detail is specifically requested).`;
  },

  async logInteraction(
    userId: string,
    userMessage: string,
    aiResponse: string,
    provider: string = "openai",
    model?: string
  ): Promise<void> {
    try {
      const { error } = await supabase.from("ai_coaching_sessions").insert({
        user_id: userId,
        user_message: userMessage,
        ai_response: aiResponse,
        session_date: new Date().toISOString(),
        metadata: {
          provider,
          model
        }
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
            content: session.user_message,
            timestamp: session.session_date
          },
          {
            role: "assistant",
            content: session.ai_response,
            timestamp: session.session_date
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
  },

  /**
   * Streaming support for real-time responses
   */
  async sendMessageStream(
    message: string,
    userContext: UserContext,
    conversationHistory: ChatMessage[] = [],
    onChunk: (chunk: string) => void,
    options?: {
      model?: string;
      temperature?: number;
    }
  ): Promise<void> {
    const selectedModel = options?.model || this.config.model;
    const systemPrompt = this.buildSystemPrompt(userContext);

    const messages: Array<{ role: string; content: string }> = [
      { role: "system", content: systemPrompt }
    ];

    const recentHistory = conversationHistory.slice(-10);
    messages.push(...recentHistory.map(msg => ({
      role: msg.role,
      content: msg.content
    })));

    messages.push({
      role: "user",
      content: message
    });

    const response = await fetch(`${this.config.baseUrl}/chat-stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages,
        model: selectedModel,
        temperature: options?.temperature || 0.7,
        stream: true,
        user: userContext.userId,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("Response body is not readable");
    }

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              onChunk(content);
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
    }
  }
};
