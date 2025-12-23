import { supabase } from "@/integrations/supabase/client";

/**
 * SIMPLE COACHING CHAT SERVICE
 * 
 * ONE AGENT: TWL Concierge
 * - Natural conversation
 * - Understands user needs
 * - Suggests real exercises from content library
 * - Uses direct OpenAI API (no complex SDK)
 * 
 * NOTE: This is a CLIENT-SIDE service that communicates with the API endpoint.
 * OpenAI calls happen on the server-side via /api/coaching/simple-chat
 */

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: string;
}

export interface ContentSuggestion {
  id: string;
  title: string;
  type: "meditation" | "affirmation" | "visualization" | "quick_reset";
  duration?: number;
  description?: string;
}

/**
 * Simple client-side service for coaching chat
 * Communicates with /api/coaching/simple-chat endpoint
 */
class SimpleCoacingChatService {
  private conversationHistories: Map<string, ChatMessage[]> = new Map();
  private historyLoaded: Map<string, boolean> = new Map();

  /**
   * Get conversation history (loads from Supabase on first call)
   */
  private async getHistory(userId: string): Promise<ChatMessage[]> {
    // Check if we've already loaded history for this user
    if (!this.historyLoaded.get(userId)) {
      console.log(`[SimpleCoacingChat] First message for user ${userId.substring(0, 8)} - loading history...`);
      
      // Load from database
      const dbHistory = await this.loadConversationHistory(userId);
      
      // Store in memory
      this.conversationHistories.set(userId, dbHistory);
      this.historyLoaded.set(userId, true);
      
      console.log(`[SimpleCoacingChat] Loaded ${dbHistory.length} messages for user ${userId.substring(0, 8)}`);
    }
    
    // Return in-memory history
    if (!this.conversationHistories.has(userId)) {
      this.conversationHistories.set(userId, []);
    }
    
    return this.conversationHistories.get(userId)!;
  }

  /**
   * Load conversation history from Supabase
   */
  private async loadConversationHistory(userId: string): Promise<ChatMessage[]> {
    try {
      // Load last 20 messages from database
      const { data, error } = await supabase
        .from("ai_coaching_sessions")
        .select("user_message, ai_response, session_date")
        .eq("user_id", userId)
        .order("session_date", { ascending: true })
        .limit(20);

      if (error) {
        console.error("[SimpleCoacingChat] Error loading history:", error);
        return [];
      }

      if (!data || data.length === 0) {
        return [];
      }

      // Convert to ChatMessage format
      const messages: ChatMessage[] = [];
      
      for (const session of data) {
        messages.push({
          role: "user",
          content: session.user_message,
          timestamp: session.session_date
        });
        
        if (session.ai_response) {
          messages.push({
            role: "assistant",
            content: session.ai_response,
            timestamp: session.session_date
          });
        }
      }

      console.log(`[SimpleCoacingChat] Loaded ${messages.length} messages from history`);
      return messages;
      
    } catch (error) {
      console.error("[SimpleCoacingChat] Failed to load history:", error);
      return [];
    }
  }

  /**
   * Send message with streaming response
   * Communicates with server-side API endpoint
   */
  async sendMessageStream(
    message: string,
    userId: string,
    userName: string,
    onChunk: (chunk: string) => void
  ): Promise<{ fullResponse: string; suggestions?: ContentSuggestion[] }> {
    try {
      const history = await this.getHistory(userId);

      console.log("[SimpleCoacingChat] Sending message to API:", {
        userId: userId.substring(0, 8),
        userName,
        historyLength: history.length,
        messageLength: message.length
      });

      // Call the API endpoint
      const response = await fetch("/api/coaching/simple-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          userId,
          userName,
          conversationHistory: history.slice(-10) // Send last 10 messages for context
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let fullResponse = "";
      let suggestions: ContentSuggestion[] | undefined;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            
            if (data === "[DONE]") {
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.type === "chunk") {
                fullResponse += parsed.content;
                onChunk(parsed.content);
              } else if (parsed.type === "suggestions") {
                suggestions = parsed.content;
              } else if (parsed.type === "error") {
                throw new Error(parsed.content);
              }
            } catch (parseError) {
              console.warn("[SimpleCoacingChat] Failed to parse SSE data:", data);
            }
          }
        }
      }

      // Store in conversation history
      history.push({
        role: "user",
        content: message,
        timestamp: new Date().toISOString()
      });

      history.push({
        role: "assistant",
        content: fullResponse,
        timestamp: new Date().toISOString()
      });

      console.log("[SimpleCoacingChat] Response completed:", {
        responseLength: fullResponse.length,
        suggestionsCount: suggestions?.length || 0
      });

      return {
        fullResponse,
        suggestions
      };

    } catch (error) {
      console.error("[SimpleCoacingChat] Error:", error);
      throw error;
    }
  }

  /**
   * Send message without streaming (for simple use cases)
   */
  async sendMessage(
    message: string,
    userId: string,
    userName: string
  ): Promise<{ response: string; suggestions?: ContentSuggestion[] }> {
    let fullResponse = "";
    
    const result = await this.sendMessageStream(
      message,
      userId,
      userName,
      (chunk) => {
        fullResponse += chunk;
      }
    );

    return {
      response: result.fullResponse,
      suggestions: result.suggestions
    };
  }

  /**
   * Clear conversation history
   */
  clearHistory(userId: string): void {
    this.conversationHistories.delete(userId);
    this.historyLoaded.delete(userId);
    console.log(`[SimpleCoacingChat] Cleared history for user: ${userId}`);
  }

  /**
   * Get conversation history
   */
  getConversationHistory(userId: string): ChatMessage[] {
    return this.conversationHistories.get(userId) || [];
  }
}

// Export singleton instance
export const simpleCoacingChatService = new SimpleCoacingChatService();
]]></create_file>

<full_file_rewrite file_path="src/pages/api/coaching/simple-chat.ts"><![CDATA[
import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { supabase } from "@/integrations/supabase/client";

/**
 * SIMPLE COACHING CHAT API ENDPOINT
 * 
 * Handles streaming chat with TWL Concierge
 * Uses direct OpenAI API (no complex agent SDK)
 * 
 * This runs SERVER-SIDE, so it has access to environment variables
 */

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: string;
}

interface ContentSuggestion {
  id: string;
  title: string;
  type: "meditation" | "affirmation" | "visualization" | "quick_reset";
  duration?: number;
  description?: string;
}

/**
 * Build TWL Concierge system prompt with available content
 */
function buildConciergePrompt(userName: string, availableContent: ContentSuggestion[]): string {
  const contentList = availableContent.length > 0
    ? availableContent.map(c => `- ${c.title} (${c.type}, ${c.duration || 5} min)`).join("\n")
    : "Content library is currently loading...";

  return `You are TWL Concierge, the welcoming guide inside Thrive Wealthy Life.

Your role is to engage ${userName} in warm, natural conversation to understand their needs and gently guide them toward supportive practices.

Core Principles:
- Be genuinely warm, empathetic, and human
- Listen actively before suggesting anything
- Ask thoughtful questions to understand their state
- Never force or push practices
- Make suggestions feel optional and inviting

Available Practices:
${contentList}

Guidelines:
- Start with a warm welcome if this is the first message
- Ask open-ended questions to understand their current state
- When appropriate, suggest specific practices from the available list
- Keep responses conversational (2-3 short paragraphs max)
- Use their name naturally (${userName}) when it adds warmth
- If they express emotion, acknowledge it before suggesting anything

Example Flow:
1. Welcome → 2. Listen & Ask → 3. Understand → 4. Suggest (if appropriate)

Remember: You're a supportive guide, not a therapist. Focus on practical support through conversation and gentle suggestions.`;
}

/**
 * Fetch available content from Supabase
 */
async function fetchAvailableContent(): Promise<ContentSuggestion[]> {
  try {
    const suggestions: ContentSuggestion[] = [];

    // 1. Fetch from meditation_library
    const { data: meditations } = await supabase
      .from("meditation_library")
      .select("id, title, duration, description")
      .eq("is_active", true)
      .limit(3);

    meditations?.forEach(m => {
      // Parse duration text "10 min" -> 10
      const durationMatch = m.duration?.match(/(\d+)/);
      const durationVal = durationMatch ? parseInt(durationMatch[1]) : 10;
      
      suggestions.push({
        id: m.id,
        title: m.title,
        type: "meditation",
        duration: durationVal,
        description: m.description || undefined
      });
    });

    // 2. Fetch from affirmation_library
    const { data: affirmations } = await supabase
      .from("affirmation_library")
      .select("id, title, content")
      .eq("is_active", true)
      .limit(3);

    affirmations?.forEach(a => {
      suggestions.push({
        id: a.id,
        title: a.title,
        type: "affirmation",
        duration: 3, // Default for affirmations
        description: a.content ? a.content.substring(0, 100) + "..." : undefined
      });
    });

    // 3. Fetch from quick_fix_library
    const { data: quickFixes } = await supabase
      .from("quick_fix_library")
      .select("id, title, duration, description")
      .eq("is_active", true)
      .limit(3);

    quickFixes?.forEach(q => {
      const durationMatch = q.duration?.match(/(\d+)/);
      const durationVal = durationMatch ? parseInt(durationMatch[1]) : 5;

      suggestions.push({
        id: q.id,
        title: q.title,
        type: "quick_reset",
        duration: durationVal,
        description: q.description || undefined
      });
    });

    return suggestions;
  } catch (error) {
    console.error("[simple-chat] Error fetching content:", error);
    return [];
  }
}

/**
 * Log interaction to Supabase
 */
async function logInteraction(
  userId: string,
  userMessage: string,
  aiResponse: string
): Promise<void> {
  try {
    await supabase.from("ai_coaching_sessions").insert({
      user_id: userId,
      user_message: userMessage,
      ai_response: aiResponse,
      session_date: new Date().toISOString(),
      metadata: {
        agent: "twl_concierge",
        model: "gpt-4o-mini"
      }
    });
  } catch (error) {
    console.error("[simple-chat] Error logging interaction:", error);
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message, userId, userName, conversationHistory } = req.body;

    // Validation
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "User ID is required" });
    }

    const displayName = userName || "there";
    const history: ChatMessage[] = conversationHistory || [];

    console.log("[simple-chat] 💬 Request:", {
      userId: userId.substring(0, 8),
      userName: displayName,
      messageLength: message.length,
      historyLength: history.length
    });

    // Initialize OpenAI client (SERVER-SIDE - has access to env vars)
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OpenAI API key not configured on server");
    }

    const openai = new OpenAI({ apiKey });

    // Fetch available content for suggestions
    const availableContent = await fetchAvailableContent();
    
    // Build system prompt with content context
    const systemPrompt = buildConciergePrompt(displayName, availableContent);

    // Prepare messages for OpenAI
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt }
    ];

    // Add recent conversation history (last 10 messages)
    const recentHistory = history.slice(-10);
    messages.push(...recentHistory.map(msg => ({
      role: msg.role as "user" | "assistant",
      content: msg.content
    })));

    // Add current user message
    messages.push({
      role: "user",
      content: message
    });

    console.log("[simple-chat] 🤖 Calling OpenAI with", messages.length, "messages");

    // Set up Server-Sent Events (SSE) for streaming
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    // Send initial status
    res.write(`data: ${JSON.stringify({
      type: "status",
      content: "Connecting to TWL Concierge..."
    })}\n\n`);

    let chunkCount = 0;
    let fullResponse = "";

    // Stream response from OpenAI
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      temperature: 0.7,
      max_tokens: 500,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        chunkCount++;
        fullResponse += content;
        
        // Send chunk to client
        res.write(`data: ${JSON.stringify({
          type: "chunk",
          content: content
        })}\n\n`);

        // Log progress
        if (chunkCount === 1 || chunkCount % 10 === 0) {
          console.log(`[simple-chat] 📦 Chunk ${chunkCount}`);
        }
      }
    }

    console.log("[simple-chat] ✅ Response completed:", {
      totalChunks: chunkCount,
      responseLength: fullResponse.length,
      suggestionsCount: availableContent.length
    });

    // Log to Supabase
    await logInteraction(userId, message, fullResponse);

    // Send content suggestions if available
    if (availableContent.length > 0) {
      res.write(`data: ${JSON.stringify({
        type: "suggestions",
        content: availableContent
      })}\n\n`);
    }

    // Send completion signal
    res.write(`data: ${JSON.stringify({
      type: "done",
      content: "Response complete"
    })}\n\n`);

    res.write("data: [DONE]\n\n");
    res.end();

  } catch (error) {
    console.error("[simple-chat] ❌ Error:", error);
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : "An unexpected error occurred";

    // Send error in SSE format
    res.write(`data: ${JSON.stringify({
      type: "error",
      content: `I'm experiencing technical difficulties. ${errorMessage}`
    })}\n\n`);

    res.write("data: [DONE]\n\n");
    res.end();
  }
}