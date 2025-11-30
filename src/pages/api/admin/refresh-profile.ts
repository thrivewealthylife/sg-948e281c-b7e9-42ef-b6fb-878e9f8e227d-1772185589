import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { profileService } from "@/services/profileService";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    // 1. Clear all profile caches
    profileService.clearCachedProfile(userId);
    
    // 2. Force fresh fetch from database with cache-busting headers
    const { data: freshProfile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("[refresh-profile] Database error:", error);
      return res.status(500).json({ 
        error: "Failed to fetch profile from database",
        details: error.message 
      });
    }

    if (!freshProfile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // 3. Update the cache with fresh data
    profileService.cacheProfile(freshProfile);

    // 4. Return the fresh profile
    return res.status(200).json({
      success: true,
      profile: {
        id: freshProfile.id,
        email: freshProfile.email,
        full_name: freshProfile.full_name,
        role: freshProfile.role,
        plan: freshProfile.plan,
        subscription_type: freshProfile.subscription_type,
        subscription_status: freshProfile.subscription_status,
        avatar_url: freshProfile.avatar_url,
        updated_at: freshProfile.updated_at
      },
      message: "Profile refreshed successfully"
    });
  } catch (error: any) {
    console.error("[refresh-profile] Unexpected error:", error);
    return res.status(500).json({ 
      error: "Internal server error",
      details: error?.message || "Unknown error"
    });
  }
}
