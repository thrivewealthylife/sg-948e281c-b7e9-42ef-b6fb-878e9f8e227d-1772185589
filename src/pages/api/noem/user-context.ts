import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

/**
 * API Endpoint: Get User Context for Noem
 * 
 * This endpoint is called by Noem when it needs additional user context
 * during conversations. It returns user preferences, progress, goals, etc.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const userId = req.method === "GET" 
      ? req.query.user_id as string
      : req.body.user_id;

    if (!userId) {
      return res.status(400).json({
        error: "Missing user_id",
        message: "user_id is required to fetch context"
      });
    }

    // Fetch user profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: "User not found" });
    }

    // Fetch user goals
    const { data: goals } = await supabase
      .from("user_goals")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);

    // Fetch recent progress
    const { data: progress } = await supabase
      .from("user_progress")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    // Fetch active habits
    const { data: habits } = await supabase
      .from("habits")
      .select("*")
      .eq("user_id", userId)
      .eq("is_active", true);

    // Fetch recent gratitude entries
    const { data: gratitude } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);

    // Build rich user context
    const userContext = {
      user: {
        id: profile.id,
        name: profile.full_name,
        email: profile.email,
        avatar: profile.avatar_url,
        preferences: profile.metadata || {},
        created_at: profile.created_at
      },
      goals: goals || [],
      recent_progress: progress || [],
      active_habits: habits || [],
      recent_gratitude: gratitude || [],
      stats: {
        total_goals: goals?.length || 0,
        total_habits: habits?.length || 0,
        total_gratitude_entries: gratitude?.length || 0
      },
      timestamp: new Date().toISOString()
    };

    return res.status(200).json(userContext);
  } catch (error) {
    console.error("[Noem API] Error fetching user context:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
