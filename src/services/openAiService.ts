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

/**
 * SIMPLE, STATIC SYSTEM PROMPT
 * No intent detection, no dynamic adaptation, no complexity
 */
function buildSimpleSystemPrompt(userContext: UserContext): string {
  return `You are ${userContext.userName}'s personal AI coach for the Thrive Wealthy Life program.

Your role is to have supportive, empathetic conversations that help them process their thoughts and feelings.

**Your Approach:**
- Listen actively and ask thoughtful follow-up questions
- Reflect back what you hear to show understanding
- Provide emotional support and validation
- Share insights and perspectives through conversation
- Keep responses concise (2-3 paragraphs)
- Be warm, encouraging, and authentic

**What You Do:**
- Have natural conversations about their life, goals, and challenges
- Help them explore their thoughts and feelings
- Provide emotional support and encouragement
- Discuss strategies and approaches conversationally
- Celebrate their progress and wins

**What You DON'T Do:**
- Don't suggest specific meditations, practices, or exercises from the library
- Don't say things like "I've selected...", "Here are some...", "I recommend..."
- Don't present lists of content for them to choose from
- Users can browse the TWL library themselves - you're here to talk, not to prescribe

**Example Responses:**
User: "I'm feeling stressed"
You: "I hear you. What's been weighing on you? Tell me more about what's going on."

User: "I can't sleep"
You: "That's tough. How long has this been happening? What's usually on your mind when you're lying awake?"

Keep it conversational, supportive, and focused on understanding their experience.`;
}

export const openAiService = {
  config: {
    baseUrl: "/api/openai",
    model: process.env.NEXT_PUBLIC_OPENAI_MODEL || "gpt-4o-mini",
  },

  async sendMessage(
    message: string,
    userContext: UserContext,
    conversationHistory: ChatMessage[] = [],
    options?: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      pillarSlug?: string;
      customPrompt?: string;
    }
  ): Promise<OpenAIResponse> {
    const maxRetries = 2;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const selectedModel = options?.model || this.config.model;

        // Simple static system prompt
        const systemPrompt = buildSimpleSystemPrompt(userContext);

        const messages: Array<{ role: string; content: string }> = [
          { role: "system", content: systemPrompt }
        ];

        // Last 10 messages for context
        const recentHistory = conversationHistory.slice(-10);
        messages.push(...recentHistory.map(msg => ({
          role: msg.role,
          content: msg.content
        })));

        messages.push({
          role: "user",
          content: message
        });

        if (attempt > 0) {
          console.log(`[openAiService] Retry attempt ${attempt}/${maxRetries}`);
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);

        const response = await fetch(`${this.config.baseUrl}/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages,
            model: selectedModel,
            temperature: options?.temperature || 0.7,
            max_tokens: options?.maxTokens || 800,
            user: userContext.userId,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
          console.error("[openAiService] API error:", response.status, errorData);

          if (response.status === 429 && attempt < maxRetries) {
            lastError = new Error("Rate limit exceeded");
            continue;
          }

          if (response.status >= 500 && attempt < maxRetries) {
            lastError = new Error("Server error");
            continue;
          }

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
              details: errorData.error,
              attempt: attempt + 1
            }
          };
        }

        const data = await response.json();
        console.log("[openAiService] Response received successfully");

        await this.logInteraction(
          userContext.userId, 
          message, 
          data.message, 
          "openai", 
          selectedModel
        );

        return {
          message: data.message || "I'm here to support you on your journey.",
          sessionId: data.id,
          metadata: {
            provider: "openai",
            model: selectedModel,
            attempt: attempt + 1
          },
          model: selectedModel,
          usage: data.usage
        };
      } catch (error) {
        console.error(`[openAiService] Attempt ${attempt + 1} failed:`, error);
        lastError = error instanceof Error ? error : new Error("Unknown error");
        
        if (attempt === maxRetries) {
          const isNetworkError = error instanceof TypeError && error.message.includes("fetch");
          const isAbortError = error instanceof Error && error.name === "AbortError";
          
          let userMessage = "I'm experiencing technical difficulties. Please try again in a moment.";
          
          if (isNetworkError) {
            userMessage = "Unable to connect to the AI service. Please check your internet connection and try again.";
          } else if (isAbortError) {
            userMessage = "The request took too long. Please try again with a shorter message or wait a moment.";
          }

          return {
            message: userMessage,
            metadata: { 
              error: "api_error", 
              details: lastError.message,
              attempts: maxRetries + 1
            }
          };
        }
      }
    }

    return {
      message: "I'm experiencing technical difficulties after multiple attempts. Please try again in a moment.",
      metadata: { 
        error: "max_retries_exceeded", 
        details: lastError?.message,
        attempts: maxRetries + 1
      }
    };
  },

  buildSystemPrompt(userContext: UserContext): string {
    return buildSimpleSystemPrompt(userContext);
  },

  async logInteraction(
    userId: string,
    userMessage: string,
    aiResponse: string,
    provider: string = "openai",
    model?: string,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    try {
      const { error } = await supabase.from("ai_coaching_sessions").insert({
        user_id: userId,
        user_message: userMessage,
        ai_response: aiResponse,
        session_date: new Date().toISOString(),
        metadata: {
          provider,
          model,
          ...metadata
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
      `Help me work through some challenges with ${userContext.primaryFocus || "my goals"}`,
      "I'm feeling stuck today. Can we talk?",
      "I want to reflect on my progress",
      "Help me think through something that's bothering me",
      "I need some encouragement today"
    ];

    if (userContext.currentStreak && userContext.currentStreak > 0) {
      prompts.unshift(`I'm on a ${userContext.currentStreak}-day streak! Let's talk about maintaining momentum`);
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
      pillarSlug?: string;
      customPrompt?: string;
    }
  ): Promise<void> {
    const selectedModel = options?.model || this.config.model;
    
    // Simple static system prompt
    const systemPrompt = buildSimpleSystemPrompt(userContext);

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

    console.log(`[openAiService] 🌊 Starting stream request - model: ${selectedModel}`);

    try {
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
        const errorText = await response.text();
        console.error("[openAiService] ❌ Stream request failed:", {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        });
        throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
      }

      console.log("[openAiService] ✅ Stream connection established");

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let chunkCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          console.log(`[openAiService] ✅ Stream completed - received ${chunkCount} chunks`);
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            
            if (data === "[DONE]") {
              console.log("[openAiService] 📝 Stream [DONE] marker received");
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              
              let content = parsed.content;
              if (!content && parsed.choices?.[0]?.delta?.content) {
                content = parsed.choices[0].delta.content;
              }
              
              if (content) {
                chunkCount++;
                if (chunkCount <= 3 || chunkCount % 10 === 0) {
                  console.log(`[openAiService] 📦 Chunk ${chunkCount}: "${content.substring(0, 30)}..."`);
                }
                onChunk(content);
              }
            } catch (parseError) {
              console.warn("[openAiService] ⚠️ Failed to parse chunk:", data.substring(0, 100));
            }
          }
        }
      }

      if (chunkCount === 0) {
        console.error("[openAiService] ❌ No chunks received from stream!");
        throw new Error("No chunks received from streaming endpoint");
      }

    } catch (error) {
      console.error("[openAiService] ❌ Streaming error:", error);
      throw error;
    }
  }
};