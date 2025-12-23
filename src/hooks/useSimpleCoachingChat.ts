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

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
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
                setStreamingMessage(prev => prev + parsed.content);
              } else if (parsed.type === "suggestions") {
                suggestions = parsed.content;
              } else if (parsed.type === "error") {
                throw new Error(parsed.content);
              }
            } catch (parseError) {
              console.warn("[useSimpleCoachingChat] Failed to parse chunk:", data);
            }
          }
        }
      }

      // Add assistant message with full response
      const assistantMessage: Message = {
        role: "assistant",
        content: fullResponse || "I'm here to support you.",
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

      console.error("[useSimpleCoachingChat] Error:", errorMessage);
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