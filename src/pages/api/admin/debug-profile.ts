import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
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

    // Create admin client to query profiles table
    const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // Get user from auth
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();

    if (userError || !user) {
      return res.status(401).json({ 
        error: "Failed to get user",
        details: userError?.message 
      });
    }

    // Look up profile by UUID
    const { data: profileById, error: profileByIdError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    // Look up profile by email
    let profileByEmail = null;
    let profileByEmailError: any = null;

    if (user.email) {
      const { data, error } = await supabaseAdmin
        .from("profiles")
        .select("*")
        .eq("email", user.email)
        .maybeSingle();
      profileByEmail = data;
      profileByEmailError = error;
    }

    // Return diagnostic information
    return res.status(200).json({
      auth: {
        userId: user.id,
        email: user.email,
        emailConfirmed: user.email_confirmed_at ? true : false,
        createdAt: user.created_at,
      },
      profileById: {
        found: !!profileById,
        error: profileByIdError?.message || null,
        data: profileById ? {
          id: profileById.id,
          email: profileById.email,
          fullName: profileById.full_name,
          role: profileById.role,
          plan: profileById.plan,
          subscriptionStatus: profileById.subscription_status,
        } : null,
      },
      profileByEmail: {
        found: !!profileByEmail,
        error: profileByEmailError?.message || null,
        data: profileByEmail ? {
          id: profileByEmail.id,
          email: profileByEmail.email,
          fullName: profileByEmail.full_name,
          role: profileByEmail.role,
          plan: profileByEmail.plan,
          subscriptionStatus: profileByEmail.subscription_status,
        } : null,
      },
      diagnosis: {
        hasProfile: !!profileById || !!profileByEmail,
        idMismatch: profileByEmail && profileByEmail.id !== user.id,
        needsRepair: profileByEmail && profileByEmail.id !== user.id,
        issue: !profileById && !profileByEmail 
          ? "NO_PROFILE_EXISTS" 
          : profileByEmail && profileByEmail.id !== user.id
          ? "ID_MISMATCH"
          : "PROFILE_OK",
      },
    });

  } catch (error: any) {
    console.error("[Debug Profile API] Error:", error);
    return res.status(500).json({ 
      error: "Internal server error",
      details: error.message 
    });
  }
}
