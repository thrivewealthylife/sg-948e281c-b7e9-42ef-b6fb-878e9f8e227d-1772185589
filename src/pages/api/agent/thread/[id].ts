/**
 * Thread Management API
 * GET: Load thread messages
 * PATCH: Rename thread
 * DELETE: Delete thread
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
 * GET /api/agent/thread/:id - Load all messages for a specific thread
 * PATCH /api/agent/thread/:id - Rename thread
 * DELETE /api/agent/thread/:id - Delete thread
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TwlAiMessage[] | { success: boolean } | { error: string }>
) {
  try {
    const userId = await getAuthedUserId(req);
    const { id } = req.query;

    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: "Thread ID is required" });
    }

    // GET: Load thread messages
    if (req.method === "GET") {
      // Verify thread ownership
      const thread = await agentChatService.getThread(id, userId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }

      // Load messages
      const messages = await agentChatService.getMessages({
        threadId: id,
        limit: 100,
      });

      return res.status(200).json(messages);
    }

    // PATCH: Rename thread
    if (req.method === "PATCH") {
      const { title } = req.body;

      if (!title || typeof title !== "string") {
        return res.status(400).json({ error: "Title is required" });
      }

      await agentChatService.updateThreadTitle({
        threadId: id,
        userId,
        title,
      });

      return res.status(200).json({ success: true });
    }

    // DELETE: Delete thread
    if (req.method === "DELETE") {
      await agentChatService.deleteThread(id, userId);
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method Not Allowed" });
  } catch (error: any) {
    console.error("Thread API error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    return res.status(500).json({
      error: error?.message || "Failed to process request",
    });
  }
}