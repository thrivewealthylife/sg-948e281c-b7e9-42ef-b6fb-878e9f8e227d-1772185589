/**
 * AI Coach Hook
 * Manages thread state, messages, streaming, and sidebar UI
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type {
  TwlAiThread,
  TwlAiMessage,
  TwlThreadListResponse,
} from "@/types/aiCoach";

interface UseAiCoachReturn {
  // Thread state
  threads: TwlThreadListResponse;
  currentThread: TwlAiThread | null;
  messages: TwlAiMessage[];
  
  // UI state
  isSidebarOpen: boolean;
  isStreaming: boolean;
  isLoadingThreads: boolean;
  isLoadingMessages: boolean;
  
  // Actions
  sendMessage: (content: string) => Promise<void>;
  selectThread: (threadId: string) => Promise<void>;
  createNewThread: () => void;
  deleteThread: (threadId: string) => Promise<void>;
  renameThread: (threadId: string, newTitle: string) => Promise<void>;
  toggleSidebar: () => void;
  closeSidebar: () => void;
  
  // Error state
  error: string | null;
}

export function useAiCoach(): UseAiCoachReturn {
  // State
  const [threads, setThreads] = useState<TwlThreadListResponse>({ today: [], past: [] });
  const [currentThread, setCurrentThread] = useState<TwlAiThread | null>(null);
  const [messages, setMessages] = useState<TwlAiMessage[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingThreads, setIsLoadingThreads] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load threads on mount
  useEffect(() => {
    loadThreads();
  }, []);

  // Load threads from API
  const loadThreads = useCallback(async () => {
    try {
      setIsLoadingThreads(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      const response = await fetch("/api/agent/threads", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load threads");
      }

      const data: TwlThreadListResponse = await response.json();
      setThreads(data);
      setError(null);
    } catch (err) {
      console.error("[useAiCoach] Error loading threads:", err);
      setError(err instanceof Error ? err.message : "Failed to load threads");
    } finally {
      setIsLoadingThreads(false);
    }
  }, []);

  // Load messages for a thread
  const loadMessages = useCallback(async (threadId: string) => {
    try {
      setIsLoadingMessages(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      const response = await fetch(`/api/agent/thread/${threadId}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load messages");
      }

      const data: TwlAiMessage[] = await response.json();
      setMessages(data);
      setError(null);
    } catch (err) {
      console.error("[useAiCoach] Error loading messages:", err);
      setError(err instanceof Error ? err.message : "Failed to load messages");
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  // Select a thread
  const selectThread = useCallback(async (threadId: string) => {
    const thread = [...threads.today, ...threads.past].find(t => t.id === threadId);
    if (!thread) return;
    
    setCurrentThread(thread);
    await loadMessages(threadId);
    setIsSidebarOpen(false); // Close sidebar after selection
  }, [threads, loadMessages]);

  // Create new thread (lazy - will be created on first message)
  const createNewThread = useCallback(() => {
    setCurrentThread(null);
    setMessages([]);
    setIsSidebarOpen(false);
  }, []);

  // Send a message (streaming)
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    try {
      setIsStreaming(true);
      setError(null);

      // Add user message optimistically
      const tempUserMessage: TwlAiMessage = {
        id: `temp-user-${Date.now()}`,
        thread_id: currentThread?.id || "",
        user_id: null,
        role: "user",
        content,
        created_at: new Date().toISOString(),
        metadata: null,
      };
      setMessages(prev => [...prev, tempUserMessage]);

      // Create streaming placeholder for assistant
      const tempAssistantMessage: TwlAiMessage = {
        id: `temp-assistant-${Date.now()}`,
        thread_id: currentThread?.id || "",
        user_id: null,
        role: "assistant",
        content: "",
        created_at: new Date().toISOString(),
        metadata: { status: "streaming" },
      };
      setMessages(prev => [...prev, tempAssistantMessage]);

      // Get auth token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      // Start streaming request
      abortControllerRef.current = new AbortController();
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          threadId: currentThread?.id,
          message: content,
          metadata: { source: "web_ui" },
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      // Read stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamedText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        streamedText += chunk;

        // Update streaming message
        setMessages(prev =>
          prev.map(msg =>
            msg.id === tempAssistantMessage.id
              ? { ...msg, content: streamedText }
              : msg
          )
        );
      }

      // Reload threads and messages to get real data with suggestions
      await loadThreads();
      if (currentThread?.id) {
        await loadMessages(currentThread.id);
      } else {
        // New thread was created, find it and select it
        const { data: { session: newSession } } = await supabase.auth.getSession();
        if (newSession?.access_token) {
          const threadsResponse = await fetch("/api/agent/threads", {
            headers: { Authorization: `Bearer ${newSession.access_token}` },
          });
          if (threadsResponse.ok) {
            const freshThreads: TwlThreadListResponse = await threadsResponse.json();
            const newestThread = freshThreads.today[0];
            if (newestThread) {
              setCurrentThread(newestThread);
              await loadMessages(newestThread.id);
            }
          }
        }
      }

    } catch (err) {
      if ((err as Error).name === "AbortError") {
        console.log("[useAiCoach] Request aborted");
      } else {
        console.error("[useAiCoach] Error sending message:", err);
        setError(err instanceof Error ? err.message : "Failed to send message");
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [currentThread, isStreaming, loadThreads, loadMessages]);

  // Delete thread
  const deleteThread = useCallback(async (threadId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      const response = await fetch(`/api/agent/thread/${threadId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete thread");
      }

      // Refresh threads
      await loadThreads();
      
      // Clear current thread if it was deleted
      if (currentThread?.id === threadId) {
        setCurrentThread(null);
        setMessages([]);
      }

      setError(null);
    } catch (err) {
      console.error("[useAiCoach] Error deleting thread:", err);
      setError(err instanceof Error ? err.message : "Failed to delete thread");
    }
  }, [currentThread, loadThreads]);

  // Rename thread
  const renameThread = useCallback(async (threadId: string, newTitle: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      const response = await fetch(`/api/agent/thread/${threadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ title: newTitle }),
      });

      if (!response.ok) {
        throw new Error("Failed to rename thread");
      }

      // Refresh threads
      await loadThreads();
      
      // Update current thread if it was renamed
      if (currentThread?.id === threadId) {
        setCurrentThread(prev => prev ? { ...prev, title: newTitle } : null);
      }

      setError(null);
    } catch (err) {
      console.error("[useAiCoach] Error renaming thread:", err);
      setError(err instanceof Error ? err.message : "Failed to rename thread");
    }
  }, [currentThread, loadThreads]);

  // Sidebar controls
  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen(prev => !prev);
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  return {
    threads,
    currentThread,
    messages,
    isSidebarOpen,
    isStreaming,
    isLoadingThreads,
    isLoadingMessages,
    sendMessage,
    selectThread,
    createNewThread,
    deleteThread,
    renameThread,
    toggleSidebar,
    closeSidebar,
    error,
  };
}