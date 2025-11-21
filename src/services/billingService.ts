
    import { supabase } from "@/integrations/supabase/client";

    export type PlanType = "premium" | "lifetime";

    type CheckoutParams =
      | { planType: PlanType; testMode?: boolean; successUrl?: string; cancelUrl?: string }
      | { priceId: string; testMode?: boolean; successUrl?: string; cancelUrl?: string };

    export interface CheckoutResult {
      ok: boolean;
      url?: string;
      error?: string;
      code?: string;
    }

    export interface PortalResult {
      ok: boolean;
      url?: string;
      error?: string;
      code?: string;
    }

    async function getAuthHeader(): Promise<string | null> {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token ? `Bearer ${session.access_token}` : null;
    }

    async function startCheckout(params: CheckoutParams): Promise<CheckoutResult> {
      const authHeader = await getAuthHeader();
      if (!authHeader) {
        return { ok: false, error: "Unauthorized", code: "unauthorized" };
      }

      const res = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": authHeader
        },
        body: JSON.stringify(params)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || "Failed to create checkout session", code: data?.code };
      }
      return { ok: true, url: data?.url as string | undefined };
    }

    async function openCustomerPortal(): Promise<PortalResult> {
      const authHeader = await getAuthHeader();
      if (!authHeader) {
        return { ok: false, error: "Unauthorized", code: "unauthorized" };
      }

      const res = await fetch("/api/billing/create-portal-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": authHeader
        },
        body: JSON.stringify({})
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || "Failed to create portal session", code: data?.code };
      }
      return { ok: true, url: data?.url as string | undefined };
    }

    export const billingService = {
      startCheckout,
      openCustomerPortal
    };
