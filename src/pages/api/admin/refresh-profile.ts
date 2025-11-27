
import { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Fetch fresh profile data directly from database
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("[API] Error fetching profile:", error);
      return res.status(500).json({ error: error.message });
    }

    if (!profile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    return res.status(200).json({ 
      success: true, 
      profile,
      message: "Profile refreshed successfully"
    });
  } catch (error: any) {
    console.error("[API] Error refreshing profile:", error);
    return res.status(500).json({ error: error.message || "Failed to refresh profile" });
  }
}
