import { useState, useCallback, useRef } from "react";

/**
 * REACT HOOK FOR SIMPLE COACHING CHAT
 * 
 * Easy integration with any chat UI component
 * Handles streaming, history, and error states
 */

export interface ContentSuggestion {
  id: string;
  title: string;
  type: "meditation" | "affirmation" | "visualization" | "quick_reset";
  duration?: number;
  description?: string;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  suggestions?: ContentSuggestion[];
}

export interface UseSimpleCoachingChatOptions {
  userId: string;
  userName?: string;
  onError?: (error: string) => void;
}

export function useSimpleCoachingChat(options: UseSimpleCoachingChatOptions) {
  const { userId, userName = "there", onError } = options;

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  /**
   * Send a message to TWL Concierge
   */
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) {
      return;
    }

    console.log("[useSimpleCoachingChat] 📤 Sending message:", {
      userId: userId.substring(0, 8),
      userName,
      contentLength: content.length
    });

    // Add user message immediately
    const userMessage: Message = {
      role: "user",
      content: content.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);
    setStreamingMessage("");

    // Create abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      console.log("[useSimpleCoachingChat] 🌐 Making API request to /api/coaching/simple-chat...");
      
      const response = await fetch("/api/coaching/simple-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: content.trim(),
          userId,
          userName,
          conversationHistory: messages
        }),
        signal: abortControllerRef.current.signal,
      });

      console.log("[useSimpleCoachingChat] 📡 API response received:", {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[useSimpleCoachingChat] ❌ API error:", response.status, errorText);
        throw new Error(`Request failed: ${response.status} - ${errorText}`);
      }

      const contentType = response.headers.get("content-type") || "";
      console.log("[useSimpleCoachingChat] 📋 Content-Type:", contentType);

      if (!contentType.includes("text/event-stream")) {
        console.error("[useSimpleCoachingChat] ❌ Invalid content type:", contentType);
        throw new Error("Invalid response format - expected event stream");
      }

      // Handle streaming SSE response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      console.log("[useSimpleCoachingChat] 📖 Starting to read SSE stream...");

      const decoder = new TextDecoder();
      let buffer = "";
      let fullResponse = "";
      let suggestions: ContentSuggestion[] | undefined;
      let chunkCount = 0;
      let statusCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          console.log("[useSimpleCoachingChat] ✅ Stream complete:", {
            totalChunks: chunkCount,
            responseLength: fullResponse.length,
            hasSuggestions: !!suggestions
          });
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          
          // SSE comments (keep-alive)
          if (line.startsWith(":")) {
            continue;
          }
          
          // SSE data events
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            
            if (data === "[DONE]") {
              console.log("[useSimpleCoachingChat] 🏁 Received [DONE] signal");
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.type === "chunk") {
                chunkCount++;
                fullResponse += parsed.content;
                setStreamingMessage(prev => prev + parsed.content);
                
                if (chunkCount % 10 === 0) {
                  console.log(`[useSimpleCoachingChat] 📝 Streaming... ${chunkCount} chunks, ${fullResponse.length} chars`);
                }
              } else if (parsed.type === "suggestions") {
                console.log("[useSimpleCoachingChat] 💡 Received suggestions:", parsed.content?.length || 0);
                suggestions = parsed.content;
              } else if (parsed.type === "error") {
                console.error("[useSimpleCoachingChat] ❌ Server error:", parsed.content);
                throw new Error(parsed.content || "Server error");
              } else if (parsed.type === "status") {
                statusCount++;
                console.log(`[useSimpleCoachingChat] 📊 Status [${statusCount}]:`, parsed.content);
              }
            } catch (parseError) {
              console.warn("[useSimpleCoachingChat] ⚠️ Failed to parse SSE chunk:", data.substring(0, 100));
            }
          }
        }
      }

      if (!fullResponse.trim()) {
        console.warn("[useSimpleCoachingChat] ⚠️ No response content received, using fallback");
        fullResponse = "I'm here to support you. How can I help?";
      }

      console.log("[useSimpleCoachingChat] ✅ Complete response received:", {
        length: fullResponse.length,
        preview: fullResponse.substring(0, 100) + "..."
      });

      // Add assistant message with full response
      const assistantMessage: Message = {
        role: "assistant",
        content: fullResponse,
        timestamp: new Date(),
        suggestions
      };

      setMessages(prev => [...prev, assistantMessage]);
      setStreamingMessage("");

    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        console.log("[useSimpleCoachingChat] 🛑 Request cancelled by user");
        return;
      }

      const errorMessage = err instanceof Error 
        ? err.message 
        : "Failed to send message";

      console.error("[useSimpleCoachingChat] ❌ Error:", {
        message: errorMessage,
        name: err instanceof Error ? err.name : "Unknown",
        stack: err instanceof Error ? err.stack : undefined
      });
      
      setError(errorMessage);
      
      if (onError) {
        onError(errorMessage);
      }

      // Add error message to chat
      const errorMsg: Message = {
        role: "assistant",
        content: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [userId, userName, messages, isLoading, onError]);

  /**
   * Cancel current request
   */
  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      console.log("[useSimpleCoachingChat] 🛑 Cancelling current request");
      abortControllerRef.current.abort();
      setIsLoading(false);
      setStreamingMessage("");
    }
  }, []);

  /**
   * Clear conversation history
   */
  const clearHistory = useCallback(() => {
    console.log("[useSimpleCoachingChat] 🗑️ Clearing conversation history");
    setMessages([]);
    setStreamingMessage("");
    setError(null);
  }, []);

  return {
    messages,
    isLoading,
    streamingMessage,
    error,
    sendMessage,
    cancelRequest,
    clearHistory
  };
}