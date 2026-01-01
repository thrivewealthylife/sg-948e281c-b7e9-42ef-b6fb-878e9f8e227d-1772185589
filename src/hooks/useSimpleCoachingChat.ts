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
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const clearHistory = useCallback(() => {
    setMessages([]);
    setStreamingMessage("");
    setError(null);
    console.log("[Chat Hook] ✅ Conversation cleared");
  }, []);

  const cancelRequest = useCallback(() => {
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

        console.log("[Chat Hook] 🚀 Sending message to TWL Agent Workflow...");
        console.log("[Chat Hook] User:", userName);
        console.log("[Chat Hook] Message:", message.trim());

        const response = await fetch("/api/agent/workflow", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            message: message.trim(),
            userId: userId,
            userName: userName
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `API error: ${response.status}`);
        }

        const data = await response.json();
        
        console.log("[Chat Hook] ✅ Agent response received");
        console.log("[Chat Hook] Response:", data.output_text?.substring(0, 100) + "...");

        const assistantMessage: Message = {
          role: "assistant",
          content: data.output_text || "I apologize, but I couldn't generate a response.",
        };

        setMessages((prev) => [...prev, assistantMessage]);
        setIsLoading(false);
        
      } catch (err: any) {
        if (err.name === "AbortError") {
          console.log("[Chat Hook] ⚠️ Request aborted");
          return;
        }

        const errorMessage = err.message || "Failed to connect to AI coach. Please try again.";
        console.error("[Chat Hook] ❌ Error:", errorMessage);
        setError(errorMessage);
        if (onError) onError(errorMessage);
        setIsLoading(false);
        setStreamingMessage("");
      }
    },
    [isLoading, userId, userName, onError]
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