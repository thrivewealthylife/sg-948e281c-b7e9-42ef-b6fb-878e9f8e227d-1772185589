import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type PricingPlan = Database["public"]["Tables"]["pricing_plans"]["Row"];
export type PricingPlanInsert = Database["public"]["Tables"]["pricing_plans"]["Insert"];
export type PricingPlanUpdate = Database["public"]["Tables"]["pricing_plans"]["Update"];
export type PlanType = "premium" | "lifetime";
export type BillingInterval = "month" | "year" | "one_time" | null;

async function getPlan(planType: PlanType) {
  if (planType === "premium") {
    const { data, error } = await supabase
      .from("pricing_plans")
      .select("*")
      .eq("plan_type", "premium")
      .eq("billing_interval", "month")
      .maybeSingle();

    if (error) throw error;
    return (data as PricingPlan) || null;
  }

  if (planType === "lifetime") {
    const { data, error } = await supabase
      .from("pricing_plans")
      .select("*")
      .eq("plan_type", "lifetime")
      .eq("billing_interval", "one_time")
      .maybeSingle();

    if (error) throw error;
    return (data as PricingPlan) || null;
  }

  const { data, error } = await supabase
    .from("pricing_plans")
    .select("*")
    .eq("plan_type", planType)
    .maybeSingle();

  if (error) throw error;
  return (data as PricingPlan) || null;
}

async function getPlanByInterval(planType: PlanType, billingInterval: BillingInterval) {
  const interval = billingInterval ?? null;
  const query = supabase
    .from("pricing_plans")
    .select("*")
    .eq("plan_type", planType);

  if (interval) {
    query.eq("billing_interval", interval);
  } else {
    query.is("billing_interval", null);
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    console.error("[pricingService] getPlanByInterval error:", {
      planType,
      billingInterval,
      error,
    });
    throw error;
  }
  return (data as PricingPlan) || null;
}

async function upsertPlan(input: {
  plan_type: PlanType;
  price: number;
  stripe_price_id?: string | null;
  payment_link_url?: string | null;
  currency?: string;
  billing_interval?: BillingInterval;
  is_active?: boolean;
  features?: unknown;
}) {
  const normalizedInterval: BillingInterval =
    input.billing_interval === "month" || input.billing_interval === "year" || input.billing_interval === "one_time"
      ? input.billing_interval
      : input.plan_type === "lifetime"
        ? "one_time"
        : input.billing_interval ?? null;

  const payload: PricingPlanInsert = {
    plan_type: input.plan_type,
    price: input.price,
    stripe_price_id: input.stripe_price_id ?? null,
    payment_link_url: input.payment_link_url ?? null,
    currency: input.currency ?? "CAD",
    billing_interval: normalizedInterval,
    is_active: input.is_active ?? true,
    features: (input.features as any) ?? undefined,
  };

  console.log("[pricingService] 🔄 upsertPlan called:", {
    input,
    normalizedInterval,
    payload,
  });

  // CRITICAL: Always try to find existing plan first
  let existing: PricingPlan | null = null;
  try {
    console.log("[pricingService] 🔍 Looking for existing plan:", {
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
    });

    existing = await getPlanByInterval(input.plan_type, normalizedInterval);
    
    console.log("[pricingService] 📋 Existing plan lookup result:", {
      found: !!existing,
      existingId: existing?.id,
      existingPrice: existing?.price,
      existingStripeId: existing?.stripe_price_id,
    });
  } catch (error: any) {
    console.error("[pricingService] ⚠️ Error looking up existing plan:", {
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
      error: error?.message,
      errorCode: error?.code,
    });
  }

  if (existing?.id) {
    console.log("[pricingService] ♻️ Updating existing pricing plan:", {
      id: existing.id,
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
      oldPrice: existing.price,
      newPrice: payload.price,
      oldStripeId: existing.stripe_price_id,
      newStripeId: payload.stripe_price_id,
    });

    try {
      const { data, error } = await supabase
        .from("pricing_plans")
        .update(payload as PricingPlanUpdate)
        .eq("id", existing.id)
        .select()
        .single();

      if (error) {
        console.error("[pricingService] ❌ Update failed:", {
          id: existing.id,
          error: error.message,
          errorCode: error.code,
          errorDetails: error.details,
          errorHint: error.hint,
        });
        throw error;
      }

      console.log("[pricingService] ✅ Update successful:", {
        id: existing.id,
        updatedData: data,
      });

      return data as PricingPlan;
    } catch (error: any) {
      console.error("[pricingService] ❌ Update operation threw error:", {
        id: existing.id,
        errorType: typeof error,
        errorMessage: error?.message,
        errorStack: error?.stack,
      });
      throw error;
    }
  }

  // No existing plan found, insert new one
  console.log("[pricingService] ➕ Inserting new pricing plan:", {
    plan_type: input.plan_type,
    billing_interval: normalizedInterval,
    payload,
  });

  try {
    const { data, error } = await supabase
      .from("pricing_plans")
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error("[pricingService] ❌ Insert failed:", {
        plan_type: input.plan_type,
        billing_interval: normalizedInterval,
        error: error.message,
        errorCode: error.code,
        errorDetails: error.details,
        errorHint: error.hint,
      });
      throw error;
    }

    console.log("[pricingService] ✅ Insert successful:", {
      id: (data as PricingPlan).id,
      insertedData: data,
    });

    return data as PricingPlan;
  } catch (error: any) {
    console.error("[pricingService] ❌ Insert operation threw error:", {
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
      errorType: typeof error,
      errorMessage: error?.message,
      errorStack: error?.stack,
    });
    throw error;
  }
}

async function getActivePlans() {
  const { data, error } = await supabase
    .from("pricing_plans")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[pricingService] getActivePlans error:", error);
    throw error;
  }
  return (data ?? []) as PricingPlan[];
}

export const pricingService = {
  getPlan,
  getPlanByInterval,
  upsertPlan,
  getActivePlans,
};