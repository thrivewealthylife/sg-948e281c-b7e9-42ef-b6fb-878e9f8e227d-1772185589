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
 * Load pillar-specific agent instructions from localStorage
 */
function loadPillarInstructions(pillarSlug: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const key = `twl-agent-${pillarSlug}-sections`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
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

  // 3. Pillar-Specific Instructions (if available)
  let pillarInstructions = "";
  if (pillarSlug) {
    const sections = loadPillarInstructions(pillarSlug);
    if (Object.keys(sections).length > 0) {
      pillarInstructions = `\n**Pillar-Specific Guidance (${pillarSlug}):**\n`;
      if (sections.identity_role) pillarInstructions += `Identity: ${sections.identity_role}\n`;
      if (sections.core_mission) pillarInstructions += `Mission: ${sections.core_mission}\n`;
      if (sections.coaching_style) pillarInstructions += `Style: ${sections.coaching_style}\n`;
    }
  }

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

**Response Style:**
- Keep responses concise (2-4 short paragraphs unless they ask for more)
- Use simple, conversational language
- Ask thoughtful follow-up questions to deepen engagement
- End with a clear next step or invitation to continue
- Match their energy level (${intent.type})`;

  // 6. Custom Instructions (if provided)
  const customBlock = customPrompt ? `\n**Additional Instructions:**\n${customPrompt}` : "";

  // Compile all parts
  return `${baseIdentity}${contextBlock}${pillarInstructions}${intentBlock}${framework}${customBlock}`;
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
      pillarSlug?: string;
      customPrompt?: string;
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

      // Detect conversation intent for adaptive coaching
      const intent = detectConversationIntent(message, conversationHistory);
      
      // Compile dynamic system prompt
      const systemPrompt = compileDynamicPrompt(
        userContext,
        intent,
        options?.pillarSlug,
        options?.customPrompt
      );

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

      console.log(`[openAiService] Intent detected: ${intent.type} (${intent.confidence})`);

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
      await this.logInteraction(
        userContext.userId, 
        message, 
        data.message, 
        "openai", 
        selectedModel,
        { intent: intent.type, confidence: intent.confidence }
      );

      return {
        message: data.message || "I'm here to support you on your journey.",
        sessionId: data.id,
        metadata: {
          provider: "openai",
          model: selectedModel,
          intent: intent.type,
          confidence: intent.confidence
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
    // Legacy method - kept for backward compatibility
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
      pillarSlug?: string;
      customPrompt?: string;
    }
  ): Promise<void> {
    const selectedModel = options?.model || this.config.model;
    
    // Detect intent and compile dynamic prompt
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

    console.log(`[openAiService] Stream intent: ${intent.type}`);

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
