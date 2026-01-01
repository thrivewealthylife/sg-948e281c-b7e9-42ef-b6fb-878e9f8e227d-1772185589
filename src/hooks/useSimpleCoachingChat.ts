import { useState, useCallback, useRef } from "react";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

interface UseSimpleCoachingChatProps {
  userId: string;
  userName: string;
  onError?: (error: string) => void;
}

export function useSimpleCoachingChat({
  userId,
  userName,
  onError,
}: UseSimpleCoachingChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  
  const eventSourceRef = useRef<EventSource | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const clearHistory = useCallback(() => {
    setMessages([]);
    setStreamingMessage("");
    setError(null);
    setThreadId(null);
    console.log("[Chat Hook] ✅ Conversation cleared, thread reset");
  }, []);

  const cancelRequest = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setStreamingMessage("");
    console.log("[Chat Hook] ✅ Request cancelled");
  }, []);

  const sendMessage = useCallback(
    async (message: string) => {
      if (!message.trim() || isLoading) return;

      const userMessage: Message = {
        role: "user",
        content: message.trim(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);
      setStreamingMessage("");
      setError(null);

      try {
        abortControllerRef.current = new AbortController();

        console.log("[Chat Hook] Sending message to Assistant API...");
        console.log("[Chat Hook] Thread ID:", threadId || "new");

        const response = await fetch("/api/agent/workflow", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: message.trim() }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        
        const assistantMessage: Message = {
          role: "assistant",
          content: data.output_text || "I apologize, but I couldn't generate a response.",
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err: any) {
        if (err.name === "AbortError") {
          console.log("[Chat Hook] Request aborted");
          return;
        }

        const errorMessage =
          err.message || "Failed to connect to AI coach. Please try again.";
        console.error("[Chat Hook] Error:", errorMessage);
        setError(errorMessage);
        if (onError) onError(errorMessage);
        setIsLoading(false);
        setStreamingMessage("");
      }
    },
    [isLoading, threadId, userId, onError]
  );

  return {
    messages,
    isLoading,
    streamingMessage,
    error,
    sendMessage,
    cancelRequest,
    clearHistory,
  };
}