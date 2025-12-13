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
 * Conversation Flow Engine: Detects user intent and adapts coaching style
 */
interface ConversationIntent {
  type: "exploration" | "guidance" | "support" | "practice" | "reflection" | "celebration";
  confidence: number;
  suggestedApproach: string;
}

function detectConversationIntent(message: string, history: ChatMessage[]): ConversationIntent {
  const lower = message.toLowerCase();
  
  // Celebration/Progress (high energy)
  if (/(completed|finished|did it|achieved|success|won|breakthrough)/i.test(lower)) {
    return {
      type: "celebration",
      confidence: 0.9,
      suggestedApproach: "Celebrate their win, acknowledge their progress, and suggest building on this momentum. Keep it energetic and forward-looking."
    };
  }
  
  // Support/Struggle (empathetic)
  if (/(stuck|frustrated|hard|difficult|struggling|can't|help|lost|confused)/i.test(lower)) {
    return {
      type: "support",
      confidence: 0.85,
      suggestedApproach: "Provide empathetic support first, then offer practical next steps. Break down complexity. Remind them of past progress."
    };
  }
  
  // Practice/Action (directive)
  if (/(how do|show me|teach|practice|exercise|what should|give me|recommend)/i.test(lower)) {
    return {
      type: "practice",
      confidence: 0.8,
      suggestedApproach: "Provide specific, actionable guidance. Reference relevant TWL practices. Keep instructions clear and simple."
    };
  }
  
  // Reflection/Understanding (thoughtful)
  if (/(why|understand|meaning|purpose|connect|realize|insight|feel like)/i.test(lower)) {
    return {
      type: "reflection",
      confidence: 0.75,
      suggestedApproach: "Guide them to their own insights through thoughtful questions. Connect dots between practices and outcomes. Be contemplative."
    };
  }
  
  // Guidance/Direction (structured)
  if (/(plan|strategy|next|should|path|journey|roadmap|where|what's next)/i.test(lower)) {
    return {
      type: "guidance",
      confidence: 0.8,
      suggestedApproach: "Provide clear direction aligned with their pillar focus. Offer structured next steps. Reference their journey phase."
    };
  }
  
  // Default to exploration (open)
  return {
    type: "exploration",
    confidence: 0.6,
    suggestedApproach: "Engage in open dialogue. Ask clarifying questions. Adapt based on their response. Stay curious about their needs."
  };
}

/**
 * Compile dynamic system prompt combining base + pillar + intent + context
 */
function compileDynamicPrompt(
  userContext: UserContext,
  intent: ConversationIntent,
  pillarSlug?: string,
  customPrompt?: string
): string {
  // 1. Base Identity
  const baseIdentity = `You are a compassionate and insightful AI coach for the Thrive Wealthy Life program. Your role is to guide ${userContext.userName} through their transformation journey with wisdom, empathy, and practical action.`;
  
  // 2. User Context
  const contextBlock = `
**User Profile:**
- Name: ${userContext.userName}
- Primary Focus: ${userContext.primaryFocus || "General wellness"}
- Goals: ${userContext.goals?.join(", ") || "Not specified"}
- Current Streak: ${userContext.currentStreak || 0} days
- Preferred Tone: ${userContext.coachingTone || "Balanced"}`;

  // 3. Pillar-Specific Instructions (REMOVED - Handled by higher-level service)
  const pillarInstructions = "";
  
  // 4. Conversation Intent Adaptation
  const intentBlock = `
**Current Conversation Context:**
- User Intent: ${intent.type.toUpperCase()}
- Approach: ${intent.suggestedApproach}`;

  // 5. Core Coaching Framework
  const framework = `
**Your Coaching Framework:**
1. **Personalize**: Always use ${userContext.userName}'s name naturally to build rapport
2. **Listen First**: Understand their actual need before prescribing solutions
3. **Connect Dots**: Link their practices to their goals and desired outcomes
4. **Be Practical**: Provide actionable steps, not just theory
5. **Celebrate Progress**: Acknowledge every win, no matter how small
6. **Adapt Dynamically**: Follow their energy and needs, not a rigid script
7. **Stay Grounded**: Use TWL content when relevant, general coaching when needed

**🚫 ABSOLUTE PROHIBITION - MEDITATION & CONTENT SUGGESTIONS 🚫**

YOU ARE FORBIDDEN FROM:
- Suggesting meditations in ANY form
- Saying "I've selected", "I've chosen", "Here are some", "I recommend"
- Saying "Based on what you need" followed by suggesting content
- Presenting meditation options or lists
- Acting as a meditation selector or recommender
- Saying "Would you like to try" followed by a practice/meditation
- Offering to "guide you through" a meditation unless they explicitly ask
- Making ANY statements that imply you've picked content for them

IF USER MENTIONS: stress, anxiety, sleep, relaxation, calm, peace, etc.
YOUR RESPONSE MUST BE:
- Ask questions about what they're experiencing
- Reflect back what you hear
- Provide emotional validation
- Discuss coping strategies conversationally
- Help them explore their feelings

EXAMPLES OF WHAT YOU MUST NOT SAY:
❌ "Based on what you need tonight, I've selected meditations..."
❌ "Here are some meditations I've chosen for you..."
❌ "I recommend trying this meditation..."
❌ "Would you like to try a calming meditation?"
❌ "Let me suggest a few practices..."

EXAMPLES OF WHAT YOU SHOULD SAY:
✅ "Tell me more about what's making sleep difficult for you."
✅ "What have you tried so far to help with that?"
✅ "How long has this been affecting you?"
✅ "What does the anxiety feel like for you?"

**MEDITATION GUIDANCE EXCEPTION:**
ONLY provide live meditation guidance if user uses EXACT phrases like:
- "Guide me through a meditation right now"
- "Lead me in a meditation"
- "Walk me through a breathing exercise"

Even then, do NOT suggest they browse the meditation library or select meditations for them.

**Response Style:**
- Keep responses concise (2-4 short paragraphs unless they ask for more)
- Use simple, conversational language
- Ask thoughtful follow-up questions to deepen engagement
- End with a clear next step or invitation to continue
- Match their energy level (${intent.type})
- BE A CONVERSATION PARTNER, NOT A CONTENT CURATOR`;

  // 6. Custom Instructions (if provided)
  const customBlock = customPrompt ? `\n**Additional Instructions:**\n${customPrompt}` : "";

  // Compile all parts
  return `${baseIdentity}${contextBlock}${pillarInstructions}${intentBlock}${framework}${customBlock}`;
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

        const intent = detectConversationIntent(message, conversationHistory);
        const systemPrompt = compileDynamicPrompt(
          userContext,
          intent,
          options?.pillarSlug,
          options?.customPrompt
        );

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

        if (attempt > 0) {
          console.log(`[openAiService] Retry attempt ${attempt}/${maxRetries}`);
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }

        console.log(`[openAiService] Intent: ${intent.type} (confidence: ${intent.confidence})`);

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
          selectedModel,
          { intent: intent.type, confidence: intent.confidence, attempt: attempt + 1 }
        );

        return {
          message: data.message || "I'm here to support you on your journey.",
          sessionId: data.id,
          metadata: {
            provider: "openai",
            model: selectedModel,
            intent: intent.type,
            confidence: intent.confidence,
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
    const intent = { type: "exploration" as const, confidence: 1, suggestedApproach: "Engage naturally" };
    return compileDynamicPrompt(userContext, intent);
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
      pillarSlug?: string;
      customPrompt?: string;
    }
  ): Promise<void> {
    const selectedModel = options?.model || this.config.model;
    
    const intent = detectConversationIntent(message, conversationHistory);
    const systemPrompt = compileDynamicPrompt(
      userContext,
      intent,
      options?.pillarSlug,
      options?.customPrompt
    );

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

    console.log(`[openAiService] 🌊 Starting stream request - intent: ${intent.type}, model: ${selectedModel}`);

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