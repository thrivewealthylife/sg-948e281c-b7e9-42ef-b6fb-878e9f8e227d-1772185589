import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
import { createClient } from "@supabase/supabase-js";
import { envStripeSecretKey } from "@/lib/env";
import type { Database } from "@/integrations/supabase/types";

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

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { priceId, successUrl, cancelUrl, couponCode } = req.body;

    if (!priceId) {
      return res.status(400).json({ error: "Price ID is required" });
    }

    // Get user session
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: {
            Authorization: req.headers.authorization || "",
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get user profile for customer info
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    // Get pricing plan details from database
    const { data: pricingPlan, error: planError } = await supabase
      .from("pricing_plans")
      .select("*")
      .eq("stripe_price_id", priceId)
      .eq("is_active", true)
      .single();

    if (planError || !pricingPlan) {
      console.error("[Checkout] Price not found in database:", priceId);
      return res.status(404).json({ error: "Invalid price ID" });
    }

    console.log("[Checkout] Creating session for:", {
      priceId,
      planType: pricingPlan.plan_type,
      billingInterval: pricingPlan.billing_interval,
      currency: pricingPlan.currency,
      amount: pricingPlan.price,
    });

    // Determine if this is a subscription or one-time payment
    const isSubscription = pricingPlan.billing_interval !== "one_time";

    // Initialize Stripe
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("Stripe secret key not configured");
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-01-27.acacia",
    });

    // Create or retrieve Stripe customer
    let customerId = profile?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          supabase_user_id: user.id,
        },
      });
      customerId = customer.id;

      // Save customer ID to profile
      await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
    }

    // Build session parameters based on payment type
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: isSubscription ? "subscription" : "payment",
      success_url: successUrl || `${baseUrl}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${baseUrl}/pricing`,
      metadata: {
        user_id: user.id,
        plan_type: pricingPlan.plan_type,
        billing_interval: pricingPlan.billing_interval,
      },
      allow_promotion_codes: true,
      billing_address_collection: "required",
    };

    // Add subscription-specific parameters
    if (isSubscription) {
      sessionParams.subscription_data = {
        metadata: {
          user_id: user.id,
          plan_type: pricingPlan.plan_type,
        },
      };
    } else {
      // For one-time payments, add payment intent metadata
      sessionParams.payment_intent_data = {
        metadata: {
          user_id: user.id,
          plan_type: pricingPlan.plan_type,
        },
      };
    }

    // Apply coupon if provided
    if (couponCode) {
      try {
        // Validate coupon exists and is active
        const coupon = await stripe.coupons.retrieve(couponCode);
        
        if (!coupon.valid) {
          return res.status(400).json({ error: "Invalid or expired coupon code" });
        }

        // Add coupon to session
        if (isSubscription) {
          sessionParams.discounts = [{ coupon: couponCode }];
        } else {
          sessionParams.discounts = [{ coupon: couponCode }];
        }

        console.log("[Checkout] Applied coupon:", couponCode);
      } catch (couponError: any) {
        console.error("[Checkout] Coupon validation error:", couponError);
        return res.status(400).json({ 
          error: couponError.message || "Invalid coupon code" 
        });
      }
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create(sessionParams);

    console.log("[Checkout] Session created successfully:", {
      sessionId: session.id,
      mode: session.mode,
      customerId: session.customer,
    });

    return res.status(200).json({
      sessionId: session.id,
      url: session.url,
    });

  } catch (error: any) {
    console.error("[Checkout] Error creating session:", error);
    
    // Return user-friendly error messages
    if (error.type === "StripeInvalidRequestError") {
      return res.status(400).json({ 
        error: "Invalid payment configuration. Please contact support." 
      });
    }
    
    return res.status(500).json({ 
      error: error.message || "Failed to create checkout session" 
    });
  }
}