import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Initialize Supabase admin client
    const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // Get user from session
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: "Missing authorization header" });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    console.log("[Refresh Profile API] Request from user:", user.email);

    // Get current profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (profileError) {
      console.error("[Refresh Profile API] Profile lookup error:", profileError);
      return res.status(404).json({ error: "Profile not found" });
    }

    // Force update the profile with a new timestamp to trigger cache invalidation
    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ 
        updated_at: new Date().toISOString()
      })
      .eq("id", user.id)
      .select()
      .single();

    if (updateError) {
      console.error("[Refresh Profile API] Update error:", updateError);
      return res.status(500).json({ error: "Failed to refresh profile" });
    }

    console.log("[Refresh Profile API] ✅ Profile refreshed successfully");

    return res.status(200).json({ 
      success: true,
      profile: updatedProfile
    });

  } catch (error: any) {
    console.error("[Refresh Profile API] Unexpected error:", error);
    return res.status(500).json({ 
      error: error.message || "Internal server error" 
    });
  }
}