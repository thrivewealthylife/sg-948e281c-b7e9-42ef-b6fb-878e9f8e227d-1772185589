
import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
import { createClient } from "@supabase/supabase-js";
import { envStripeSecretKey } from "@/lib/env";

type ApiResponse = { ok: true; url: string } | { ok: false; error: string; code?: string };

function getBaseUrl(req: NextApiRequest): string {
  const origin =
    (req.headers.origin as string | undefined) ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_VERCEL_URL ||
    "http://localhost:3000";
  const url = origin.startsWith("http") ? origin : `https://${origin}`;
  return url.replace(/\/$/, "");
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, operationName: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${operationName} timeout after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;
  if (!rateLimiter(req, res, { max: 30, windowMs: 60_000 })) return;

  const body = req.body as {
    planType?: "premium" | "lifetime";
    priceId?: string;
    successUrl?: string;
    cancelUrl?: string;
    testMode?: boolean;
    couponCode?: string;
    userId?: string; // Fallback user ID from request body
  };

  const useTestMode = body.testMode === true;

  const secretKey = useTestMode ? process.env.STRIPE_TEST_SECRET_KEY : envStripeSecretKey();

  if (!secretKey) {
    console.error("[Checkout] Stripe secret key not configured");
    res.status(501).json({
      ok: false,
      error: `Stripe ${useTestMode ? "Test" : "Live"} Mode is not configured. Please contact support.`,
      code: "stripe_not_configured",
    });
    return;
  }

  const stripe = new Stripe(secretKey, { apiVersion: "2024-11-20.acacia" as any });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const authHeader = (req.headers.authorization as string | undefined) || "";

  console.log("[Checkout] Request details:", {
    hasSupabaseUrl: !!supabaseUrl,
    hasSupabaseAnon: !!supabaseAnon,
    hasAuthHeader: !!authHeader,
    hasFallbackUserId: !!body.userId,
    authHeaderPrefix: authHeader.substring(0, 20),
  });

  if (!supabaseUrl || !supabaseAnon) {
    console.error("[Checkout] Supabase configuration missing");
    res.status(500).json({ 
      ok: false, 
      error: "Server configuration error. Please contact support.", 
      code: "server_config_error" 
    });
    return;
  }

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    console.error("[Checkout] Missing or invalid authorization header");
    res.status(401).json({ 
      ok: false, 
      error: "Authentication required. Please refresh the page and sign in again.", 
      code: "missing_auth" 
    });
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseAnon, {
    global: { headers: { Authorization: authHeader } },
  });

  let userId: string;
  let userEmail: string | undefined;

  try {
    console.log("[Checkout] Retrieving user from Supabase...");
    const { data: userData, error: userError } = await withTimeout(
      supabase.auth.getUser(),
      5000,
      "User authentication"
    );

    if (userError || !userData?.user) {
      console.error("[Checkout] Supabase auth failed:", {
        error: userError?.message,
        status: userError?.status,
        hasFallbackUserId: !!body.userId,
      });

      // Try fallback user ID from request body
      if (body.userId) {
        console.log("[Checkout] Using fallback user ID from request body:", body.userId);
        userId = body.userId;
        userEmail = undefined;
      } else {
        res.status(401).json({ 
          ok: false, 
          error: "Session expired. Please refresh the page and sign in again.", 
          code: "auth_failed" 
        });
        return;
      }
    } else {
      userId = userData.user.id;
      userEmail = userData.user.email;
      console.log("[Checkout] User authenticated successfully:", userId);
    }
  } catch (authError: any) {
    console.error("[Checkout] Auth timeout or error:", authError);
    
    // Try fallback user ID from request body
    if (body.userId) {
      console.log("[Checkout] Using fallback user ID after auth timeout:", body.userId);
      userId = body.userId;
      userEmail = undefined;
    } else {
      res.status(401).json({ 
        ok: false, 
        error: "Authentication timeout. Please refresh the page and try again.", 
        code: "auth_timeout" 
      });
      return;
    }
  }

  // Verify we have a user ID before proceeding
  if (!userId) {
    console.error("[Checkout] No user ID available");
    res.status(401).json({ 
      ok: false, 
      error: "Unable to identify user. Please sign in again.", 
      code: "no_user_id" 
    });
    return;
  }

  console.log("[Checkout] Proceeding with user ID:", userId);

  let priceId = body.priceId || "";
  let mode: "subscription" | "payment" = "payment";

  if (!priceId && body.planType) {
    const { data: plan, error } = await supabase
      .from("pricing_plans")
      .select("stripe_price_id, plan_type, billing_interval")
      .eq("plan_type", body.planType)
      .maybeSingle();

    if (error) {
      console.error("[Checkout] Pricing plan lookup failed:", error);
      res.status(500).json({ ok: false, error: error.message, code: "pricing_lookup_failed" });
      return;
    }

    if (!plan?.stripe_price_id) {
      console.error("[Checkout] No Stripe price ID found for plan:", body.planType);
      res
        .status(400)
        .json({ ok: false, error: "Stripe price ID not set for plan", code: "missing_stripe_price_id" });
      return;
    }

    priceId = plan.stripe_price_id;
    mode = plan.billing_interval === "one_time" ? "payment" : "subscription";
  } else if (priceId) {
    try {
      console.log(`[Checkout] Retrieving price from Stripe: ${priceId}`);

      const stripePrice = await withTimeout(
        stripe.prices.retrieve(priceId),
        5000,
        "Price retrieval"
      );

      mode = stripePrice.type === "recurring" ? "subscription" : "payment";

      console.log(`[Checkout] Auto-detected mode for ${priceId}: ${mode} (type: ${stripePrice.type})`);
    } catch (priceError: any) {
      console.error("[Checkout] Stripe price lookup failed:", priceError);

      if (priceError.message?.includes("timeout")) {
        console.warn("[Checkout] Stripe API timeout - using fallback mode detection");

        mode =
          priceId.toLowerCase().includes("lifetime") || priceId.toLowerCase().includes("onetime")
            ? "payment"
            : "subscription";

        console.log(`[Checkout] Fallback mode selected: ${mode}`);
      } else {
        res.status(400).json({
          ok: false,
          error: `Invalid Stripe Price ID: ${priceId}. Please check your Stripe dashboard.`,
          code: "invalid_price_id",
        });
        return;
      }
    }
  } else {
    console.error("[Checkout] No priceId or planType provided");
    res.status(400).json({ ok: false, error: "Must provide planType or priceId", code: "bad_request" });
    return;
  }

  const baseUrl = getBaseUrl(req);
  const successUrl = body.successUrl || `${baseUrl}/thank-you`;
  const cancelUrl = body.cancelUrl || `${baseUrl}/pricing`;

  try {
    console.log(`[Checkout] Creating Stripe session for user ${userId} with mode: ${mode}`);

    const discounts: Stripe.Checkout.SessionCreateParams.Discount[] = [];

    if (body.couponCode?.trim()) {
      try {
        console.log(`[Checkout] Validating coupon: ${body.couponCode}`);

        const promoList = await withTimeout(
          stripe.promotionCodes.list(
            {
              code: body.couponCode.trim(),
              active: true,
              limit: 1,
            },
            { timeout: 5000 }
          ),
          8000,
          "Coupon validation"
        );

        const promo = promoList.data[0];
        if (promo?.id) {
          console.log(`[Checkout] Valid coupon found: ${promo.id}`);
          discounts.push({ promotion_code: promo.id });
        } else {
          console.warn(`[Checkout] Invalid coupon code: ${body.couponCode}`);
          return res.status(400).json({
            ok: false,
            error: "Invalid or inactive coupon code.",
            code: "invalid_coupon",
          });
        }
      } catch (couponError: any) {
        console.error("[Checkout] Coupon lookup failed:", couponError);

        if (couponError.message?.includes("timeout")) {
          return res.status(408).json({
            ok: false,
            error: "Coupon validation timed out. Please try again or proceed without coupon.",
            code: "coupon_timeout",
          });
        }

        return res.status(400).json({
          ok: false,
          error: "Unable to validate coupon code. Please try again or remove it.",
          code: "coupon_lookup_failed",
        });
      }
    }

    console.log(`[Checkout] Creating session with ${discounts.length ? "coupon" : "no coupon"} for user ${userId}`);

    // Determine the plan type from the priceId lookup
    let planType: "premium" | "lifetime" | undefined;
    
    if (body.planType) {
      planType = body.planType;
    } else if (priceId) {
      // Look up the plan type from the database based on the price ID
      const { data: planData } = await supabase
        .from("pricing_plans")
        .select("plan_type")
        .eq("stripe_price_id", priceId)
        .maybeSingle();
      
      planType = planData?.plan_type as "premium" | "lifetime" | undefined;
      
      console.log(`[Checkout] Determined plan type from price ID: ${planType || "unknown"}`);
    }

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode,
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: userId,
      customer_email: userEmail,
      metadata: {
        supabase_user_id: userId,
        user_id: userId, // CRITICAL: Add this for webhook compatibility
        user_email: userEmail || "",
        plan: planType || "premium", // CRITICAL: Add plan for webhook
        price_id: priceId, // For debugging
      },
      ...(mode === "subscription"
        ? { 
            subscription_data: { 
              metadata: { 
                supabase_user_id: userId,
                user_id: userId, // CRITICAL: Add this for webhook compatibility
                user_email: userEmail || "",
                plan: planType || "premium", // CRITICAL: Add plan for webhook
              } 
            } 
          }
        : { 
            payment_intent_data: { 
              metadata: { 
                supabase_user_id: userId,
                user_id: userId, // CRITICAL: Add this for webhook compatibility
                user_email: userEmail || "",
                plan: planType || "premium", // CRITICAL: Add plan for webhook
              } 
            } 
          }),
    };

    if (discounts.length > 0) {
      sessionParams.discounts = discounts;
    }

    const session = await withTimeout(
      stripe.checkout.sessions.create(sessionParams),
      10000,
      "Session creation"
    );

    if (!session.url) {
      console.error("[Checkout] No URL returned from Stripe");
      res.status(500).json({ ok: false, error: "No checkout URL returned", code: "stripe_error" });
      return;
    }

    console.log(`[Checkout] Session created successfully: ${session.id} for user ${userId}`);
    res.status(200).json({ ok: true, url: session.url });
  } catch (e: any) {
    console.error("[Checkout] Stripe session creation failed:", e);

    let errorMessage = e?.message || "Stripe error";
    let errorCode = "stripe_error";
    let statusCode = 500;

    if (errorMessage.includes("timeout")) {
      errorMessage = "Checkout request timed out. Please try again.";
      errorCode = "timeout";
      statusCode = 408;
    } else if (errorMessage.includes("No such price") || errorMessage.includes("prod_")) {
      errorMessage = `Invalid Stripe Price ID: '${priceId}'. This appears to be a Product ID (prod_...) instead of a Price ID (price_...). Please update your Stripe Price ID in the Admin Dashboard → Billing tab with the correct Price ID from your Stripe Dashboard.`;
      errorCode = "invalid_price_id";
      statusCode = 400;
    } else if (errorMessage.includes("payment") && errorMessage.includes("recurring")) {
      errorMessage = "Payment configuration error. Please try again or contact support.";
      errorCode = "mode_mismatch";
      statusCode = 400;
    }

    res.status(statusCode).json({ ok: false, error: errorMessage, code: errorCode });
  }
}
