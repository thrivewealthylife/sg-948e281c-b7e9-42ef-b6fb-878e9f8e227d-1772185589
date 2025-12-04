import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type ApiResponse = { ok: true; url: string; sessionId: string } | { ok: false; error: string; code?: string };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed", code: "method_not_allowed" });
  }

  try {
    const { planType, priceId, successUrl, cancelUrl, promotionCodeId, userId, testMode, billingInterval } = req.body;

    console.log("[Checkout API] Request received:", {
      planType,
      priceId,
      billingInterval,
      hasUserId: !!userId,
      userId: userId, // Log the actual userId for debugging
      hasPromotionCode: !!promotionCodeId,
      testMode,
    });

    // CRITICAL: Require either planType or priceId
    if (!planType && !priceId) {
      return res.status(400).json({ 
        ok: false, 
        error: "Either planType or priceId is required",
        code: "missing_plan_info"
      });
    }

    // CRITICAL: Require userId to be passed from client
    if (!userId) {
      console.error("[Checkout API] Missing userId in request body");
      return res.status(400).json({
        ok: false,
        error: "User ID is required for checkout",
        code: "missing_user_id"
      });
    }

    // Initialize Supabase with service role for admin operations
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("[Checkout API] Supabase not configured");
      return res.status(500).json({
        ok: false,
        error: "Server configuration error",
        code: "supabase_not_configured"
      });
    }

    const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // CRITICAL: Add detailed logging for profile lookup
    console.log("[Checkout API] Looking up profile for user:", userId);
    
    // Get user profile for customer info
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("email, stripe_customer_id, full_name")
      .eq("id", userId)
      .single();

    console.log("[Checkout API] Profile lookup result:", {
      found: !!profile,
      email: profile?.email,
      hasStripeCustomer: !!profile?.stripe_customer_id,
      error: profileError ? {
        message: profileError.message,
        code: profileError.code,
        details: profileError.details,
      } : null,
    });

    if (profileError || !profile) {
      console.error("[Checkout API] Profile not found or error:", {
        userId,
        error: profileError,
      });
      return res.status(404).json({
        ok: false,
        error: "User profile not found. Please try refreshing the page or contact support.",
        code: "profile_not_found"
      });
    }

    // Initialize Stripe with correct keys based on mode
    const stripeSecretKey = testMode 
      ? process.env.STRIPE_TEST_SECRET_KEY 
      : process.env.STRIPE_SECRET_KEY;

    if (!stripeSecretKey) {
      console.error("[Checkout API] Stripe not configured for mode:", testMode ? "test" : "live");
      return res.status(500).json({
        ok: false,
        error: `Stripe ${testMode ? "test" : "live"} keys not configured. Add ${testMode ? "STRIPE_TEST_SECRET_KEY" : "STRIPE_SECRET_KEY"} in environment settings.`,
        code: "stripe_not_configured"
      });
    }

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2024-11-20.acacia" as any,
    });

    let plan;

    if (billingInterval === "one_time") {
      const { data: lifetimePlan, error: lifetimeError } = await supabaseAdmin
        .from("pricing_plans")
        .select("*")
        .eq("plan_type", "lifetime")
        .eq("billing_interval", "one_time")
        .eq("is_active", true)
        .single();
      
      if (lifetimeError || !lifetimePlan) {
        console.error(`[API] 🚫 Lifetime plan lookup failed (lifetime/one_time):`, lifetimeError);
        return res.status(500).json({ ok: false, error: "No active lifetime plan configured for one_time billing" });
      }
      plan = lifetimePlan;
    } else {
      // Logic for recurring plans (monthly, yearly)
      const { data: recurringPlan, error: recurringError } = await supabaseAdmin
        .from("pricing_plans")
        .select("*")
        .eq("plan_type", "premium")
        .eq("billing_interval", billingInterval)
        .eq("is_active", true)
        .single();
        
      if (recurringError || !recurringPlan) {
        console.error(`[API] 🚫 Recurring plan lookup failed (${billingInterval}):`, recurringError);
        return res.status(500).json({ ok: false, error: `No active premium plan configured for ${billingInterval} billing` });
      }
      plan = recurringPlan;
    }

    if (!plan.stripe_price_id) {
      return res.status(500).json({ ok: false, error: "Plan is not configured with a Stripe Price ID." });
    }
    
    // Determine the base URL for success/cancel redirects
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const finalSuccessUrl = successUrl || `${baseUrl}/thank-you?session_id={CHECKOUT_SESSION_ID}`;
    const finalCancelUrl = cancelUrl || `${baseUrl}/pricing`;

    // Create or retrieve Stripe customer
    let customerId = profile.stripe_customer_id;
    
    if (!customerId) {
      console.log("[Checkout API] Creating new Stripe customer");
      const customer = await stripe.customers.create({
        email: profile.email || undefined,
        name: profile.full_name || undefined,
        metadata: {
          supabase_user_id: userId,
        },
      });
      customerId = customer.id;
      
      // Update profile with Stripe customer ID
      await supabaseAdmin
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", userId);
      
      console.log("[Checkout API] Created Stripe customer:", customerId);
    }

    // Create checkout session with user metadata
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      customer: customerId,
      client_reference_id: userId,
      mode: plan.billing_interval === "one_time" ? "payment" : "subscription",
      line_items: [
        {
          price: plan.stripe_price_id,
          quantity: 1,
        },
      ],
      success_url: finalSuccessUrl,
      cancel_url: finalCancelUrl,
      metadata: {
        user_id: userId, // CRITICAL: Pass user_id in metadata
        plan: plan.plan_type === "lifetime" ? "lifetime" : "premium", // CRITICAL: Pass plan type
        billing_interval: plan.billing_interval || "month",
      },
      // Use promotion code ID if provided
      ...(promotionCodeId && { 
        discounts: [{ promotion_code: promotionCodeId }] 
      }),
    };

    console.log("[Checkout API] Creating session with params:", {
      mode: sessionParams.mode,
      customer: customerId,
      client_reference_id: userId,
      metadata: sessionParams.metadata,
      hasDiscount: !!promotionCodeId,
    });

    const session = await stripe.checkout.sessions.create(sessionParams);

    if (!session.url) {
      console.error("[Checkout API] Stripe session created without a URL", { sessionId: session.id });
      return res.status(500).json({ ok: false, error: "Failed to create a checkout URL. Please try again." });
    }

    console.log("[Checkout API] ✅ Checkout session created:", {
      sessionId: session.id,
      url: session.url?.substring(0, 50) + "...",
      metadata: session.metadata,
    });

    // Respond with the session URL
    res.status(200).json({ ok: true, url: session.url, sessionId: session.id });

  } catch (error: any) {
    console.error("[Checkout API] Error:", error.message);
    res.status(500).json({
      ok: false,
      error: error.message,
      code: error.code || "internal_server_error",
    });
  }
}
