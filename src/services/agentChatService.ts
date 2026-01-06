/**
 * AI Coach Chat Service
 * Handles all database operations for sessions and messages
 * Refactored to use 'ai_coach_sessions' instead of 'ai_coach_threads'
 */

import { supabase } from "@/integrations/supabase/client";
import type {
  TwlAiSession,
  TwlAiMessage,
  CreateSessionParams,
  AppendMessageParams,
  UpdateMessageParams,
  UpdateSessionTitleParams,
  GetMessagesParams,
  TwlThreadListResponse,
  TwlRole,
} from "@/types/aiCoach";

/**
 * Create a new session
 */
export async function createThread(
  params: CreateSessionParams
): Promise<TwlAiSession> {
  const { userId, title = null, metadata = null, sessionType = "text" } = params;

  // First close any active open sessions for this user (session-based logic)
  // This ensures "New Chat" logic works as expected
  await supabase
    .from("ai_coach_sessions")
    .update({ ended_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("ended_at", null);

  const { data, error } = await supabase
    .from("ai_coach_sessions")
    .insert({
      user_id: userId,
      title,
      session_type: sessionType,
      metadata: metadata as any,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create session: ${error.message}`);
  
  return {
    ...data,
    session_type: data.session_type as "text" | "voice",
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Get sessions for user, grouped by Today/Past
 */
export async function getThreadsForUser(
  userId: string
): Promise<TwlThreadListResponse> {
  console.log("[agentChatService] Fetching sessions for user:", userId);
  
  const { data, error } = await supabase
    .from("ai_coach_sessions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false }); // Sort by newest first - NO LIMIT!

  if (error) {
    console.error("[agentChatService] Error fetching sessions:", error);
    throw new Error(`Failed to fetch sessions: ${error.message}`);
  }

  console.log("[agentChatService] Raw sessions data:", data);
  console.log("[agentChatService] Total sessions found:", data?.length || 0);
  console.log("[agentChatService] First 3 sessions:", data?.slice(0, 3));

  const sessions = (data || []).map(t => ({
    ...t,
    session_type: t.session_type as "text" | "voice",
    metadata: (t.metadata as Record<string, unknown>) || null,
  }));
  
  // Get current time in UTC to match database timestamps
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  console.log("[agentChatService] Timezone info:", {
    now: now.toISOString(),
    nowLocal: now.toString(),
    todayStartUTC: todayStart.toISOString(),
    todayStartLocal: todayStart.toString(),
    timezoneOffset: now.getTimezoneOffset(),
  });

  const today: TwlAiSession[] = [];
  const past: TwlAiSession[] = [];

  sessions.forEach((session, index) => {
    const sessionDate = new Date(session.created_at);
    const isToday = sessionDate >= todayStart;
    
    // Only log first 5 for debugging
    if (index < 5) {
      console.log(`[agentChatService] Session ${index + 1}:`, {
        id: session.id.substring(0, 8) + "...",
        created_at: session.created_at,
        sessionDateUTC: sessionDate.toISOString(),
        sessionDateLocal: sessionDate.toString(),
        todayStartUTC: todayStart.toISOString(),
        todayStartLocal: todayStart.toString(),
        comparison: `${sessionDate.toISOString()} >= ${todayStart.toISOString()}`,
        isToday,
        title: session.title || "(no title)",
        type: session.session_type
      });
    }
    
    if (isToday) {
      today.push(session);
    } else {
      past.push(session);
    }
  });

  console.log("[agentChatService] Categorization complete:", {
    totalProcessed: sessions.length,
    todayCount: today.length,
    pastCount: past.length,
  });

  console.log("[agentChatService] ✅ Returning:", {
    todayCount: today.length,
    pastCount: past.length,
    totalReturned: today.length + past.length
  });

  return { today, past };
}

/**
 * Get a single session by ID
 */
export async function getThread(
  sessionId: string,
  userId: string
): Promise<TwlAiSession | null> {
  const { data, error } = await supabase
    .from("ai_coach_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // Not found
    throw new Error(`Failed to fetch session: ${error.message}`);
  }

  return {
    ...data,
    session_type: data.session_type as "text" | "voice",
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Update session title
 */
export async function updateThreadTitle(
  params: UpdateSessionTitleParams
): Promise<void> {
  // Map threadId to sessionId if passed (for backward compatibility type check)
  const sessionId = (params as any).threadId || params.sessionId;
  const { userId, title } = params;

  const { error } = await supabase
    .from("ai_coach_sessions")
    .update({ title })
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to update session title: ${error.message}`);
}

/**
 * Delete a session and all its messages
 */
export async function deleteThread(
  sessionId: string,
  userId: string
): Promise<void> {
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
export async function appendMessage(
  params: AppendMessageParams
): Promise<TwlAiMessage> {
  // Map threadId to sessionId if passed via legacy params
  const sessionId = (params as any).threadId || params.sessionId;
  const { userId, role, content, metadata = null } = params;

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

  return {
    ...data,
    session_id: data.session_id!,
    role: data.role as TwlRole,
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Update an existing message
 */
export async function updateMessage(
  params: UpdateMessageParams
): Promise<void> {
  const { messageId, userId, content, metadata } = params;

  const updateData: Record<string, unknown> = {};
  if (content !== undefined) updateData.content = content;
  if (metadata !== undefined) updateData.metadata = metadata;

  const { error } = await supabase
    .from("ai_coach_messages")
    .update(updateData)
    .eq("id", messageId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to update message: ${error.message}`);
}

/**
 * Get messages for a session
 */
export async function getMessages(
  params: GetMessagesParams
): Promise<TwlAiMessage[]> {
  const sessionId = (params as any).threadId || params.sessionId;
  const { limit = 50, offset = 0 } = params;

  const { data, error } = await supabase
    .from("ai_coach_messages")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch messages: ${error.message}`);
  
  return (data || []).map(m => ({
    ...m,
    session_id: m.session_id!,
    role: m.role as TwlRole,
    metadata: (m.metadata as Record<string, unknown>) || null,
  }));
}

/**
 * Get the last N messages for context
 */
export async function getRecentMessages(
  sessionId: string,
  limit: number = 30
): Promise<TwlAiMessage[]> {
  const { data, error } = await supabase
    .from("ai_coach_messages")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch recent messages: ${error.message}`);
  
  // Return in chronological order
  return (data || []).reverse().map(m => ({
    ...m,
    session_id: m.session_id!,
    role: m.role as TwlRole,
    metadata: (m.metadata as Record<string, unknown>) || null,
  }));
}

export const agentChatService = {
  createThread,
  getThreadsForUser,
  getThread,
  updateThreadTitle,
  deleteThread,
  appendMessage,
  updateMessage,
  getMessages,
  getRecentMessages,
};