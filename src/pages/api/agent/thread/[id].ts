/**
 * Load Thread Messages API
 * Returns all messages for a specific thread
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { agentChatService } from "@/services/agentChatService";
import type { TwlAiMessage } from "@/types/aiCoach";

/**
 * Get authenticated user ID from request
 */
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

/**
 * GET /api/agent/thread/:id
 * Load all messages for a specific thread
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TwlAiMessage[] | { error: string }>
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const userId = await getAuthedUserId(req);
    const { id } = req.query;

    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: "Thread ID is required" });
    }

    // Verify thread ownership
    const thread = await agentChatService.getThread(id, userId);
    if (!thread) {
      return res.status(404).json({ error: "Thread not found" });
    }

    // Load messages
    const messages = await agentChatService.getMessages({
      threadId: id,
      limit: 100, // Load up to 100 messages
    });

    return res.status(200).json(messages);
  } catch (error: any) {
    console.error("Thread messages API error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    return res.status(500).json({
      error: error?.message || "Failed to load messages",
    });
  }
}