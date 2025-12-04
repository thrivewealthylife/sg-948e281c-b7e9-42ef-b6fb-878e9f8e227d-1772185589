import { supabase } from "@/integrations/supabase/client";

export type PlanType = "premium" | "lifetime";

export interface CheckoutBaseParams {
  testMode?: boolean;
  successUrl?: string;
  cancelUrl?: string;
  couponCode?: string;
  billingInterval?: "month" | "year" | "one_time"; // NEW: Add billing interval
}

export type CheckoutParams =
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
  async startCheckout({
    planType,
    billingInterval,
    successUrl,
    cancelUrl,
    promotionCodeId,
    testMode = false,
  }: {
    planType: "premium" | "lifetime";
    billingInterval?: "month" | "year" | "one_time";
    successUrl?: string;
    cancelUrl?: string;
    promotionCodeId?: string;
    testMode?: boolean;
  }): Promise<{ ok: true; url: string; sessionId: string } | { ok: false; error: string }> {
    const auth = await getAuthToken();
    
    if (!auth) {
      return { 
        ok: false, 
        error: "Please sign in to continue with checkout", 
        code: "unauthorized" 
      };
    }
  
    try {
      console.log("[BillingService] Starting checkout for user:", auth.userId, params);
  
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
          code: data?.code || "checkout_failed",
        };
      }
      
      if (!data?.url) {
        console.error("[BillingService] No checkout URL returned");
        return {
          ok: false,
          error: "No checkout URL received from server",
          code: "no_url",
        };
      }
  
      console.log("[BillingService] Checkout session created successfully");
      return { ok: true, url: data.url };
    } catch (error: any) {
      console.error("[BillingService] Checkout error:", error);
      
      if (error.name === "AbortError") {
        return {
          ok: false,
          error: "Checkout request timed out. Please check your connection and try again.",
          code: "timeout",
        };
      }
      
      return {
        ok: false,
        error: error.message || "An unexpected error occurred during checkout",
        code: "unexpected_error",
      };
    }
  },

  async openCustomerPortal(): Promise<PortalResult> {
    const auth = await getAuthToken();
    
    if (!auth) {
      return { 
        ok: false, 
        error: "Please sign in to manage your billing", 
        code: "unauthorized" 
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
        body: JSON.stringify({}),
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
          code: data?.code || "portal_failed",
        };
      }
      
      return { ok: true, url: data?.url as string | undefined };
    } catch (error: any) {
      console.error("[BillingService] Portal error:", error);
      
      return {
        ok: false,
        error: error.message || "An unexpected error occurred opening the portal",
        code: "unexpected_error",
      };
    }
  }
};