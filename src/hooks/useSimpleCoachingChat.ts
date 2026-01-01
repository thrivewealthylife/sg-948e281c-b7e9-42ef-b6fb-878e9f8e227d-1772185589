import { useState, useCallback, useRef } from "react";
import type { ContentSuggestion } from "@/services/simpleCoachingChatService";

/**
 * REACT HOOK FOR SIMPLE COACHING CHAT
 * 
 * Easy integration with any chat UI component
 * Handles streaming, history, and error states
 */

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

    console.log("[useSimpleCoachingChat] Sending message:", {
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
      console.log("[useSimpleCoachingChat] Making API request...");
      
      const response = await fetch("/api/coaching/simple-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: content.trim(),
          userId,
          userName
        }),
        signal: abortControllerRef.current.signal,
      });

      console.log("[useSimpleCoachingChat] API response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[useSimpleCoachingChat] API error:", response.status, errorText);
        throw new Error(`Request failed: ${response.status} - ${errorText}`);
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      console.log("[useSimpleCoachingChat] Starting to read stream...");

      const decoder = new TextDecoder();
      let buffer = "";
      let fullResponse = "";
      let suggestions: ContentSuggestion[] | undefined;
      let chunkCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          console.log("[useSimpleCoachingChat] Stream complete. Total chunks:", chunkCount);
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            
            if (data === "[DONE]") {
              console.log("[useSimpleCoachingChat] Received [DONE] signal");
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.type === "chunk") {
                chunkCount++;
                fullResponse += parsed.content;
                setStreamingMessage(prev => prev + parsed.content);
              } else if (parsed.type === "suggestions") {
                console.log("[useSimpleCoachingChat] Received suggestions:", parsed.content.length);
                suggestions = parsed.content;
              } else if (parsed.type === "error") {
                console.error("[useSimpleCoachingChat] Server error:", parsed.content);
                throw new Error(parsed.content);
              } else if (parsed.type === "status") {
                console.log("[useSimpleCoachingChat] Status:", parsed.content);
              }
            } catch (parseError) {
              console.warn("[useSimpleCoachingChat] Failed to parse SSE chunk:", data);
            }
          } else if (line.startsWith(":")) {
            // Keep-alive comment, ignore
            continue;
          }
        }
      }

      if (!fullResponse.trim()) {
        console.warn("[useSimpleCoachingChat] No response content received");
        fullResponse = "I'm here to support you. How can I help?";
      }

      console.log("[useSimpleCoachingChat] Complete response length:", fullResponse.length);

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
        console.log("[useSimpleCoachingChat] Request cancelled");
        return;
      }

      const errorMessage = err instanceof Error 
        ? err.message 
        : "Failed to send message";

      console.error("[useSimpleCoachingChat] Error:", errorMessage, err);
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
  }, [userId, userName, isLoading, onError]);

  /**
   * Cancel current request
   */
  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
      setStreamingMessage("");
    }
  }, []);

  /**
   * Clear conversation history
   */
  const clearHistory = useCallback(() => {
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