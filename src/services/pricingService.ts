
    import { supabase } from "@/integrations/supabase/client";
    import type { Database } from "@/integrations/supabase/types";
    
    export type PricingPlan = Database["public"]["Tables"]["pricing_plans"]["Row"];
    export type PricingPlanInsert = Database["public"]["Tables"]["pricing_plans"]["Insert"];
    export type PricingPlanUpdate = Database["public"]["Tables"]["pricing_plans"]["Update"];
    export type PlanType = "premium" | "lifetime";
    
    async function getPlan(planType: PlanType) {
      const { data, error } = await supabase
        .from("pricing_plans")
        .select("*")
        .eq("plan_type", planType)
        .maybeSingle();
    
      if (error) throw error;
      return data as PricingPlan | null;
    }
    
    async function upsertPlan(input: {
      plan_type: PlanType;
      price: number;
      stripe_price_id?: string | null;
      currency?: string;
      billing_interval?: string | null;
      is_active?: boolean;
      features?: unknown;
    }) {
      const payload: PricingPlanInsert = {
        plan_type: input.plan_type,
        price: input.price,
        stripe_price_id: input.stripe_price_id ?? null,
        currency: input.currency ?? "USD",
        billing_interval: input.billing_interval ?? null,
        is_active: input.is_active ?? true,
        features: (input.features as any) ?? undefined
      };
    
      const { data, error } = await supabase
        .from("pricing_plans")
        .upsert(payload, { onConflict: "plan_type" })
        .select()
        .maybeSingle();
    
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
      upsertPlan,
      getActivePlans
    };
  