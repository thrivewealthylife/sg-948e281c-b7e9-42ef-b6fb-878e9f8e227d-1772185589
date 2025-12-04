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
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { userId } = req.body as { userId?: string | null };

    if (!userId) {
      return res.status(400).json({ error: "Missing userId in request body" });
    }

    const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

    console.log("[Refresh Profile API] Request for userId:", userId);

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (profileError || !profile) {
      console.error("[Refresh Profile API] Profile lookup error:", profileError);
      return res.status(404).json({ error: "Profile not found" });
    }

    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single();

    if (updateError || !updatedProfile) {
      console.error("[Refresh Profile API] Update error:", updateError);
      return res.status(500).json({ error: "Failed to refresh profile" });
    }

    console.log("[Refresh Profile API] ✅ Profile refreshed successfully");

    return res.status(200).json({
      success: true,
      profile: updatedProfile,
    });
  } catch (error: any) {
    console.error("[Refresh Profile API] Unexpected error:", error);
    return res.status(500).json({
      error: error.message || "Internal server error",
    });
  }
}