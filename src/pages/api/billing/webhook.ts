import type { NextApiRequest, NextApiResponse } from "next";
import { buffer } from "micro";
import Stripe from "stripe";
import { envStripeSecretKey, envStripeWebhookSecret } from "@/lib/env";
import { createClient } from "@supabase/supabase-js";
import { billingService } from "@/services/billingService";

// Helper function to call Edge Function
async function callEdgeFunction(functionName: string, payload: any) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";
  
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Supabase not configured");
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  
  const { data, error } = await supabase.functions.invoke(functionName, {
    body: payload
  });

  if (error) throw error;
  return data;
}

export const config = {
  api: {
    bodyParser: false
  }
};

type ApiResponse = { received: true } | { ok: false; error: string; code?: string };

export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ ok: false, error: "Method Not Allowed", code: "method_not_allowed" });
    return;
  }

  const secretKey = envStripeSecretKey();
  const webhookSecret = envStripeWebhookSecret();

  if (!secretKey || !webhookSecret) {
    res.status(501).json({ ok: false, error: "Stripe webhook not configured. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.", code: "stripe_not_configured" });
    return;
  }

  const stripe = new Stripe(secretKey, { apiVersion: "2024-11-20.acacia" as any });

  let event: Stripe.Event;
  try {
    const buf = await buffer(req);
    const sig = req.headers["stripe-signature"] as string;
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err: any) {
    res.status(400).json({ ok: false, error: `Webhook Error: ${err.message}`, code: "signature_verification_failed" });
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";
  if (!supabaseUrl || !serviceKey) {
    res.status(501).json({ ok: false, error: "Supabase admin not configured", code: "supabase_not_configured" });
    return;
  }
  const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  async function mapPriceToPlan(priceId: string): Promise<"premium" | "lifetime" | null> {
    const { data, error } = await admin
      .from("pricing_plans")
      .select("plan_type")
      .eq("stripe_price_id", priceId)
      .maybeSingle();
    if (error) return null;
    const planType = (data as any)?.plan_type as "premium" | "lifetime" | undefined;
    return planType ?? null;
  }

  async function getPlanDetails(priceId: string): Promise<{ plan_type: "premium" | "lifetime"; billing_interval: string } | null> {
    const { data, error } = await admin
      .from("pricing_plans")
      .select("plan_type, billing_interval")
      .eq("stripe_price_id", priceId)
      .maybeSingle();
    if (error || !data) return null;
    return {
      plan_type: data.plan_type as "premium" | "lifetime",
      billing_interval: data.billing_interval || "month"
    };
  }

  async function setUserPlan(userId: string, planType: "premium" | "lifetime") {
    await admin.from("profiles").update({ plan: planType }).eq("id", userId);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        
        console.log("[Stripe Webhook] Checkout session completed:", {
          sessionId: session.id,
          customerId: session.customer,
          metadata: session.metadata,
          amount: session.amount_total,
          currency: session.currency,
        });
        
        // Try multiple metadata fields for user_id (for backward compatibility)
        const userId = session.metadata?.user_id || session.metadata?.supabase_user_id;
        const plan = session.metadata?.plan as "premium" | "lifetime" | undefined;
        const billingInterval = session.metadata?.billing_interval as "month" | "year" | "one_time" | undefined;
        
        if (!userId) {
          console.error("[Stripe] Missing user_id in session metadata:", {
            sessionId: session.id,
            metadata: session.metadata,
            clientReferenceId: session.client_reference_id,
          });
          return res.status(400).json({ ok: false, error: "Invalid session metadata: missing user_id" });
        }
        
        let finalPlan: "premium" | "lifetime";
        let finalBillingInterval: string;
        
        if (!plan || !billingInterval) {
          console.log("[Stripe] Missing plan/billing_interval in metadata, determining from price ID...");
          
          // Get the price ID from line items
          const lineItems = session.line_items?.data || [];
          if (lineItems.length === 0) {
            // If line_items not expanded, fetch them
            const fullSession = await stripe.checkout.sessions.retrieve(session.id, {
              expand: ['line_items']
            });
            lineItems.push(...(fullSession.line_items?.data || []));
          }
          
          const priceId = lineItems[0]?.price?.id;
          console.log("[Stripe] Attempting to determine plan from price ID:", priceId);
          
          if (!priceId) {
            console.error("[Stripe] No price ID found in session");
            return res.status(400).json({ ok: false, error: "Could not determine plan from session" });
          }
          
          const planDetails = await getPlanDetails(priceId);
          
          if (!planDetails) {
            console.error("[Stripe] Could not determine plan from price ID:", priceId);
            return res.status(400).json({ ok: false, error: "Invalid price configuration" });
          }
          
          finalPlan = planDetails.plan_type;
          finalBillingInterval = planDetails.billing_interval;
          console.log("[Stripe] Determined plan from price lookup:", { finalPlan, finalBillingInterval });
        } else {
          finalPlan = plan;
          finalBillingInterval = billingInterval;
          console.log("[Stripe] Using plan from metadata:", { finalPlan, finalBillingInterval });
        }
        
        // Update user plan in Supabase
        const { error: updateError } = await admin
          .from("profiles")
          .update({ 
            plan: finalPlan,
            billing_interval: finalBillingInterval,
            subscription_status: "active",
            subscription_type: finalPlan,
            updated_at: new Date().toISOString()
          })
          .eq("id", userId);
        
        if (updateError) {
          console.error("[Stripe] Error updating user plan:", updateError);
          return res.status(500).json({ ok: false, error: "Failed to update user plan" });
        }
        
        console.log(`[Stripe] ✅ User plan updated successfully: ${userId} -> ${finalPlan} (${finalBillingInterval})`);
        
        // 🔥 CRITICAL: Invalidate profile cache IMMEDIATELY
        try {
          const { profileService } = await import("@/services/profileService");
          profileService.forceInvalidateCache();
          console.log(`[Stripe Webhook] 🔥 Profile cache forcefully invalidated after checkout`);
        } catch (error) {
          console.error("Failed to invalidate profile cache:", error);
        }

        // Get user profile for email confirmation
        const { data: profile } = await admin
          .from("profiles")
          .select("email, full_name")
          .eq("id", userId)
          .single();

        if (profile?.email) {
          // NOTE: Order confirmation email is handled by the process-checkout-order Edge Function
          // which is automatically triggered by the webhook. No need to send it here to avoid duplicates.
        }

        // Call Edge Function to process checkout and create order
        try {
          await callEdgeFunction("process-checkout-order", {
            user_id: userId,
            stripe_session_id: session.id,
            stripe_customer_id: session.customer as string,
            payment_intent: session.payment_intent as string,
            amount_total: session.amount_total,
            currency: session.currency,
            customer_email: session.customer_details?.email,
            metadata: session.metadata
          });
          console.log(`Order created successfully for user ${userId} from session ${session.id}`);
        } catch (edgeFnError: any) {
          console.error("Error calling process-checkout-order Edge Function:", edgeFnError);
          // Log but don't fail the webhook - order can be created manually if needed
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = (subscription.metadata?.supabase_user_id as string | undefined) || (subscription.metadata?.userId as string | undefined) || "";
        const price = subscription.items?.data?.[0]?.price?.id as string | undefined;
        if (userId && price) {
          const planDetails = await getPlanDetails(price);
          if (planDetails) {
            // Update plan with timestamp and billing interval
            await admin
              .from("profiles")
              .update({ 
                plan: planDetails.plan_type,
                billing_interval: planDetails.billing_interval,
                subscription_status: subscription.status as any,
                subscription_type: planDetails.plan_type,
                updated_at: new Date().toISOString()
              })
              .eq("id", userId);
              
            console.log(`[Stripe] ✅ Subscription updated: ${userId} -> ${planDetails.plan_type} (${planDetails.billing_interval})`);
          }
        }

        // 🔥 CRITICAL: Invalidate profile cache
        if (userId) {
          try {
            const { profileService } = await import("@/services/profileService");
            profileService.forceInvalidateCache();
            console.log(`[Stripe Webhook] 🔥 Profile cache forcefully invalidated after subscription update`);
          } catch (error) {
            console.error("Failed to invalidate profile cache:", error);
          }
        }
        break;
      }
      case "invoice.paid": {
        // Optional: cover one-time invoice path if needed
        // We rely primarily on checkout.session.completed
        break;
      }
      default:
        break;
    }

    res.json({ received: true });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e?.message || "Webhook processing error", code: "webhook_handler_error" });
  }
}
