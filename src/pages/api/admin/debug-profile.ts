
import { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

/**
 * Debug endpoint to show raw profile data from database
 * Helps diagnose profile caching issues
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { userId } = req.query;

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "Valid userId query parameter required" });
    }

    // Fetch profile directly from database with timestamp to prevent caching
    const timestamp = Date.now();
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("[Debug API] Database error:", error);
      return res.status(500).json({ 
        error: error.message,
        timestamp,
        source: "database_error"
      });
    }

    if (!profile) {
      return res.status(404).json({ 
        error: "Profile not found",
        timestamp,
        source: "not_found"
      });
    }

    // Return full profile data for debugging
    return res.status(200).json({ 
      success: true,
      timestamp,
      source: "database",
      profile: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
        plan: profile.plan,
        subscription_type: profile.subscription_type,
        subscription_status: profile.subscription_status,
        created_at: profile.created_at,
        updated_at: profile.updated_at,
      },
      message: "Direct database fetch successful"
    });
  } catch (error: any) {
    console.error("[Debug API] Unexpected error:", error);
    return res.status(500).json({ 
      error: error.message || "Unexpected error",
      timestamp: Date.now(),
      source: "exception"
    });
  }
}
