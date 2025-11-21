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

// CRITICAL FIX: Add timeout wrapper for Stripe API calls
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
    )
  ]);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;
  if (!rateLimiter(req, res, { max: 30, windowMs: 60_000 })) return;

  const body = req.body as { planType?: "premium" | "lifetime"; priceId?: string; successUrl?: string; cancelUrl?: string; testMode?: boolean };
  const useTestMode = body.testMode === true;

  const secretKey = useTestMode 
    ? process.env.STRIPE_TEST_SECRET_KEY
    : envStripeSecretKey();

  if (!secretKey) {
    res.status(501).json({ 
      ok: false, 
      error: `Stripe ${useTestMode ? 'Test' : 'Live'} Mode is not configured. Set ${useTestMode ? 'STRIPE_TEST_SECRET_KEY' : 'STRIPE_SECRET_KEY'}.`, 
      code: "stripe_not_configured" 
    });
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

  let priceId = body.priceId || "";
  let mode: "subscription" | "payment" = "payment";

  // Lookup price from database first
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
    // CRITICAL FIX: Add timeout and improved error handling for Stripe API call
    try {
      console.log(`[Checkout] Retrieving price from Stripe: ${priceId}`);
      
      // Add 5-second timeout to prevent hanging
      const stripePrice = await withTimeout(
        stripe.prices.retrieve(priceId),
        5000 // 5 second timeout
      );
      
      // Recurring prices (subscriptions) need subscription mode
      // One-time prices need payment mode
      mode = stripePrice.type === "recurring" ? "subscription" : "payment";
      
      console.log(`[Checkout] Auto-detected mode for ${priceId}: ${mode} (type: ${stripePrice.type})`);
    } catch (priceError: any) {
      console.error("[Checkout] Stripe price lookup failed:", priceError);
      
      // FALLBACK: Use intelligent defaults based on price ID format
      // Stripe recurring prices typically follow: price_xxx_recurring
      // One-time prices: price_xxx
      if (priceError.message === 'Request timeout') {
        console.warn("[Checkout] Stripe API timeout - using fallback mode detection");
        
        // Fallback: Guess mode from price ID pattern or default to subscription
        mode = priceId.toLowerCase().includes('lifetime') || priceId.toLowerCase().includes('onetime') 
          ? "payment" 
          : "subscription";
        
        console.log(`[Checkout] Fallback mode selected: ${mode}`);
      } else {
        // Invalid price ID - return error to user
        res.status(400).json({ 
          ok: false, 
          error: `Invalid Stripe Price ID: ${priceId}. Please check your Stripe dashboard.`,
          code: "invalid_price_id" 
        });
        return;
      }
    }
  } else {
    res.status(400).json({ ok: false, error: "Must provide planType or priceId", code: "bad_request" });
    return;
  }

  const baseUrl = getBaseUrl(req);
  const successUrl = body.successUrl || `${baseUrl}/settings?billing=success`;
  const cancelUrl = body.cancelUrl || `${baseUrl}/settings?billing=cancel`;

  try {
    console.log(`[Checkout] Creating Stripe session with mode: ${mode}`);
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode,
      success_url: `${baseUrl}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/pricing`,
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

    console.log(`[Checkout] Session created successfully: ${session.id}`);
    res.status(200).json({ ok: true, url: session.url });
  } catch (e: any) {
    // Enhanced error handling for common Stripe issues
    console.error("[Checkout] Stripe session creation failed:", e);
    
    let errorMessage = e?.message || "Stripe error";
    let errorCode = "stripe_error";
    
    // Detect invalid price ID errors
    if (errorMessage.includes("No such price") || errorMessage.includes("prod_")) {
      errorMessage = `Invalid Stripe Price ID: '${priceId}'. This appears to be a Product ID (prod_...) instead of a Price ID (price_...). Please update your Stripe Price ID in the Admin Dashboard → Billing tab with the correct Price ID from your Stripe Dashboard.`;
      errorCode = "invalid_price_id";
    } else if (errorMessage.includes("payment") && errorMessage.includes("recurring")) {
      // This shouldn't happen anymore, but keep as safety net
      errorMessage = "Payment configuration error. Please try again or contact support.";
      errorCode = "mode_mismatch";
    }
    
    res.status(500).json({ ok: false, error: errorMessage, code: errorCode });
  }
}