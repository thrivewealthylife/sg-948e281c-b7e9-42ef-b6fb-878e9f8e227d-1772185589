/**
 * List AI Coach Threads API
 * Returns user's threads grouped by Today/Past
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { agentChatService } from "@/services/agentChatService";
import type { TwlThreadListResponse } from "@/types/aiCoach";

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
 * GET /api/agent/threads
 * List all threads for authenticated user, grouped by Today/Past
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TwlThreadListResponse | { error: string }>
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const userId = await getAuthedUserId(req);
    console.log("[Threads API] Fetching threads for user:", userId);
    
    const threads = await agentChatService.getThreadsForUser(userId);
    
    console.log("[Threads API] Found threads:", {
      todayCount: threads.today.length,
      pastCount: threads.past.length
    });
    
    return res.status(200).json(threads);
  } catch (error: any) {
    console.error("Threads API error:", error);
    
    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    return res.status(500).json({ 
      error: error?.message || "Failed to load threads" 
    });
  }
}