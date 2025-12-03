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

  console.log("[pricingService] upsertPlan called:", {
    input,
    payload,
  });

  let existing: PricingPlan | null = null;
  try {
    existing = await getPlanByInterval(input.plan_type, normalizedInterval);
  } catch (error) {
    console.error("[pricingService] Failed to load existing plan, will try insert instead:", {
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
      error,
    });
  }

  if (existing?.id) {
    console.log("[pricingService] Updating existing pricing plan:", {
      id: existing.id,
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
    });

    const { data, error } = await supabase
      .from("pricing_plans")
      .update(payload as PricingPlanUpdate)
      .eq("id", existing.id)
      .select()
      .single();

    if (error) {
      console.error("[pricingService] Error updating pricing plan:", {
        id: existing.id,
        plan_type: input.plan_type,
        billing_interval: normalizedInterval,
        supabaseError: error,
      });
      throw error;
    }

    console.log("[pricingService] ✅ Updated pricing plan:", {
      id: existing.id,
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
      data,
    });

    return data as PricingPlan;
  }

  console.log("[pricingService] Inserting new pricing plan:", {
    plan_type: input.plan_type,
    billing_interval: normalizedInterval,
    payload,
  });

  const { data, error } = await supabase
    .from("pricing_plans")
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error("[pricingService] Error inserting pricing plan:", {
      plan_type: input.plan_type,
      billing_interval: normalizedInterval,
      supabaseError: error,
    });
    throw error;
  }

  console.log("[pricingService] ✅ Inserted new pricing plan:", {
    id: (data as PricingPlan).id,
    plan_type: input.plan_type,
    billing_interval: normalizedInterval,
    data,
  });

  return data as PricingPlan;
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