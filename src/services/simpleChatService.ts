/**
 * SIMPLE CHAT SERVICE - FRESH START
 * 
 * Clean, minimal OpenAI chat implementation
 * No contamination, no complexity, just works
 */

import { supabase } from "@/integrations/supabase/client";

export interface SimpleChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface SimpleChatResponse {
  message: string;
  error?: string;
}

class SimpleChatService {
  private baseUrl = "/api/openai";
  private model = "gpt-4o-mini";
  private conversationHistory: Map<string, SimpleChatMessage[]> = new Map();

  /**
   * Send a message and get a response - that's it!
   */
  async sendMessage(
    message: string,
    userId: string,
    userName?: string
  ): Promise<SimpleChatResponse> {
    try {
      // Get or create conversation history for this user
      let history = this.conversationHistory.get(userId) || [];
      
      // Build messages array
      const messages: SimpleChatMessage[] = [];
      
      // System prompt - simple and clean
      messages.push({
        role: "system",
        content: `You are ${userName || "the user"}'s personal life coach. Have supportive conversations to help them grow. Keep responses brief (2-3 paragraphs). Be warm and helpful.`
      });
      
      // Add recent conversation history (last 10 messages)
      const recentHistory = history.slice(-10);
      messages.push(...recentHistory);
      
      // Add current user message
      messages.push({
        role: "user",
        content: message
      });
      
      // Call OpenAI API
      const response = await fetch(`${this.baseUrl}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages,
          model: this.model,
          temperature: 0.7,
          max_tokens: 800,
          user: userId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("[SimpleChat] API error:", response.status, errorData);
        
        return {
          message: "I'm experiencing technical difficulties. Please try again.",
          error: errorData.error || "API error"
        };
      }

      const data = await response.json();
      const aiMessage = data.message || "I'm here to support you.";
      
      // Update conversation history
      history.push(
        { role: "user", content: message },
        { role: "assistant", content: aiMessage }
      );
      
      // Keep only last 20 messages to prevent bloat
      if (history.length > 20) {
        history = history.slice(-20);
      }
      
      this.conversationHistory.set(userId, history);
      
      // Log to database (optional, non-blocking)
      this.logMessage(userId, message, aiMessage).catch(console.error);
      
      return {
        message: aiMessage
      };
      
    } catch (error) {
      console.error("[SimpleChat] Error:", error);
      return {
        message: "Unable to connect. Please check your internet connection and try again.",
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Send message with streaming response
   */
  async sendMessageStream(
    message: string,
    userId: string,
    userName: string | undefined,
    onChunk: (chunk: string) => void
  ): Promise<SimpleChatResponse> {
    try {
      // Get or create conversation history for this user
      let history = this.conversationHistory.get(userId) || [];
      
      // Build messages array
      const messages: SimpleChatMessage[] = [];
      
      // System prompt
      messages.push({
        role: "system",
        content: `You are ${userName || "the user"}'s personal life coach. Have supportive conversations to help them grow. Keep responses brief (2-3 paragraphs). Be warm and helpful.`
      });
      
      // Add recent history
      const recentHistory = history.slice(-10);
      messages.push(...recentHistory);
      
      // Add current message
      messages.push({
        role: "user",
        content: message
      });
      
      console.log("[SimpleChat] Starting stream request...");
      
      // Call streaming API
      const response = await fetch(`${this.baseUrl}/chat-stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages,
          model: this.model,
          temperature: 0.7,
          stream: true,
          user: userId,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[SimpleChat] Stream error:", response.status, errorText);
        
        return {
          message: "I'm experiencing technical difficulties. Please try again.",
          error: `API error: ${response.status}`
        };
      }

      console.log("[SimpleChat] Stream connection established");

      // Read stream
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let fullResponse = "";

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          console.log("[SimpleChat] Stream completed");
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
              const content = parsed.content || parsed.choices?.[0]?.delta?.content;
              
              if (content) {
                fullResponse += content;
                onChunk(content);
              }
            } catch (parseError) {
              // Ignore parse errors
            }
          }
        }
      }

      // Update history
      history.push(
        { role: "user", content: message },
        { role: "assistant", content: fullResponse }
      );
      
      if (history.length > 20) {
        history = history.slice(-20);
      }
      
      this.conversationHistory.set(userId, history);
      
      // Log to database (optional, non-blocking)
      this.logMessage(userId, message, fullResponse).catch(console.error);
      
      return {
        message: fullResponse
      };
      
    } catch (error) {
      console.error("[SimpleChat] Stream error:", error);
      return {
        message: "Unable to connect. Please check your internet connection and try again.",
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Clear conversation history for a user
   */
  clearHistory(userId: string): void {
    this.conversationHistory.delete(userId);
    console.log("[SimpleChat] History cleared for user:", userId);
  }

  /**
   * Log message to database (non-blocking)
   */
  private async logMessage(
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
          provider: "openai",
          model: this.model,
          service: "simple-chat"
        }
      });
    } catch (error) {
      // Log but don't throw - this is non-critical
      console.warn("[SimpleChat] Failed to log message:", error);
    }
  }
}

export const simpleChatService = new SimpleChatService();