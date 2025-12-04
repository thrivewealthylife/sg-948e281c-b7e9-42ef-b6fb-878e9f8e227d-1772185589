import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

/**
 * DEBUG ENDPOINT: Check subscription status and webhook history
 * 
 * Usage: POST /api/admin/debug-subscription
 * Body: { "email": "user@example.com" }
 * 
 * This endpoint helps debug why a user is still showing "Free Plan" after purchase
 */

type DebugResponse = {
  success: boolean;
  user?: {
    id: string;
    email: string;
    profile: any;
  };
  stripeCustomer?: any;
  recentWebhooks?: any[];
  checkoutSessions?: any[];
  subscriptions?: any[];
  diagnosis?: string[];
  error?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<DebugResponse>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, error: "Email is required" });
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return res.status(500).json({ 
        success: false, 
        error: "Supabase not configured" 
      });
    }

    if (!stripeSecretKey) {
      return res.status(500).json({ 
        success: false, 
        error: "Stripe not configured" 
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const stripe = new Stripe(stripeSecretKey, { 
      apiVersion: "2024-11-20.acacia" as any 
    });

    // 1. Get user profile from Supabase
    console.log(`[Debug] Looking up profile for email: ${email}`);
    
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (profileError || !profile) {
      return res.status(404).json({
        success: false,
        error: `Profile not found for email: ${email}`,
      });
    }

    const diagnosis: string[] = [];

    // 2. Check profile status
    console.log(`[Debug] Profile found:`, {
      id: profile.id,
      email: profile.email,
      plan: profile.plan,
      billing_interval: profile.billing_interval,
      subscription_status: profile.subscription_status,
      subscription_type: profile.subscription_type,
      stripe_customer_id: profile.stripe_customer_id,
      updated_at: profile.updated_at,
    });

    diagnosis.push(`✅ Profile exists in database`);
    diagnosis.push(`📊 Current plan: ${profile.plan}`);
    diagnosis.push(`💳 Billing interval: ${profile.billing_interval || "N/A"}`);
    diagnosis.push(`🔄 Subscription status: ${profile.subscription_status || "N/A"}`);
    diagnosis.push(`🕒 Last updated: ${profile.updated_at}`);

    if (profile.plan === "free") {
      diagnosis.push(`⚠️ ISSUE: User still on FREE plan despite purchase`);
    }

    // 3. Check Stripe customer if exists
    let stripeCustomer = null;
    let checkoutSessions: any[] = [];
    let subscriptions: any[] = [];

    if (profile.stripe_customer_id) {
      diagnosis.push(`✅ Stripe customer ID exists: ${profile.stripe_customer_id}`);
      
      try {
        stripeCustomer = await stripe.customers.retrieve(profile.stripe_customer_id);
        diagnosis.push(`✅ Stripe customer found in Stripe`);

        // Get recent checkout sessions for this customer
        const sessions = await stripe.checkout.sessions.list({
          customer: profile.stripe_customer_id,
          limit: 10,
        });
        checkoutSessions = sessions.data.map(session => ({
          id: session.id,
          status: session.status,
          payment_status: session.payment_status,
          amount_total: session.amount_total,
          currency: session.currency,
          created: new Date(session.created * 1000).toISOString(),
          metadata: session.metadata,
        }));

        diagnosis.push(`📦 Found ${checkoutSessions.length} checkout session(s)`);

        // Check if any sessions have the correct metadata
        const sessionsWithMetadata = checkoutSessions.filter(s => s.metadata?.user_id === profile.id);
        if (sessionsWithMetadata.length > 0) {
          diagnosis.push(`✅ Found ${sessionsWithMetadata.length} session(s) with correct metadata`);
        } else {
          diagnosis.push(`⚠️ WARNING: No sessions found with user_id in metadata`);
        }

        // Get subscriptions
        const subs = await stripe.subscriptions.list({
          customer: profile.stripe_customer_id,
          limit: 10,
        });
        subscriptions = subs.data.map(sub => ({
          id: sub.id,
          status: sub.status,
          current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
          created: new Date(sub.created * 1000).toISOString(),
          metadata: sub.metadata,
        }));

        diagnosis.push(`🔄 Found ${subscriptions.length} subscription(s)`);

      } catch (stripeError: any) {
        diagnosis.push(`❌ ERROR: Could not retrieve Stripe customer: ${stripeError.message}`);
      }
    } else {
      diagnosis.push(`⚠️ WARNING: No Stripe customer ID in profile`);
    }

    // 4. Check for webhook events (if we can)
    // Note: We can't easily query webhook events from Stripe API, so we recommend checking Stripe Dashboard
    diagnosis.push(`ℹ️ To check webhook history: Go to Stripe Dashboard → Developers → Webhooks`);

    // 5. Provide diagnosis summary
    if (profile.plan === "free" && checkoutSessions.length > 0) {
      diagnosis.push(`\n🔍 ROOT CAUSE ANALYSIS:`);
      
      const completedSessions = checkoutSessions.filter(s => s.status === "complete" && s.payment_status === "paid");
      
      if (completedSessions.length === 0) {
        diagnosis.push(`❌ No completed checkout sessions found`);
        diagnosis.push(`💡 User may have abandoned checkout or payment failed`);
      } else {
        diagnosis.push(`✅ Found ${completedSessions.length} completed session(s) but profile not updated`);
        diagnosis.push(`💡 LIKELY CAUSES:`);
        diagnosis.push(`   1. Webhook not configured in Stripe Dashboard`);
        diagnosis.push(`   2. Webhook endpoint unreachable`);
        diagnosis.push(`   3. Webhook signature verification failing`);
        diagnosis.push(`   4. Metadata missing from checkout session`);
        diagnosis.push(`\n📋 NEXT STEPS:`);
        diagnosis.push(`   1. Check Stripe Dashboard → Developers → Webhooks`);
        diagnosis.push(`   2. Verify webhook endpoint: https://yourdomain.com/api/billing/webhook`);
        diagnosis.push(`   3. Check webhook secret in environment variables`);
        diagnosis.push(`   4. Look for failed webhook deliveries in Stripe`);
      }
    } else if (profile.plan !== "free") {
      diagnosis.push(`\n✅ Profile is correctly set to: ${profile.plan}`);
    }

    return res.status(200).json({
      success: true,
      user: {
        id: profile.id,
        email: profile.email,
        profile: profile,
      },
      stripeCustomer,
      recentWebhooks: [], // Can't query from API
      checkoutSessions,
      subscriptions,
      diagnosis,
    });

  } catch (error: any) {
    console.error("[Debug] Error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Internal server error",
    });
  }
}
