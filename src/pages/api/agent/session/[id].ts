/**
 * Session Management API
 * GET: Load session messages
 * PATCH: Rename session
 * DELETE: Delete session
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { agentChatService } from "@/services/agentChatService";
import type { TwlAiMessage } from "@/types/aiCoach";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

async function getAuthedUserId(req: NextApiRequest): Promise<string> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    throw new Error("Missing authorization header");
  }

  const token = authHeader.substring(7);
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new Error("Unauthorized");
  }

  return user.id;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TwlAiMessage[] | { success: boolean } | { error: string }>
) {
  try {
    const userId = await getAuthedUserId(req);
    const { id } = req.query;

    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: "Session ID is required" });
    }

    // Create authenticated Supabase client
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new Error("Missing authorization header");
    }
    const token = authHeader.substring(7);
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const authenticatedSupabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    // GET: Load session messages
    if (req.method === "GET") {
      // Verify session exists and belongs to user
      const { data: session, error: sessionError } = await authenticatedSupabase
        .from("ai_coach_sessions")
        .select("*")
        .eq("id", id)
        .eq("user_id", userId)
        .single();

      if (sessionError || !session) {
        console.error("Session not found:", sessionError);
        return res.status(404).json({ error: "Session not found" });
      }

      // Load all messages for this session
      const { data: messages, error: messagesError } = await authenticatedSupabase
        .from("ai_coach_messages")
        .select("id, session_id, user_id, role, content, created_at, metadata")
        .eq("session_id", id)
        .order("created_at", { ascending: true });

      if (messagesError) {
        console.error("Failed to load messages:", messagesError);
        return res.status(500).json({ error: "Failed to load messages" });
      }

      console.log(`Loaded ${messages?.length || 0} messages for session ${id}`);

      // Map to correct types
      const typedMessages = (messages || []).map((msg) => ({
        ...msg,
        role: msg.role as "user" | "assistant" | "system",
        metadata: (msg.metadata as Record<string, unknown>) || null,
      }));

      return res.status(200).json(typedMessages);
    }

    // PATCH: Rename session
    if (req.method === "PATCH") {
      const { title } = req.body;
      if (!title || typeof title !== "string") {
        return res.status(400).json({ error: "Title is required" });
      }

      await agentChatService.updateThreadTitle({
        sessionId: id,
        userId,
        title,
      });

      return res.status(200).json({ success: true });
    }

    // DELETE: Delete session
    if (req.method === "DELETE") {
      await agentChatService.deleteThread(id, userId);
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method Not Allowed" });
  } catch (error: any) {
    console.error("Session API error:", error);
    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }
    return res.status(500).json({
      error: error?.message || "Failed to process request",
    });
  }
}