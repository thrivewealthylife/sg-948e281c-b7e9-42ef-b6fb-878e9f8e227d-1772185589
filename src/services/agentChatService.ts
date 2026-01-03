/**
 * AI Coach Chat Service
 * Handles all database operations for threads and messages
 */

import { supabase } from "@/integrations/supabase/client";
import type {
  TwlAiThread,
  TwlAiMessage,
  CreateThreadParams,
  AppendMessageParams,
  UpdateMessageParams,
  UpdateThreadTitleParams,
  GetMessagesParams,
  TwlThreadListResponse,
  TwlRole,
} from "@/types/aiCoach";

/**
 * Create a new thread
 */
export async function createThread(
  params: CreateThreadParams
): Promise<TwlAiThread> {
  const { userId, title = null, metadata = null } = params;

  const { data, error } = await supabase
    .from("ai_coach_threads")
    .insert({
      user_id: userId,
      title,
      metadata: metadata as any, // Supabase expects Json, which is compatible but TS complains
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create thread: ${error.message}`);
  
  return {
    ...data,
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Get threads for user, grouped by Today/Past
 */
export async function getThreadsForUser(
  userId: string
): Promise<TwlThreadListResponse> {
  console.log("[agentChatService] Fetching threads for user:", userId);
  
  const { data, error } = await supabase
    .from("ai_coach_threads")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[agentChatService] Error fetching threads:", error);
    throw new Error(`Failed to fetch threads: ${error.message}`);
  }

  console.log("[agentChatService] Raw threads data:", data);

  const threads = (data || []).map(t => ({
    ...t,
    metadata: (t.metadata as Record<string, unknown>) || null,
  }));
  
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const today: TwlAiThread[] = [];
  const past: TwlAiThread[] = [];

  threads.forEach((thread) => {
    const threadDate = new Date(thread.created_at);
    if (threadDate >= todayStart) {
      today.push(thread);
    } else {
      past.push(thread);
    }
  });

  console.log("[agentChatService] Grouped threads:", {
    todayCount: today.length,
    pastCount: past.length
  });

  return { today, past };
}

/**
 * Get a single thread by ID
 */
export async function getThread(
  threadId: string,
  userId: string
): Promise<TwlAiThread | null> {
  const { data, error } = await supabase
    .from("ai_coach_threads")
    .select("*")
    .eq("id", threadId)
    .eq("user_id", userId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // Not found
    throw new Error(`Failed to fetch thread: ${error.message}`);
  }

  return {
    ...data,
    metadata: (data.metadata as Record<string, unknown>) || null,
  };
}

/**
 * Update thread title
 */
export async function updateThreadTitle(
  params: UpdateThreadTitleParams
): Promise<void> {
  const { threadId, userId, title } = params;

  const { error } = await supabase
    .from("ai_coach_threads")
    .update({ title })
    .eq("id", threadId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to update thread title: ${error.message}`);
}

/**
 * Delete a thread and all its messages
 */
export async function deleteThread(
  threadId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from("ai_coach_threads")
    .delete()
    .eq("id", threadId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to delete thread: ${error.message}`);
}

/**
 * Append a message to a thread
 */
export async function appendMessage(
  params: AppendMessageParams
): Promise<TwlAiMessage> {
  const { threadId, userId, role, content, metadata = null } = params;

  const { data, error } = await supabase
    .from("ai_coach_messages")
    .insert({
      thread_id: threadId,
      user_id: userId,
      role,
      content,
      metadata: metadata as any,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to append message: ${error.message}`);

  // Update thread's updated_at timestamp
  await supabase
    .from("ai_coach_threads")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", threadId);

  return {
    ...data,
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
 * Get messages for a thread
 */
export async function getMessages(
  params: GetMessagesParams
): Promise<TwlAiMessage[]> {
  const { threadId, limit = 50, offset = 0 } = params;

  const { data, error } = await supabase
    .from("ai_coach_messages")
    .select("*")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch messages: ${error.message}`);
  
  return (data || []).map(m => ({
    ...m,
    role: m.role as TwlRole,
    metadata: (m.metadata as Record<string, unknown>) || null,
  }));
}

/**
 * Get the last N messages for context
 */
export async function getRecentMessages(
  threadId: string,
  limit: number = 30
): Promise<TwlAiMessage[]> {
  const { data, error } = await supabase
    .from("ai_coach_messages")
    .select("*")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch recent messages: ${error.message}`);
  
  // Return in chronological order
  return (data || []).reverse().map(m => ({
    ...m,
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