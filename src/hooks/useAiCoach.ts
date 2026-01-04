/**
 * AI Coach Hook
 * Manages session state, messages, streaming, and sidebar UI
 * Updated for Session-based architecture
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type {
  TwlAiSession,
  TwlAiMessage,
  TwlThreadListResponse,
} from "@/types/aiCoach";

interface UseAiCoachReturn {
  // Session state
  sessions: TwlThreadListResponse; // Grouped by today/past
  currentSession: TwlAiSession | null;
  messages: TwlAiMessage[];
  
  // UI state
  isSidebarOpen: boolean;
  isStreaming: boolean;
  isLoadingSessions: boolean;
  isLoadingMessages: boolean;
  
  // Actions
  sendMessage: (content: string) => Promise<void>;
  selectSession: (sessionId: string) => Promise<void>;
  createNewSession: () => void;
  deleteSession: (sessionId: string) => Promise<void>;
  renameSession: (sessionId: string, newTitle: string) => Promise<void>;
  toggleSidebar: () => void;
  closeSidebar: () => void;
  
  // Error state
  error: string | null;
}

export function useAiCoach(): UseAiCoachReturn {
  // State
  const [sessions, setSessions] = useState<TwlThreadListResponse>({ today: [], past: [] });
  const [currentSession, setCurrentSession] = useState<TwlAiSession | null>(null);
  const [messages, setMessages] = useState<TwlAiMessage[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, []);

  // Load sessions from API
  const loadSessions = useCallback(async () => {
    try {
      setIsLoadingSessions(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return; // Silent return if not auth yet

      const response = await fetch("/api/agent/sessions", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load sessions");
      }

      const data: TwlThreadListResponse = await response.json();
      setSessions(data);
      setError(null);
    } catch (err) {
      console.error("[useAiCoach] Error loading sessions:", err);
      setError(err instanceof Error ? err.message : "Failed to load sessions");
    } finally {
      setIsLoadingSessions(false);
    }
  }, []);

  // Load messages for a session
  const loadMessages = useCallback(async (sessionId: string) => {
    try {
      setIsLoadingMessages(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const response = await fetch(`/api/agent/session/${sessionId}`, {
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

  // Select a session
  const selectSession = useCallback(async (sessionId: string) => {
    const session = [...sessions.today, ...sessions.past].find(s => s.id === sessionId);
    if (!session) return;
    
    setCurrentSession(session);
    await loadMessages(sessionId);
    setIsSidebarOpen(false);
  }, [sessions, loadMessages]);

  // Create new session (lazy)
  const createNewSession = useCallback(() => {
    setCurrentSession(null);
    setMessages([]);
    setIsSidebarOpen(false);
  }, []);

  // Send a message
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    try {
      setIsStreaming(true);
      setError(null);

      // Optimistic UI updates
      const tempUserMessage: TwlAiMessage = {
        id: `temp-user-${Date.now()}`,
        session_id: currentSession?.id || "",
        user_id: null,
        role: "user",
        content,
        created_at: new Date().toISOString(),
        metadata: null,
      };
      setMessages(prev => [...prev, tempUserMessage]);

      const tempAssistantMessage: TwlAiMessage = {
        id: `temp-assistant-${Date.now()}`,
        session_id: currentSession?.id || "",
        user_id: null,
        role: "assistant",
        content: "",
        created_at: new Date().toISOString(),
        metadata: { status: "streaming" },
      };
      setMessages(prev => [...prev, tempAssistantMessage]);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Not authenticated");

      abortControllerRef.current = new AbortController();
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          sessionId: currentSession?.id,
          message: content,
          metadata: { source: "web_ui" },
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamedText = "";
      let newSessionId = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        
        // Check for session ID in first chunk
        if (chunk.includes("__SESSION_ID__:")) {
          const parts = chunk.split("\n");
          for (const part of parts) {
            if (part.startsWith("__SESSION_ID__:")) {
              newSessionId = part.split(":")[1];
            } else {
              streamedText += part;
            }
          }
        } else {
          streamedText += chunk;
        }

        setMessages(prev =>
          prev.map(msg =>
            msg.id === tempAssistantMessage.id
              ? { ...msg, content: streamedText }
              : msg
          )
        );
      }

      // Refresh list to show new session title
      await loadSessions();

      // If we just created a new session, select it properly
      if (!currentSession && newSessionId) {
        const { data: { session: newAuthSession } } = await supabase.auth.getSession();
        if (newAuthSession?.access_token) {
          const sessionResp = await fetch(`/api/agent/session/${newSessionId}`, {
            headers: { Authorization: `Bearer ${newAuthSession.access_token}` },
          });
          if (sessionResp.ok) {
             // In a real app we might fetch the full session object here
             // For now we trust the refresh loop or just wait for loadSessions
             const threadsResponse = await fetch("/api/agent/sessions", {
                headers: { Authorization: `Bearer ${newAuthSession.access_token}` },
             });
             const data: TwlThreadListResponse = await threadsResponse.json();
             const newSessionObj = [...data.today, ...data.past].find(s => s.id === newSessionId);
             if (newSessionObj) {
               setCurrentSession(newSessionObj);
               // Messages are already in state, but a reload ensures strict sync
               // await loadMessages(newSessionId); 
             }
          }
        }
      } else if (currentSession) {
        // Refresh messages to get finalized metadata
        await loadMessages(currentSession.id);
      }

    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("[useAiCoach] Error sending message:", err);
        setError(err instanceof Error ? err.message : "Failed to send message");
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [currentSession, isStreaming, loadSessions, loadMessages]);

  // Delete session
  const deleteSession = useCallback(async (sessionId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Not authenticated");

      const response = await fetch(`/api/agent/session/${sessionId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!response.ok) throw new Error("Failed to delete session");

      await loadSessions();
      if (currentSession?.id === sessionId) {
        setCurrentSession(null);
        setMessages([]);
      }
    } catch (err) {
      console.error("[useAiCoach] Error deleting session:", err);
      setError(err instanceof Error ? err.message : "Failed to delete session");
    }
  }, [currentSession, loadSessions]);

  // Rename session
  const renameSession = useCallback(async (sessionId: string, newTitle: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Not authenticated");

      const response = await fetch(`/api/agent/session/${sessionId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ title: newTitle }),
      });

      if (!response.ok) throw new Error("Failed to rename session");

      await loadSessions();
      if (currentSession?.id === sessionId) {
        setCurrentSession(prev => prev ? { ...prev, title: newTitle } : null);
      }
    } catch (err) {
      console.error("[useAiCoach] Error renaming session:", err);
      setError(err instanceof Error ? err.message : "Failed to rename session");
    }
  }, [currentSession, loadSessions]);

  const toggleSidebar = useCallback(() => setIsSidebarOpen(prev => !prev), []);
  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  return {
    sessions,
    currentSession,
    messages,
    isSidebarOpen,
    isStreaming,
    isLoadingSessions,
    isLoadingMessages,
    sendMessage,
    selectSession,
    createNewSession,
    deleteSession,
    renameSession,
    toggleSidebar,
    closeSidebar,
    error,
  };
}