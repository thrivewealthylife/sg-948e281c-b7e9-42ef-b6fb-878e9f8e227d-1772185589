import type { NextApiRequest, NextApiResponse } from "next";
import { setSecurityHeaders, rateLimiter, requireMethod, getClientIp } from "@/lib/security";
import { sendWelcomeEmail } from "@/services/emailService";
import { createClient } from "@supabase/supabase-js";

const sentOnce = new Set<string>();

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

  const user = userData.user;
  const userId = user.id;

  // If no email provider is configured, skip gracefully
  const providerEnv = (process.env.EMAIL_PROVIDER || "").toLowerCase();
  const hasResend = !!process.env.RESEND_API_KEY;
  const hasSendgrid = !!process.env.SENDGRID_API_KEY;
  const configured =
    providerEnv === "resend" ? hasResend :
    providerEnv === "sendgrid" ? hasSendgrid :
    (hasResend || hasSendgrid);

  if (!configured) {
    res.status(200).json({ ok: true, skipped: true, reason: "email_not_configured" });
    return;
  }

  if (!rateLimiter(req, res, { key: userId, max: 1, windowMs: 60 * 60 * 1000 })) return;

  if (sentOnce.has(userId)) {
    res.status(200).json({ ok: true, skipped: true });
    return;
  }

  let fullName: string | undefined = undefined;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();

  if (!profileError && profile?.full_name) {
    fullName = profile.full_name;
  } else if (user.email) {
    fullName = user.email.split("@")[0];
  }

  const idempotencyKey = `welcome-${userId}`;
  const result = await sendWelcomeEmail(user.email || "", fullName, idempotencyKey);

  if (!result.ok) {
    // If provider simply isn't configured, don't surface 5xx to UI
    if (result.status === 503) {
      res.status(200).json({ ok: true, skipped: true, reason: "email_not_configured" });
      return;
    }
    res.status(result.status).json({ error: result.error || "Failed to send email" });
    return;
  }

  sentOnce.add(userId);
  res.status(200).json({ ok: true });
}
