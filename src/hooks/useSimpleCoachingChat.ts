import { useState, useCallback, useRef } from "react";

export interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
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

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      role: "user",
      content: content.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);
    setStreamingMessage("");

    abortControllerRef.current = new AbortController();

    try {
      console.log("[Chat Hook] Sending to /api/coaching/simple-chat");
      
      const response = await fetch("/api/coaching/simple-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content.trim(),
          userId,
          userName,
          conversationHistory: messages
        }),
        signal: abortControllerRef.current.signal,
      });

      console.log("[Chat Hook] Response:", response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error: ${response.status} - ${errorText}`);
      }

      if (!response.body) {
        throw new Error("Response body is missing");
      }

      // Read SSE stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullResponse = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim() || line.startsWith(":")) continue;
          
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.type === "chunk") {
                fullResponse += parsed.content;
                setStreamingMessage(prev => prev + parsed.content);
              } else if (parsed.type === "error") {
                throw new Error(parsed.content);
              } else if (parsed.type === "status") {
                console.log("[Chat Hook] Status:", parsed.content);
              }
            } catch (e) {
              if (e instanceof Error && e.message.includes("content")) {
                throw e;
              }
              console.warn("[Chat Hook] Parse warning:", data.substring(0, 50));
            }
          }
        }
      }

      if (!fullResponse.trim()) {
        fullResponse = "I'm here to support you. How can I help?";
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: fullResponse,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
      setStreamingMessage("");

    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        console.log("[Chat Hook] Request cancelled");
        return;
      }

      const errorMessage = err instanceof Error ? err.message : "Connection failed";
      console.error("[Chat Hook] Error:", errorMessage);
      
      setError(errorMessage);
      if (onError) onError(errorMessage);

      const errorMsg: Message = {
        role: "assistant",
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
      
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [userId, userName, messages, isLoading, onError]);

  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
      setStreamingMessage("");
    }
  }, []);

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