import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { personalizationService } from "@/services/personalizationService";
import { progressService } from "@/services/progressService";
import { userGoalsService } from "@/services/userGoalsService";
import { pillarsService } from "@/services/pillarsService";

/**
 * API Endpoint: GET User Context for Noem Agent
 * 
 * Purpose: Allows Noem agent to fetch current user state for conversational context
 * 
 * Returns:
 * - User profile information
 * - Current goals and focus areas
 * - Recent activity and progress
 * - Personalized recommendations
 * - Pillar progress
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow GET requests
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { user_id, auth_token } = req.query;

    // Validate required parameters
    if (!user_id || typeof user_id !== "string") {
      return res.status(400).json({ error: "user_id is required" });
    }

    // Optional: Validate auth_token if you want to secure this endpoint
    // For now, we'll proceed with user_id only
    // TODO: Add proper authentication/authorization

    // Fetch user profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user_id)
      .single();

    if (profileError) {
      console.error("[Noem API] Error fetching profile:", profileError);
      return res.status(404).json({ error: "User not found" });
    }

    // Fetch user goals
    const goals = await userGoalsService.getUserGoals(user_id);

    // Fetch pillar progress
    const pillarProgress = await pillarsService.getPillarProgress();

    // Fetch current streak
    const currentStreak = await progressService.calculateStreak(user_id);

    // Get personalized content recommendations
    const personalizationData = await personalizationService.getDailyPersonalizedContent(user_id);

    // Get recent activity (last 7 days)
    const { data: recentSessions } = await supabase
      .from("daily_sessions")
      .select("*")
      .eq("user_id", user_id)
      .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(10);

    // Build comprehensive user context
    const userContext = {
      user: {
        id: profile.id,
        name: profile.full_name,
        email: profile.email,
        plan: profile.plan,
        language: (profile.metadata as any)?.language || "en",
        timezone: (profile.metadata as any)?.timezone || "UTC"
      },
      goals: goals ? {
        primary_pillar: goals.primary_focus_pillar_id,
        focus_areas: goals.goals || [], // CORRECTED: Was focus_areas, schema shows 'goals'
        target_completion_date: (goals as any).target_completion_date
      } : null,
      progress: {
        current_streak: currentStreak,
        pillar_progress: pillarProgress,
        recent_sessions: recentSessions?.length || 0
      },
      personalization: {
        time_of_day: personalizationData.timeFilter.categories,
        priority_categories: personalizationData.priorityCategories,
        recent_content_ids: personalizationData.recentContentIds
      },
      recent_activity: recentSessions?.slice(0, 5).map(session => ({
        date: session.created_at,
        content_ids: session.content_ids,
        completed: session.completed
      })) || []
    };

    return res.status(200).json({
      success: true,
      data: userContext,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("[Noem API] Unexpected error:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
