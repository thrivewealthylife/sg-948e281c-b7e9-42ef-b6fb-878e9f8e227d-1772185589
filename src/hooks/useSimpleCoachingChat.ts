import { useState, useCallback } from "react";

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: string;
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

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);
    setStreamingMessage("");

    try {
      console.log("[SimpleCoachingChat] Calling agent workflow API...", {
        userId: userId.substring(0, 8),
        userName,
        messageLength: content.length,
      });

      // Call the agent workflow API endpoint
      const response = await fetch("/api/agent/workflow", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          input: content,
          userId,
          userName,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.details || `API request failed: ${response.status}`
        );
      }

      const data = await response.json();
      const aiResponse = data.output_text || data.output || "No response from agent";

      console.log("[SimpleCoachingChat] Agent response received:", {
        responseLength: aiResponse.length,
      });

      const assistantMessage: Message = {
        role: "assistant",
        content: aiResponse,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to send message";
      console.error("[SimpleCoachingChat] Error:", errorMessage);
      setError(errorMessage);
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setIsLoading(false);
      setStreamingMessage("");
    }
  };

  const cancelRequest = useCallback(() => {
    setIsLoading(false);
    setStreamingMessage("");
  }, []);

  const clearHistory = useCallback(() => {
    setMessages([]);
    setError(null);
    setStreamingMessage("");
  }, []);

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