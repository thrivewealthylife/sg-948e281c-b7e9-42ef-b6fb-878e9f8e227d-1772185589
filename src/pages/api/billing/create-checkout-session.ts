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
  const body = req.body as { planType?: "premium" | "lifetime"; priceId?: string; successUrl?: string; cancelUrl?: string };

  let priceId = body.priceId || "";
  let mode: "subscription" | "payment" = "payment";

  // CRITICAL FIX: Automatically detect price type from Stripe API
  // This prevents "payment mode with recurring price" errors
  if (!priceId && body.planType) {
    const { data: plan, error } = await supabase
      .from("pricing_plans")
      .select("stripe_price_id, plan_type, billing_interval")
      .eq("plan_type", body.planType)
      .maybeSingle();

    if (error) {
      res.status(500).json({ ok: false, error: error.message, code: "pricing_lookup_failed" });
      return;
    }

    if (!plan?.stripe_price_id) {
      res.status(400).json({ ok: false, error: "Stripe price ID not set for plan", code: "missing_stripe_price_id" });
      return;
    }

    priceId = plan.stripe_price_id;
    mode = plan.billing_interval === "one_time" ? "payment" : "subscription";
  } else if (priceId) {
    // FIXED: Query Stripe API to determine the correct mode automatically
    try {
      const stripePrice = await stripe.prices.retrieve(priceId);
      
      // Recurring prices (subscriptions) need subscription mode
      // One-time prices need payment mode
      mode = stripePrice.type === "recurring" ? "subscription" : "payment";
      
      console.log(`[Checkout] Auto-detected mode for ${priceId}: ${mode} (type: ${stripePrice.type})`);
    } catch (priceError: any) {
      console.error("[Checkout] Failed to retrieve price from Stripe:", priceError);
      res.status(400).json({ 
        ok: false, 
        error: `Invalid Stripe Price ID: ${priceId}. Please check your Stripe dashboard.`,
        code: "invalid_price_id" 
      });
      return;
    }
  } else {
    res.status(400).json({ ok: false, error: "Must provide planType or priceId", code: "bad_request" });
    return;
  }

  const baseUrl = getBaseUrl(req);
  const successUrl = body.successUrl || `${baseUrl}/settings?billing=success`;
  const cancelUrl = body.cancelUrl || `${baseUrl}/settings?billing=cancel`;

  try {
    const session = await stripe.checkout.sessions.create({
      mode,
      customer_email: user.email || undefined,
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true,
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: user.id,
      metadata: {
        supabase_user_id: user.id
      },
      ...(mode === "subscription"
        ? { subscription_data: { metadata: { supabase_user_id: user.id } } }
        : { payment_intent_data: { metadata: { supabase_user_id: user.id } } })
    });

    if (!session.url) {
      res.status(500).json({ ok: false, error: "No checkout URL returned", code: "stripe_error" });
      return;
    }

    res.status(200).json({ ok: true, url: session.url });
  } catch (e: any) {
    // Enhanced error handling for common Stripe issues
    let errorMessage = e?.message || "Stripe error";
    let errorCode = "stripe_error";
    
    // Detect invalid price ID errors
    if (errorMessage.includes("No such price") || errorMessage.includes("prod_")) {
      errorMessage = `Invalid Stripe Price ID: '${priceId}'. This appears to be a Product ID (prod_...) instead of a Price ID (price_...). Please update your Stripe Price ID in the Admin Dashboard → Billing tab with the correct Price ID from your Stripe Dashboard.`;
      errorCode = "invalid_price_id";
    }
    
    res.status(500).json({ ok: false, error: errorMessage, code: errorCode });
  }
}