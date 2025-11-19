import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";

/**
 * Test endpoint for Stripe integration
 * Creates a test checkout session in Stripe test mode
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!stripeSecretKey) {
      return res.status(500).json({ 
        error: "Stripe not configured",
        details: "STRIPE_SECRET_KEY environment variable is missing"
      });
    }

    // Check if we're in test mode
    const isTestMode = stripeSecretKey.startsWith("sk_test_");
    
    const { priceId, userId, email } = req.body;

    if (!priceId || !userId || !email) {
      return res.status(400).json({ 
        error: "Missing required fields",
        required: ["priceId", "userId", "email"]
      });
    }

    const stripe = new Stripe(stripeSecretKey);

    // Create test checkout session
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/settings?tab=plans&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/settings?tab=plans`,
      client_reference_id: userId,
      customer_email: email,
      metadata: {
        user_id: userId,
        plan_type: "premium",
        test_mode: isTestMode ? "true" : "false",
      },
    });

    return res.status(200).json({
      success: true,
      sessionId: session.id,
      url: session.url,
      testMode: isTestMode,
      testCards: isTestMode ? {
        success: "4242 4242 4242 4242",
        declined: "4000 0000 0000 0002",
        requiresAuth: "4000 0025 0000 3155",
      } : undefined,
    });
  } catch (error: any) {
    console.error("[Stripe Test] Error:", error);
    return res.status(500).json({ 
      error: "Stripe test failed",
      details: error.message,
      code: error.code,
    });
  }
}