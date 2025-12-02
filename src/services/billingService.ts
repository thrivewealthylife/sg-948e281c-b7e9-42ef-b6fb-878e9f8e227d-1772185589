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

async function getAuthToken(): Promise<{ token: string; userId: string } | null> {
  try {
    // Get the current session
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

    console.log("[BillingService] Auth token retrieved for user:", session.user.id);
    return {
      token: session.access_token,
      userId: session.user.id,
    };
  } catch (error) {
    console.error("[BillingService] Error getting auth token:", error);
    return null;
  }
}

async function startCheckout(params: CheckoutParams): Promise<CheckoutResult> {
  const auth = await getAuthToken();
  
  if (!auth) {
    return { 
      ok: false, 
      error: "Please sign in to continue with checkout", 
      code: "unauthorized" 
    };
  }

  try {
    console.log("[BillingService] Starting checkout for user:", auth.userId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch("/api/billing/create-checkout-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({
        ...params,
        // Include user ID in the request body as a fallback
        userId: auth.userId,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      console.error("[BillingService] Checkout failed:", {
        status: res.status,
        data,
      });
      
      return {
        ok: false,
        error: (data as any)?.error || "Failed to create checkout session",
        code: (data as any)?.code || "checkout_failed",
      };
    }

    const data = await res.json();
    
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
}

async function openCustomerPortal(): Promise<PortalResult> {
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
        error: (data as any)?.error || "Failed to create portal session",
        code: (data as any)?.code || "portal_failed",
      };
    }
    
    return { ok: true, url: (data as any)?.url as string | undefined };
  } catch (error: any) {
    console.error("[BillingService] Portal error:", error);
    
    return {
      ok: false,
      error: error.message || "An unexpected error occurred opening the portal",
      code: "unexpected_error",
    };
  }
}

export const billingService = {
  async startCheckout(priceId: string, couponCode?: string): Promise<string> {
    try {
      console.log("[BillingService] Starting checkout:", { priceId, couponCode });

      // Get current session for auth token
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        throw new Error("You must be logged in to start checkout");
      }

      // Validate price ID exists in database
      const { data: pricingPlan, error: planError } = await supabase
        .from("pricing_plans")
        .select("*")
        .eq("stripe_price_id", priceId)
        .eq("is_active", true)
        .single();

      if (planError || !pricingPlan) {
        console.error("[BillingService] Invalid price ID:", priceId);
        throw new Error("Invalid pricing plan selected");
      }

      console.log("[BillingService] Found pricing plan:", {
        planType: pricingPlan.plan_type,
        interval: pricingPlan.billing_interval,
        price: pricingPlan.price,
        currency: pricingPlan.currency,
      });

      // Validate coupon if provided
      if (couponCode) {
        console.log("[BillingService] Validating coupon:", couponCode);
        
        const validateResponse = await fetch("/api/billing/validate-coupon", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ couponCode }),
        });

        if (!validateResponse.ok) {
          const errorData = await validateResponse.json();
          throw new Error(errorData.error || "Invalid coupon code");
        }

        const couponData = await validateResponse.json();
        console.log("[BillingService] Coupon validated:", couponData);
      }

      // Create checkout session
      const baseUrl = typeof window !== "undefined" 
        ? window.location.origin 
        : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

      const response = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          priceId,
          couponCode,
          successUrl: `${baseUrl}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${baseUrl}/pricing`,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("[BillingService] Checkout error:", errorData);
        throw new Error(errorData.error || "Failed to create checkout session");
      }

      const { url } = await response.json();

      if (!url) {
        throw new Error("No checkout URL returned");
      }

      console.log("[BillingService] Checkout session created successfully");
      return url;

    } catch (error: any) {
      console.error("[BillingService] Checkout error:", error);
      throw new Error(error.message || "Failed to start checkout process");
    }
  },
  openCustomerPortal,
};
