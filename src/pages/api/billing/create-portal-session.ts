
    import type { NextApiRequest, NextApiResponse } from "next";
    import Stripe from "stripe";
    import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
    import { createClient } from "@supabase/supabase-js";
    import { envStripeSecretKey } from "@/lib/env";

    type ApiResponse = { ok: true; url: string } | { ok: false; error: string; code?: string };

    function getBaseUrl(req: NextApiRequest): string {
      const origin = (req.headers.origin as string | undefined) || process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_VERCEL_URL || "http://localhost:3000";
      const url = origin.startsWith("http") ? origin : `https://${origin}`;
      return url.replace(/\/$/, "");
    }

    export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
      setSecurityHeaders(res);
      if (!requireMethod(req, res, ["POST"])) return;
      if (!rateLimiter(req, res, { max: 30, windowMs: 60_000 })) return;

      const secretKey = envStripeSecretKey();
      if (!secretKey) {
        res.status(501).json({ ok: false, error: "Stripe is not configured. Set STRIPE_SECRET_KEY.", code: "stripe_not_configured" });
        return;
      }

      const stripe = new Stripe(secretKey, { apiVersion: "2024-11-20.acacia" as any });

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const authHeader = (req.headers.authorization as string | undefined) || "";

      if (!supabaseUrl || !supabaseAnon || !authHeader) {
        res.status(401).json({ ok: false, error: "Unauthorized", code: "unauthorized" });
        return;
      }

      const supabase = createClient(supabaseUrl, supabaseAnon, {
        global: { headers: { Authorization: authHeader } }
      });

      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) {
        res.status(401).json({ ok: false, error: "Unauthorized", code: "unauthorized" });
        return;
      }

      const user = userData.user;
      if (!user.email) {
        res.status(400).json({ ok: false, error: "User email required for portal", code: "email_required" });
        return;
      }

      try {
        // Try to find an existing Stripe customer by email
        const list = await stripe.customers.list({ email: user.email, limit: 1 });
        const customer = list.data[0];
        if (!customer) {
          res.status(404).json({ ok: false, error: "No Stripe customer found. Create a subscription first.", code: "customer_not_found" });
          return;
        }

        const baseUrl = getBaseUrl(req);
        const session = await stripe.billingPortal.sessions.create({
          customer: customer.id,
          return_url: `${baseUrl}/settings?billing=portal-return`
        });

        res.status(200).json({ ok: true, url: session.url });
      } catch (e: any) {
        res.status(500).json({ ok: false, error: e?.message || "Stripe error", code: "stripe_error" });
      }
    }
  