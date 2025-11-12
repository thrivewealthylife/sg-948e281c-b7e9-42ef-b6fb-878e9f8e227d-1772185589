
    import type { NextApiRequest, NextApiResponse } from "next";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
import { sendWelcomeEmail } from "@/services/emailService";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;
  if (!rateLimiter(req, res, { max: 10, windowMs: 60_000 })) return;

  const secret = req.headers["x-email-test-secret"] as string | undefined;
  if (!process.env.EMAIL_TEST_SECRET || !secret || secret !== process.env.EMAIL_TEST_SECRET) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { to, name } = (req.body || {}) as { to?: string; name?: string };
  if (!to) {
    res.status(400).json({ error: "Missing 'to' in body" });
    return;
  }

  const result = await sendWelcomeEmail(to, name, `test-${to}`);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error || "Failed to send email" });
    return;
  }

  res.status(200).json({ ok: true });
}
  