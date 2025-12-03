
import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Get auth header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.substring(7);

    // Initialize Supabase clients
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      return res.status(500).json({ error: "Server configuration error" });
    }

    // Create client with user's token to get their auth info
    const supabaseUser = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    // Create admin client to update profiles table
    const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // Get user from auth
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();

    if (userError || !user) {
      return res.status(401).json({ 
        error: "Failed to get user",
        details: userError?.message 
      });
    }

    if (!user.email) {
      return res.status(400).json({
        error: "Auth user does not have an email address.",
      });
    }

    console.log("[Fix Profile ID] Auth user:", {
      id: user.id,
      email: user.email,
    });

    // Look up profile by email
    const { data: profileByEmail, error: emailError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("email", user.email)
      .maybeSingle();

    if (emailError) {
      console.error("[Fix Profile ID] Email lookup error:", emailError);
      return res.status(500).json({ 
        error: "Failed to look up profile by email",
        details: emailError.message 
      });
    }

    if (!profileByEmail) {
      return res.status(404).json({ 
        error: "No profile found for this email",
        email: user.email 
      });
    }

    console.log("[Fix Profile ID] Found profile:", {
      currentId: profileByEmail.id,
      email: profileByEmail.email,
      needsUpdate: profileByEmail.id !== user.id,
    });

    // Check if ID needs updating
    if (profileByEmail.id === user.id) {
      return res.status(200).json({
        ok: true,
        message: "Profile ID already matches auth user ID",
        profile: {
          id: profileByEmail.id,
          email: profileByEmail.email,
          fullName: profileByEmail.full_name,
          plan: profileByEmail.plan,
          role: profileByEmail.role,
        },
      });
    }

    // Update profile ID to match auth user ID
    console.log("[Fix Profile ID] Updating profile ID from", profileByEmail.id, "to", user.id);

    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ 
        id: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profileByEmail.id)
      .select()
      .single();

    if (updateError) {
      console.error("[Fix Profile ID] Update error:", updateError);
      return res.status(500).json({ 
        error: "Failed to update profile ID",
        details: updateError.message 
      });
    }

    console.log("[Fix Profile ID] ✅ Profile ID updated successfully");

    return res.status(200).json({
      ok: true,
      message: "Profile ID updated successfully",
      profile: {
        id: updatedProfile.id,
        email: updatedProfile.email,
        fullName: updatedProfile.full_name,
        plan: updatedProfile.plan,
        role: updatedProfile.role,
      },
    });

  } catch (error: any) {
    console.error("[Fix Profile ID API] Error:", error);
    return res.status(500).json({ 
      error: "Internal server error",
      details: error.message 
    });
  }
}
