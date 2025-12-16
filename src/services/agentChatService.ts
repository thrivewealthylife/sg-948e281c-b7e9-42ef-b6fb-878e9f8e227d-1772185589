/**
 * AGENT CHAT SERVICE - CLEAN IMPLEMENTATION
 * 
 * Direct proxy to OpenAI Agent endpoint.
 * Zero complexity - just message passing.
 */

import { supabase } from "@/integrations/supabase/client";

export interface AgentMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AgentChatResponse {
  message: string;
  error?: string;
}

// 🆕 NEW: Agent workflow event types
export interface AgentWorkflowEvent {
  type: "reasoning" | "tool" | "status" | "final" | "error";
  content: string;
  step?: number;
  tool?: string;
}

class AgentChatService {
  private baseUrl = "/api/agent";
  private conversationHistory: Map<string, AgentMessage[]> = new Map();

  /**
   * Send message with streaming and workflow visibility
   */
  async sendMessageStream(
    message: string,
    userId: string,
    onChunk: (chunk: string) => void,
    onWorkflowEvent?: (event: AgentWorkflowEvent) => void
  ): Promise<AgentChatResponse> {
    try {
      // Get conversation history
      let history = this.conversationHistory.get(userId) || [];
      
      // Build messages array
      const messages: AgentMessage[] = [
        ...history.slice(-10), // Last 10 messages for context
        { role: "user", content: message }
      ];
      
      console.log("[AgentChat] 🌊 Starting stream:", {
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

      console.log("[AgentChat] 📥 Response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[AgentChat] ❌ API error:", {
          status: response.status,
          body: errorText
        });
        
        return {
          message: "I'm having trouble connecting right now. Please try again in a moment.",
          error: `API error: ${response.status}`
        };
      }

      console.log("[AgentChat] ✅ Stream connection established");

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
          console.log("[AgentChat] ✅ Stream complete:", {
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
              console.log("[AgentChat] ✅ Received [DONE] signal");
              continue;
            }
            
            try {
              const parsed = JSON.parse(data);
              
              // 🆕 Handle different event types from agent workflow
              if (parsed.type === "reasoning" || parsed.type === "tool" || parsed.type === "status") {
                console.log(`[AgentChat] 🔍 Workflow event:`, parsed.type, parsed.content?.substring(0, 50));
                
                // Send workflow event to callback
                if (onWorkflowEvent) {
                  onWorkflowEvent({
                    type: parsed.type,
                    content: parsed.content,
                    step: parsed.step,
                    tool: parsed.tool
                  });
                }
                
                // Also append to response for context
                if (parsed.content) {
                  fullResponse += `\n[${parsed.type.toUpperCase()}] ${parsed.content}\n`;
                }
              } else if (parsed.type === "final") {
                // Final response from agent
                console.log("[AgentChat] ✅ Final response received:", parsed.content?.substring(0, 50));
                const content = parsed.content || "";
                chunkCount++;
                fullResponse = content; // Replace accumulated workflow with final answer
                onChunk(content);
              } else if (parsed.type === "error") {
                console.error("[AgentChat] ❌ Agent error:", parsed.content);
                if (onWorkflowEvent) {
                  onWorkflowEvent({
                    type: "error",
                    content: parsed.content
                  });
                }
              } else if (parsed.content) {
                // Fallback for simple content streaming
                chunkCount++;
                fullResponse += parsed.content;
                onChunk(parsed.content);
              }
            } catch (e) {
              console.warn("[AgentChat] ⚠️ Failed to parse line:", line);
            }
          }
        }
      }

      // Update history
      history.push(
        { role: "user", content: message },
        { role: "assistant", content: fullResponse }
      );
      
      // Keep only last 20 messages
      if (history.length > 20) {
        history = history.slice(-20);
      }
      
      this.conversationHistory.set(userId, history);
      
      // Log to database (non-blocking)
      this.logMessage(userId, message, fullResponse).catch(console.error);
      
      return {
        message: fullResponse
      };
      
    } catch (error) {
      console.error("[AgentChat] ❌ Stream error:", error);
      return {
        message: "Unable to connect. Please check your internet connection and try again.",
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Send message without streaming
   */
  async sendMessage(
    message: string,
    userId: string
  ): Promise<AgentChatResponse> {
    try {
      let history = this.conversationHistory.get(userId) || [];
      
      const messages: AgentMessage[] = [
        ...history.slice(-10),
        { role: "user", content: message }
      ];
      
      console.log("[AgentChat] 📤 Sending request:", {
        url: `${this.baseUrl}/chat`,
        messageCount: messages.length,
        userId: userId.substring(0, 8)
      });
      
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

      console.log("[AgentChat] 📥 Response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[AgentChat] ❌ API error:", {
          status: response.status,
          body: errorText
        });
        
        return {
          message: "I'm having trouble connecting right now. Please try again in a moment.",
          error: `API error: ${response.status}`
        };
      }

      const data = await response.json();
      const aiMessage = data.message || "I'm here to support you.";
      
      console.log("[AgentChat] ✅ Response received:", {
        length: aiMessage.length
      });
      
      // Update history
      history.push(
        { role: "user", content: message },
        { role: "assistant", content: aiMessage }
      );
      
      if (history.length > 20) {
        history = history.slice(-20);
      }
      
      this.conversationHistory.set(userId, history);
      
      // Log to database (non-blocking)
      this.logMessage(userId, message, aiMessage).catch(console.error);
      
      return {
        message: aiMessage
      };
      
    } catch (error) {
      console.error("[AgentChat] ❌ Error:", error);
      return {
        message: "Unable to connect. Please check your internet connection and try again.",
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Clear conversation history
   */
  clearHistory(userId: string): void {
    this.conversationHistory.delete(userId);
    console.log("[AgentChat] ✅ History cleared for user:", userId.substring(0, 8));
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
          service: "agent-chat-direct"
        }
      });
    } catch (error) {
      console.warn("[AgentChat] ⚠️ Failed to log message:", error);
    }
  }
}

export const agentChatService = new AgentChatService();