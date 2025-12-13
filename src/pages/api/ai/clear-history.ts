import type { NextApiRequest, NextApiResponse } from "next";
import { unifiedAIBrain } from "@/services/unifiedAIBrain";
import { supabase } from "@/integrations/supabase/client";

/**
 * CLEAR AI CONVERSATION HISTORY
 * 
 * Emergency endpoint to completely wipe conversation history
 * and clear memory cache for a user.
 * 
 * POST /api/ai/clear-history
 * Body: { userId: string }
 */

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { userId } = req.body;

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Clear all conversation history from database
    const { error: dbError } = await supabase
      .from("ai_coaching_sessions")
      .delete()
      .eq("user_id", userId);

    if (dbError) {
      console.error("[clear-history] Database error:", dbError);
      return res.status(500).json({ 
        error: "Failed to clear database history",
        details: dbError.message 
      });
    }

    // Clear memory cache
    unifiedAIBrain.clearMemoryCache();

    console.log("[clear-history] ✅ Successfully cleared all history for user:", userId);

    return res.status(200).json({
      success: true,
      message: "All conversation history cleared",
      userId
    });

  } catch (error) {
    console.error("[clear-history] Error:", error);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}