
import type { NextApiRequest, NextApiResponse } from "next";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
import { ninjaPipeService } from "@/services/ninjaPipeService";
import { createClient } from "@supabase/supabase-js";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;
  if (!rateLimiter(req, res, { max: 10, windowMs: 60_000 })) return;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const authHeader = (req.headers.authorization as string | undefined) || "";
  
  if (!supabaseUrl || !supabaseAnon || !authHeader) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseAnon, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  // Verify admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();

  const role = (profile as any)?.role?.toLowerCase() || "user";
  if (!["admin", "owner", "superadmin"].includes(role)) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const { name, email, phone, tags } = req.body as {
    name?: string;
    email?: string;
    phone?: string;
    tags?: string[];
  };

  if (!name || !email) {
    res.status(400).json({ error: "Name and email are required" });
    return;
  }

  // Check if NinjaPipe is configured
  if (!ninjaPipeService.isConfigured()) {
    res.status(503).json({ 
      error: "NinjaPipe not configured. Please set NINJAPIPE_API_KEY, NINJAPIPE_BASE_URL, and NINJAPIPE_PIPELINE_ID environment variables." 
    });
    return;
  }

  try {
    // Create test lead in NinjaPipe
    const result = await ninjaPipeService.createLead({
      email,
      name,
      phone,
      tags: [...(tags || []), "test-connection", "admin-test"],
      customFields: {
        source: "Admin Test Connection",
        test_timestamp: new Date().toISOString(),
        admin_user_id: userData.user.id
      }
    });

    if (!result.ok) {
      res.status(result.status).json({ 
        error: result.error || "Failed to create test lead",
        details: result.data 
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Test lead created successfully",
      leadId: result.leadId,
      data: result.data
    });
  } catch (error) {
    console.error("[NinjaPipe Test] Error:", error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : "Internal server error" 
    });
  }
}
