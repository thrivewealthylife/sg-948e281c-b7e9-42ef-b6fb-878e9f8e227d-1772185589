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
    const { planType, priceId, successUrl, cancelUrl, couponCode, userId } = req.body;

    console.log("[Checkout API] Request received:", {
      planType,
      priceId,
      hasUserId: !!userId,
      hasCoupon: !!couponCode,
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

    // Get user profile for customer info
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("email, stripe_customer_id, full_name")
      .eq("id", userId)
      .single();

    if (profileError || !profile) {
      console.error("[Checkout API] Profile not found:", userId);
      return res.status(404).json({
        ok: false,
        error: "User profile not found",
        code: "profile_not_found"
      });
    }

    // Get pricing plan from database
    let pricingPlan;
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
    } else if (planType) {
      // Plan type provided - determine which plan to use
      const billingInterval = planType === "lifetime" ? "one_time" : "month";
      
      const { data, error } = await supabase
        .from("pricing_plans")
        .select("*")
        .eq("plan_type", planType === "lifetime" ? "lifetime" : "premium")
        .eq("billing_interval", billingInterval)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        console.error("[Checkout API] Plan not found:", { planType, billingInterval });
        return res.status(404).json({
          ok: false,
          error: `No active ${planType} plan configured`,
          code: "plan_not_configured"
        });
      }
      pricingPlan = data;
    }

    // CRITICAL: Check if payment_link_url exists - this is the NEW requirement
    if (!pricingPlan.payment_link_url) {
      console.error("[Checkout API] No Payment Link URL configured for plan:", pricingPlan.plan_type);
      return res.status(400).json({
        ok: false,
        error: "This plan is not configured with a Payment Link. Please configure it in the admin dashboard.",
        code: "payment_link_not_configured"
      });
    }

    console.log("[Checkout API] Using Payment Link:", {
      planType: pricingPlan.plan_type,
      billingInterval: pricingPlan.billing_interval,
      paymentLinkUrl: pricingPlan.payment_link_url.substring(0, 50) + "...",
    });

    // CRITICAL: For Payment Links, we need to append user metadata as query parameters
    // Stripe Payment Links support prefill parameters that can include custom metadata
    const paymentLinkUrl = new URL(pricingPlan.payment_link_url);
    
    // Add client_reference_id to the Payment Link URL
    // This will be passed to the checkout session and webhook
    paymentLinkUrl.searchParams.set("client_reference_id", userId);
    
    // Add prefill email if available
    if (profile.email) {
      paymentLinkUrl.searchParams.set("prefilled_email", profile.email);
    }

    console.log("[Checkout API] ✅ Payment Link prepared with user context:", {
      userId,
      email: profile.email,
      finalUrl: paymentLinkUrl.toString().substring(0, 100) + "...",
    });

    // Return the Payment Link URL with user context
    return res.status(200).json({
      ok: true,
      url: paymentLinkUrl.toString(),
      sessionId: "payment-link-" + Date.now(), // Placeholder session ID for logging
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
