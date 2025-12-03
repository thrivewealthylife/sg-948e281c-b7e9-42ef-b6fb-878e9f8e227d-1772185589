import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type PricingPlan = Database["public"]["Tables"]["pricing_plans"]["Row"];
export type PricingPlanInsert = Database["public"]["Tables"]["pricing_plans"]["Insert"];
export type PricingPlanUpdate = Database["public"]["Tables"]["pricing_plans"]["Update"];
export type PlanType = "premium" | "lifetime";
export type BillingInterval = "month" | "year" | "one_time" | null;

async function getPlan(planType: PlanType) {
  // Safe default behavior:
  // - premium → return monthly row by default to avoid conflicts with annual
  // - lifetime → return one_time row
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

  // Fallback (should not reach for current union)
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
  if (error) throw error;
  return (data as PricingPlan) || null;
}

// Upsert without requiring a DB unique constraint by (plan_type, billing_interval).
// We detect existing row, update if found, else insert.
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

  // SIMPLIFIED: Always clear stripe_price_id, only use payment_link_url
  const payload: PricingPlanInsert = {
    plan_type: input.plan_type,
    price: input.price,
    stripe_price_id: null, // Always null - we only use Payment Links now
    payment_link_url: input.payment_link_url ?? null,
    currency: input.currency ?? "CAD",
    billing_interval: normalizedInterval,
    is_active: input.is_active ?? true,
    features: (input.features as any) ?? undefined
  };

  // Check if a row exists for this (plan_type, billing_interval)
  const existing = await getPlanByInterval(input.plan_type, normalizedInterval);

  if (existing?.id) {
    const { data, error } = await supabase
      .from("pricing_plans")
      .update(payload as PricingPlanUpdate)
      .eq("id", existing.id)
      .select()
      .single();

    if (error) throw error;
    return data as PricingPlan;
  }

  // Insert new row
  const { data, error } = await supabase
    .from("pricing_plans")
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return data as PricingPlan;
}

async function getActivePlans() {
  const { data, error } = await supabase
    .from("pricing_plans")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as PricingPlan[];
}

export const pricingService = {
  getPlan,
  getPlanByInterval,
  upsertPlan,
  getActivePlans
};