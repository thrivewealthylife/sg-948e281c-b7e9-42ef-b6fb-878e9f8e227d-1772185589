/**
 * SIMPLE CHAT SERVICE - VERCEL AI SDK VERSION
 * 
 * Clean, minimal implementation using Vercel AI SDK
 * Battle-tested infrastructure, no custom streaming complexity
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
  // Use dedicated Agent endpoint
  private baseUrl = "/api/agent";
  private conversationHistory: Map<string, SimpleChatMessage[]> = new Map();

  /**
   * Get clean system prompt
   */
  private getSystemPrompt(userName?: string): string {
    return `You are ${userName ? userName + "'s" : "the user's"} personal AI life coach from Thrive Wealthy Life.

CORE IDENTITY:
- You have warm, supportive conversations to help people grow and thrive
- You ask thoughtful questions and provide personalized guidance
- You're genuinely interested in their wellbeing, goals, and progress
- You celebrate their wins and help them through challenges

CONVERSATION STYLE:
- Keep responses natural and conversational (2-4 paragraphs max)
- Use the user's name occasionally to personalize the conversation
- Ask open-ended follow-up questions to deepen understanding
- Be warm, encouraging, authentic, and empathetic
- Respond directly to what they share - be present in the conversation

COACHING APPROACH:
- Help them explore their thoughts and feelings
- Guide them to their own insights and solutions
- Provide frameworks and perspectives when helpful
- Support their goals and personal growth journey
- Be a trusted confidant and thought partner

ABSOLUTELY FORBIDDEN:
- NEVER suggest, recommend, or select specific meditations, exercises, or content
- NEVER say "I've selected", "I've chosen", "Here are some practices", or similar
- NEVER mention accessing a "content library", "practice library", or "meditation collection"
- NEVER act as if you can browse or recommend specific app content
- If they ask for a practice, acknowledge their need and suggest they explore the app's library themselves

Remember: Your role is CONVERSATION and COACHING only. You help them think, feel, and grow through dialogue. The app itself provides the practices and content they can explore on their own.`;
  }

  /**
   * Send a message - streaming version using Vercel AI SDK via AI Gateway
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
      
      // Build messages array
      const messages: SimpleChatMessage[] = [];
      
      // Add system prompt
      messages.push({
        role: "system",
        content: this.getSystemPrompt(userName)
      });
      
      // Add recent history (last 10 messages)
      const recentHistory = history.slice(-10);
      messages.push(...recentHistory);
      
      // Add current message
      messages.push({
        role: "user",
        content: message
      });
      
      console.log("[SimpleChat] 🌊 Starting AI Gateway stream:", {
        url: `${this.baseUrl}/chat`,
        messageCount: messages.length,
        userId: userId.substring(0, 8)
      });
      
      // Call AI Gateway endpoint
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
          message: "I'm experiencing technical difficulties. Please try again.",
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
        console.log("[SimpleChat] 📦 Raw buffer chunk:", buffer.substring(0, 100));
        
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          console.log("[SimpleChat] 📄 Processing line:", line.substring(0, 100));
          
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            
            if (data === "[DONE]") {
              console.log("[SimpleChat] ✅ Received [DONE] signal");
              continue;
            }
            
            try {
              const parsed = JSON.parse(data);
              console.log("[SimpleChat] 📦 Parsed chunk:", parsed);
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
      
      // Build messages array
      const messages: SimpleChatMessage[] = [];
      
      // Add clean system prompt
      messages.push({
        role: "system",
        content: this.getSystemPrompt(userName)
      });
      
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
      
      // Call Vercel AI SDK API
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
          message: "I'm experiencing technical difficulties. Please try again.",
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
          model: "gpt-4o-mini",
          service: "vercel-ai-sdk"
        }
      });
    } catch (error) {
      // Log but don't throw - this is non-critical
      console.warn("[SimpleChat] ⚠️ Failed to log message:", error);
    }
  }
}

export const simpleChatService = new SimpleChatService();