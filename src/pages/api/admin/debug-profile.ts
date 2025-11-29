
import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: "Missing Supabase configuration" });
  }

  const userId = req.query.userId as string;
  if (!userId) {
    return res.status(400).json({ error: "Missing userId parameter" });
  }

  try {
    // Create admin client with service role key to bypass RLS
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // Fetch profile directly from database
    const { data: profile, error } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error) {
      return res.status(500).json({ 
        error: error.message,
        code: error.code 
      });
    }

    if (!profile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // Return profile data with timestamp
    return res.status(200).json({
      profile,
      timestamp: new Date().toISOString(),
      source: "database_direct_query"
    });
  } catch (error) {
    console.error("Debug profile error:", error);
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : "Unknown error" 
    });
  }
}
