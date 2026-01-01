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

        const response = await fetch("/api/coaching/simple-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: message.trim(),
            threadId: threadId,
            userId,
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        if (!response.body) {
          throw new Error("No response body");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);

              if (data === "[DONE]") {
                console.log("[Chat Hook] ✅ Stream complete");
                const assistantMessage: Message = {
                  role: "assistant",
                  content: accumulated,
                };
                setMessages((prev) => [...prev, assistantMessage]);
                setStreamingMessage("");
                setIsLoading(false);
                return;
              }

              try {
                const parsed = JSON.parse(data);

                if (parsed.type === "chunk") {
                  accumulated += parsed.content;
                  setStreamingMessage(accumulated);
                } else if (parsed.type === "thread") {
                  setThreadId(parsed.content);
                  console.log("[Chat Hook] Thread ID received:", parsed.content);
                } else if (parsed.type === "error") {
                  throw new Error(parsed.content);
                }
              } catch (parseError) {
                console.warn("[Chat Hook] Parse warning:", data);
              }
            }
          }
        }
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