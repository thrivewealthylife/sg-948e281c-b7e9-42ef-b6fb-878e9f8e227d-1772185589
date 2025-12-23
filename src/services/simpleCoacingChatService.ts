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
      // Sort by date to ensure correct order
      return messages.sort((a, b) => 
        (a.timestamp && b.timestamp) ? new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime() : 0
      );
      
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