import { supabase } from "@/integrations/supabase/client";

export type PlanType = "premium" | "lifetime";

export interface CheckoutBaseParams {
  testMode?: boolean;
  successUrl?: string;
  cancelUrl?: string;
  promotionCodeId?: string; // Corrected from couponCode
  billingInterval?: "month" | "year" | "one_time";
}

export type CheckoutParams =
  | ({ planType: PlanType } & CheckoutBaseParams)
  | ({ priceId: string } & CheckoutBaseParams);

export interface CheckoutResult {
  ok: true;
  url: string;
  sessionId: string;
}

export interface CheckoutErrorResult {
  ok: false;
  error: string;
}

export interface PortalResult {
  ok: true;
  url: string;
}

export interface PortalErrorResult {
  ok: false;
  error: string;
}

async function getAuthToken(): Promise<{ token: string; userId: string } | null> {
  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      console.error("[BillingService] Session error:", sessionError);
      return null;
    }

    if (!session?.access_token || !session?.user?.id) {
      console.error("[BillingService] No valid session found");
      return null;
    }

    return {
      token: session.access_token,
      userId: session.user.id,
    };
  } catch (error) {
    console.error("[BillingService] Error getting auth token:", error);
    return null;
  }
}

export const billingService = {
  async startCheckout(
    params: CheckoutBaseParams & { planType: "premium" | "lifetime" }
  ): Promise<CheckoutResult | CheckoutErrorResult> {
    const {
      planType,
      billingInterval,
      successUrl,
      cancelUrl,
      promotionCodeId,
      testMode = false,
    } = params;

    const auth = await getAuthToken();

    if (!auth) {
      return {
        ok: false,
        error: "Please sign in to continue with checkout",
      };
    }

    try {
      console.log("[BillingService] Starting checkout for user:", auth.userId, {
        planType,
        billingInterval,
        promotionCodeId,
        testMode,
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const res = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          planType,
          billingInterval,
          successUrl,
          cancelUrl,
          promotionCodeId,
          userId: auth.userId,
          testMode,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        console.error("[BillingService] Checkout failed:", {
          status: res.status,
          data,
        });

        return {
          ok: false,
          error: data?.error || "Failed to create checkout session",
        };
      }

      if (!data?.url || !data?.sessionId) {
        console.error("[BillingService] No checkout URL or session ID returned");
        return {
          ok: false,
          error: "No checkout URL received from server",
        };
      }

      console.log("[BillingService] Checkout session created successfully");
      return { ok: true, url: data.url, sessionId: data.sessionId };
    } catch (error: any) {
      console.error("[BillingService] Checkout error:", error);

      if (error.name === "AbortError") {
        return {
          ok: false,
          error: "Checkout request timed out. Please check your connection and try again.",
        };
      }

      return {
        ok: false,
        error: error.message || "An unexpected error occurred during checkout",
      };
    }
  },

  async openCustomerPortal(): Promise<PortalResult | PortalErrorResult> {
    const auth = await getAuthToken();

    if (!auth) {
      return {
        ok: false,
        error: "Please sign in to manage your billing",
      };
    }

    try {
      console.log("[BillingService] Opening customer portal for user:", auth.userId);

      const res = await fetch("/api/billing/create-portal-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({ userId: auth.userId }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        console.error("[BillingService] Portal failed:", {
          status: res.status,
          data,
        });

        return {
          ok: false,
          error: data?.error || "Failed to create portal session",
        };
      }

      return { ok: true, url: data.url };
    } catch (error: any) {
      console.error("[BillingService] Portal error:", error);

      return {
        ok: false,
        error: error.message || "An unexpected error occurred opening the portal",
      };
    }
  },
};
