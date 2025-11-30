import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { profileService } from "@/services/profileService";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { session } = await supabase.auth.getSession();
    if (!session?.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const userId = session.user.id;

    console.log("[API Refresh] Forcing profile refresh for user:", userId);
    
    // Correctly call the forceRefreshProfile method
    const freshProfile = await profileService.forceRefreshProfile(userId);

    if (!freshProfile) {
      return res.status(404).json({ error: "Profile not found after refresh" });
    }

    res.status(200).json({
      message: "Profile cache cleared and data refreshed successfully.",
      profile: {
        id: freshProfile.id,
        email: freshProfile.email,
        full_name: freshProfile.full_name,
        plan: freshProfile.plan,
        role: freshProfile.role,
        subscription_type: freshProfile.subscription_type,
        subscription_status: freshProfile.subscription_status,
      },
    });
  } catch (error: any) {
    console.error("[API Refresh] Error refreshing profile:", error);
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
}
