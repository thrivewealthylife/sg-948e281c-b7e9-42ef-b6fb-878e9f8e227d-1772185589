
import { supabase } from "@/integrations/supabase/client";

export type PlanType = "premium" | "lifetime";

export interface CheckoutBaseParams {
  testMode?: boolean;
  successUrl?: string;
  cancelUrl?: string;
  couponCode?: string;
}

type CheckoutParams =
  | ({ planType: PlanType } & CheckoutBaseParams)
  | ({ priceId: string } & CheckoutBaseParams);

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
  const {
    data: { session },
  } = await supabase.auth.getSession();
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
      Authorization: authHeader,
    },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error: (data as any)?.error || "Failed to create checkout session",
      code: (data as any)?.code,
    };
  }
  return { ok: true, url: (data as any)?.url as string | undefined };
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
      Authorization: authHeader,
    },
    body: JSON.stringify({}),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error: (data as any)?.error || "Failed to create portal session",
      code: (data as any)?.code,
    };
  }
  return { ok: true, url: (data as any)?.url as string | undefined };
}

export const billingService = {
  startCheckout,
  openCustomerPortal,
};
  