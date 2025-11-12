import type { NextApiRequest, NextApiResponse } from "next";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
import { ninjaPipeService } from "@/services/ninjaPipeService";
import { createClient } from "@supabase/supabase-js";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;
  if (!rateLimiter(req, res, { max: 20, windowMs: 60_000 })) return;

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

  const { userId, email, name, phone, goals, focusArea, preferences } = (req.body || {}) as {
    userId?: string;
    email?: string;
    name?: string;
    phone?: string;
    goals?: string[];
    focusArea?: string;
    preferences?: Record<string, unknown>;
  };

  if (!userId || userId !== userData.user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  // If NinjaPipe is not configured, skip gracefully
  if (!ninjaPipeService.isConfigured()) {
    res.status(200).json({ ok: true, skipped: true, reason: "ninjapipe_not_configured" });
    return;
  }

  // Try to read current lead id from profile
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("crm_lead_id")
    .eq("id", userId)
    .maybeSingle();

  let leadId = (profile as any)?.crm_lead_id as string | undefined;

  // Create lead if missing
  if (!leadId) {
    const create = await ninjaPipeService.createLead({
      email: email || userData.user.email || "",
      name: name || (userData.user.email ? userData.user.email.split("@")[0] : "User"),
      phone,
      tags: ["new_user", "app_registration"],
      customFields: {
        user_id: userId,
        goals: Array.isArray(goals) ? goals : undefined,
        focus_area: focusArea,
        preferences,
        registration_date: new Date().toISOString(),
        source: "web_app",
      },
    });

    if (!create.ok) {
      res.status(502).json({ ok: false, error: create.error || "Failed to create lead" });
      return;
    }

    leadId = create.leadId;

    if (leadId) {
      await supabase
        .from("profiles")
        .update({ crm_lead_id: leadId })
        .eq("id", userId);
    }

    // Log sync
    await supabase.from("crm_sync_log").insert({
      user_id: userId,
      sync_type: "user_registration",
      sync_data: {
        email,
        name,
        phone,
        goals,
        focusArea,
        preferences,
        created_lead: true
      } as any,
      status: "success",
      synced_at: new Date().toISOString(),
    });
  } else {
    // Update existing lead with latest metadata
    await ninjaPipeService.updateLead(leadId, {
      customFields: {
        goals: Array.isArray(goals) ? goals : undefined,
        focus_area: focusArea,
        preferences,
        last_update: new Date().toISOString(),
      },
      tags: ["engaged"],
    });

    await supabase.from("crm_sync_log").insert({
      user_id: userId,
      sync_type: "user_registration_update",
      sync_data: {
        goals,
        focusArea,
        preferences
      } as any,
      status: "success",
      synced_at: new Date().toISOString(),
    });
  }

  res.status(200).json({ ok: true, leadId });
}