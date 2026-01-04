/**
 * Unified AI Coach Session Service
 * Handles both text chat and voice call sessions in one unified system
 */

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AiCoachSession = Database["public"]["Tables"]["ai_coach_sessions"]["Row"];
type AiCoachSessionInsert = Database["public"]["Tables"]["ai_coach_sessions"]["Insert"];
type AiCoachMessage = Database["public"]["Tables"]["ai_coach_messages"]["Row"];

export interface SessionMessage {
  id: string;
  session_id: string;
  user_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  session_type: "text" | "voice";
  title: string | null;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  language: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSessionParams {
  userId: string;
  sessionType: "text" | "voice";
  title?: string | null;
  language?: string;
  metadata?: Record<string, unknown>;
}

export interface AppendMessageParams {
  sessionId: string;
  userId: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: Record<string, unknown>;
}

/**
 * Create a new session (text or voice)
 */
export async function createSession(params: CreateSessionParams): Promise<Session> {
  const { userId, sessionType, title = null, language = "en", metadata = {} } = params;

  // Close any open sessions for this user
  await closeOpenSessions(userId);

  const { data, error } = await supabase
    .from("ai_coach_sessions")
    .insert({
      user_id: userId,
      session_type: sessionType,
      title,
      language,
      metadata: metadata as any,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create session: ${error.message}`);

  return {
    ...data,
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Close any open sessions (sessions without ended_at)
 */
async function closeOpenSessions(userId: string): Promise<void> {
  const { error } = await supabase
    .from("ai_coach_sessions")
    .update({ ended_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("ended_at", null);

  if (error) console.error("Failed to close open sessions:", error);
}

/**
 * Get all sessions for a user, sorted by most recent first
 */
export async function getUserSessions(userId: string): Promise<Session[]> {
  const { data, error } = await supabase
    .from("ai_coach_sessions")
    .select("*")
    .eq("user_id", userId)
    .order("started_at", { ascending: false });

  if (error) throw new Error(`Failed to fetch sessions: ${error.message}`);

  return (data || []).map((s) => ({
    ...s,
    metadata: (s.metadata as Record<string, unknown>) || null,
  }));
}

/**
 * Get a single session by ID
 */
export async function getSession(
  sessionId: string,
  userId: string
): Promise<Session | null> {
  const { data, error } = await supabase
    .from("ai_coach_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(`Failed to fetch session: ${error.message}`);
  }

  return {
    ...data,
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Update session title (usually from first message)
 */
export async function updateSessionTitle(
  sessionId: string,
  userId: string,
  title: string
): Promise<void> {
  const { error } = await supabase
    .from("ai_coach_sessions")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to update session title: ${error.message}`);
}

/**
 * Close a session (set ended_at timestamp)
 */
export async function closeSession(sessionId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from("ai_coach_sessions")
    .update({ ended_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to close session: ${error.message}`);
}

/**
 * Delete a session and all its messages
 */
export async function deleteSession(sessionId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from("ai_coach_sessions")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to delete session: ${error.message}`);
}

/**
 * Append a message to a session
 */
export async function appendMessage(params: AppendMessageParams): Promise<SessionMessage> {
  const { sessionId, userId, role, content, metadata = null } = params;

  const { data, error } = await supabase
    .from("ai_coach_messages")
    .insert({
      session_id: sessionId,
      user_id: userId,
      role,
      content,
      metadata: metadata as any,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to append message: ${error.message}`);

  // Update session's updated_at timestamp
  await supabase
    .from("ai_coach_sessions")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", sessionId);

  // Auto-generate title from first message if not set
  if (role === "user") {
    const session = await getSession(sessionId, userId);
    if (session && !session.title) {
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      await updateSessionTitle(sessionId, userId, title);
    }
  }

  return {
    ...data,
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Get messages for a session
 */
export async function getSessionMessages(
  sessionId: string,
  limit: number = 100,
  offset: number = 0
): Promise<SessionMessage[]> {
  const { data, error } = await supabase
    .from("ai_coach_messages")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch messages: ${error.message}`);

  return (data || []).map((m) => ({
    ...m,
    metadata: (m.metadata as Record<string, unknown>) || null,
  }));
}

/**
 * Get recent messages for context (used in AI prompts)
 */
export async function getRecentMessages(
  sessionId: string,
  limit: number = 30
): Promise<SessionMessage[]> {
  const { data, error } = await supabase
    .from("ai_coach_messages")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch recent messages: ${error.message}`);

  return (data || []).reverse().map((m) => ({
    ...m,
    metadata: (m.metadata as Record<string, unknown>) || null,
  }));
}

export const aiCoachSessionService = {
  createSession,
  getUserSessions,
  getSession,
  updateSessionTitle,
  closeSession,
  deleteSession,
  appendMessage,
  getSessionMessages,
  getRecentMessages,
};