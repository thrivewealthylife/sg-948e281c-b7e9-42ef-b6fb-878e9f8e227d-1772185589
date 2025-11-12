
    import type { NextApiRequest, NextApiResponse } from "next";
import { setSecurityHeaders, rateLimiter, requireMethod, getClientIp } from "@/lib/security";
import { sendWelcomeEmail } from "@/services/emailService";
import { createClient } from "@supabase/supabase-js";

const sentOnce = new Set<string>();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;

  // Preliminary rate limit by IP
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

  // Stronger per-user rate limit (hourly)
  if (!rateLimiter(req, res, { key: userId, max: 1, windowMs: 60 * 60 * 1000 })) return;

  // In-process idempotency (avoid duplicates per runtime)
  if (sentOnce.has(userId)) {
    res.status(200).json({ ok: true, skipped: true });
    return;
  }

  // Fetch name from profiles if available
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
    res.status(result.status).json({ error: result.error || "Failed to send email" });
    return;
  }

  sentOnce.add(userId);
  res.status(200).json({ ok: true });
}
  