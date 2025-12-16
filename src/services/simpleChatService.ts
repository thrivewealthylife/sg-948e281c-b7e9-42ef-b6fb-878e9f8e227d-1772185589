/**
 * SIMPLE CHAT SERVICE - AGENT PROXY VERSION
 * 
 * Thin client that proxies to OpenAI Agent.
 * All rules, behavior, and tone are defined in the Agent - not here.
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
  // Use Agent endpoint
  private baseUrl = "/api/agent";
  private conversationHistory: Map<string, SimpleChatMessage[]> = new Map();

  /**
   * Send a message - streaming version via Agent
   */
  async sendMessageStream(
    message: string,
    userId: string,
    userName: string | undefined,
    onChunk: (chunk: string) => void
  ): Promise<SimpleChatResponse> {
    try {
      // Get or create conversation history
      let history = this.conversationHistory.get(userId) || [];
      
      // Build messages array - NO SYSTEM PROMPT (Agent handles behavior)
      const messages: SimpleChatMessage[] = [];
      
      // Add recent history (last 10 messages)
      const recentHistory = history.slice(-10);
      messages.push(...recentHistory);
      
      // Add current message
      messages.push({
        role: "user",
        content: message
      });
      
      console.log("[SimpleChat] 🌊 Starting Agent stream:", {
        url: `${this.baseUrl}/chat`,
        messageCount: messages.length,
        userId: userId.substring(0, 8)
      });
      
      // Call Agent endpoint
      const response = await fetch(`${this.baseUrl}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages,
          userId,
          temperature: 0.7,
          stream: true,
        }),
      });

      console.log("[SimpleChat] 📥 Stream status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[SimpleChat] ❌ API error:", {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        });
        
        return {
          message: "I'm having trouble connecting right now. Please try again in a moment.",
          error: `API error: ${response.status}`
        };
      }

      console.log("[SimpleChat] ✅ Stream connection established");

      // Read SSE stream
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let fullResponse = "";
      let chunkCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          console.log("[SimpleChat] ✅ Stream complete:", {
            chunks: chunkCount,
            length: fullResponse.length
          });
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            
            if (data === "[DONE]") {
              console.log("[SimpleChat] ✅ Received [DONE] signal");
              continue;
            }
            
            try {
              const parsed = JSON.parse(data);
              const content = parsed.content;
              
              if (content) {
                chunkCount++;
                fullResponse += content;
                onChunk(content);
              }
            } catch (e) {
              console.warn("[SimpleChat] ⚠️ Failed to parse line:", line, e);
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
      console.error("[SimpleChat] ❌ Stream error:", error);
      return {
        message: "Unable to connect. Please check your internet connection and try again.",
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Send a message - non-streaming version
   */
  async sendMessage(
    message: string,
    userId: string,
    userName?: string
  ): Promise<SimpleChatResponse> {
    try {
      // Get or create conversation history for this user
      let history = this.conversationHistory.get(userId) || [];
      
      // Build messages array - NO SYSTEM PROMPT (Agent handles behavior)
      const messages: SimpleChatMessage[] = [];
      
      // Add recent conversation history (last 10 messages)
      const recentHistory = history.slice(-10);
      messages.push(...recentHistory);
      
      // Add current user message
      messages.push({
        role: "user",
        content: message
      });
      
      console.log("[SimpleChat] 📤 Sending request:", {
        url: `${this.baseUrl}/chat`,
        messageCount: messages.length,
        userId: userId.substring(0, 8)
      });
      
      // Call Agent API
      const response = await fetch(`${this.baseUrl}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages,
          userId,
          temperature: 0.7,
          stream: false,
        }),
      });

      console.log("[SimpleChat] 📥 Response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[SimpleChat] ❌ API error:", {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        });
        
        return {
          message: "I'm having trouble connecting right now. Please try again in a moment.",
          error: `API error: ${response.status}`
        };
      }

      const data = await response.json();
      const aiMessage = data.message || "I'm here to support you.";
      
      console.log("[SimpleChat] ✅ Response received:", {
        length: aiMessage.length
      });
      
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
      console.error("[SimpleChat] ❌ Error:", error);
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
    console.log("[SimpleChat] ✅ History cleared for user:", userId.substring(0, 8));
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
          model: "agent",
          service: "openai-agent-direct"
        }
      });
    } catch (error) {
      // Log but don't throw - this is non-critical
      console.warn("[SimpleChat] ⚠️ Failed to log message:", error);
    }
  }
}

export const simpleChatService = new SimpleChatService();