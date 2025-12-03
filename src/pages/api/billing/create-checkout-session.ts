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
    const { planType, priceId, successUrl, cancelUrl, couponCode, userId, testMode, billingInterval } = req.body;

    console.log("[Checkout API] Request received:", {
      planType,
      priceId,
      billingInterval,
      hasUserId: !!userId,
      userId: userId, // Log the actual userId for debugging
      hasCoupon: !!couponCode,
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

    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // CRITICAL: Add detailed logging for profile lookup
    console.log("[Checkout API] Looking up profile for user:", userId);
    
    // Get user profile for customer info
    const { data: profile, error: profileError } = await supabase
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

    // Get pricing plan from database
    let pricingPlan;
    let finalPriceId: string | null = null;

    if (priceId) {
      // Direct price ID provided (backward compatibility)
      const { data, error } = await supabase
        .from("pricing_plans")
        .select("*")
        .eq("stripe_price_id", priceId)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        console.error("[Checkout API] Price not found:", priceId);
        return res.status(404).json({
          ok: false,
          error: "Invalid price ID",
          code: "invalid_price_id"
        });
      }
      pricingPlan = data;
      finalPriceId = priceId;
    } else if (planType) {
      // Plan type provided - use billingInterval if provided, otherwise default
      const interval = billingInterval || (planType === "lifetime" ? "one_time" : "month");
      
      console.log("[Checkout API] Looking up plan:", { planType, interval });
      
      const { data, error } = await supabase
        .from("pricing_plans")
        .select("*")
        .eq("plan_type", planType === "lifetime" ? "lifetime" : "premium")
        .eq("billing_interval", interval)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        console.error("[Checkout API] Plan not found:", { planType, interval, error });
        return res.status(404).json({
          ok: false,
          error: `No active ${planType} plan configured for ${interval} billing`,
          code: "plan_not_configured"
        });
      }
      pricingPlan = data;
      finalPriceId = data.stripe_price_id;
    }

    if (!pricingPlan) {
      console.error("[Checkout API] Could not determine pricing plan from request", { planType, priceId });
      return res.status(404).json({
        ok: false,
        error: "No matching pricing plan could be found.",
        code: "plan_not_found"
      });
    }

    // CRITICAL: We need EITHER a payment_link_url OR a stripe_price_id to proceed
    if (!pricingPlan.payment_link_url && !finalPriceId) {
      console.error("[Checkout API] Plan not configured:", pricingPlan.plan_type);
      return res.status(400).json({
        ok: false,
        error: "This plan is not configured. Please add either a Payment Link URL or Stripe Price ID in the admin dashboard.",
        code: "plan_not_configured"
      });
    }

    // STRATEGY: If payment_link_url exists, redirect to it (simple flow)
    // BUT: Payment Links can't pass user metadata, so webhook won't know which user to upgrade
    // SOLUTION: Create programmatic checkout session instead
    
    console.log("[Checkout API] Creating programmatic checkout session:", {
      planType: pricingPlan.plan_type,
      billingInterval: pricingPlan.billing_interval,
      priceAmount: pricingPlan.price,
      currency: pricingPlan.currency || "CAD",
      hasStripePrice: !!finalPriceId,
      hasPaymentLink: !!pricingPlan.payment_link_url,
    });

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
      await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", userId);
      
      console.log("[Checkout API] Created Stripe customer:", customerId);
    }

    // Create checkout session with user metadata
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      customer: customerId,
      client_reference_id: userId, // CRITICAL: This connects the session to our user
      mode: pricingPlan.billing_interval === "one_time" ? "payment" : "subscription",
      line_items: [
        {
          price_data: {
            currency: (pricingPlan.currency || "CAD").toLowerCase(),
            product_data: {
              name: `${pricingPlan.plan_type === "lifetime" ? "Lifetime" : "Premium"} Membership`,
              description: pricingPlan.billing_interval === "one_time" 
                ? "One-time payment for lifetime access" 
                : `${pricingPlan.billing_interval}ly subscription`,
            },
            unit_amount: Math.round(pricingPlan.price * 100), // Convert to cents
            ...(pricingPlan.billing_interval !== "one_time" && {
              recurring: {
                interval: pricingPlan.billing_interval as "month" | "year",
              },
            }),
          },
          quantity: 1,
        },
      ],
      success_url: finalSuccessUrl,
      cancel_url: finalCancelUrl,
      metadata: {
        user_id: userId, // CRITICAL: Pass user_id in metadata
        plan: pricingPlan.plan_type === "lifetime" ? "lifetime" : "premium", // CRITICAL: Pass plan type
        billing_interval: pricingPlan.billing_interval || "month",
      },
      ...(couponCode && { discounts: [{ coupon: couponCode }] }),
    };

    console.log("[Checkout API] Creating session with params:", {
      mode: sessionParams.mode,
      customer: customerId,
      client_reference_id: userId,
      metadata: sessionParams.metadata,
    });

    const session = await stripe.checkout.sessions.create(sessionParams);

    console.log("[Checkout API] ✅ Checkout session created:", {
      sessionId: session.id,
      url: session.url?.substring(0, 50) + "...",
      metadata: session.metadata,
    });

    return res.status(200).json({
      ok: true,
      url: session.url!,
      sessionId: session.id,
    });

  } catch (error: any) {
    console.error("[Checkout API] Error:", error);
    
    return res.status(500).json({
      ok: false,
      error: error.message || "Failed to create checkout session",
      code: "unexpected_error"
    });
  }
}
