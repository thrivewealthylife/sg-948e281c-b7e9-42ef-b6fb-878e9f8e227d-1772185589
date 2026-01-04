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

    // GET: Load session messages
    if (req.method === "GET") {
      const session = await agentChatService.getThread(id, userId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const messages = await agentChatService.getMessages({
        sessionId: id,
        limit: 100,
      });

      return res.status(200).json(messages);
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