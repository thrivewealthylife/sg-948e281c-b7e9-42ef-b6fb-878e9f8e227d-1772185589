import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Coupon = Database["public"]["Tables"]["coupons"]["Row"];

export const couponService = {
  /**
   * Validate a coupon code against the database.
   * This is a public-facing method and should only return non-sensitive data.
   */
  async validateCoupon(
    couponCode: string
  ): Promise<{
    ok: true;
    code: string;
    promotionCodeId: string; // This would typically come from Stripe, but we simulate it here
    type: "percent" | "amount";
    percentOff: number | null;
    amountOff: number | null;
    currency: string;
  } | {
    ok: false;
    error: string;
  }> {
    if (!couponCode) {
      return { ok: false, error: "Coupon code cannot be empty" };
    }

    try {
      const { data: coupon, error } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", couponCode.trim().toUpperCase())
        .single();

      if (error || !coupon) {
        return { ok: false, error: "This coupon code is not valid." };
      }

      if (!coupon.is_active) {
        return { ok: false, error: "This coupon is no longer active." };
      }

      if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
        return { ok: false, error: "This coupon has expired." };
      }

      if (
        coupon.max_uses !== null &&
        (coupon.used_count || 0) >= coupon.max_uses
      ) {
        return { ok: false, error: "This coupon has reached its usage limit." };
      }

      // In a real scenario, you'd fetch the promotion_code from Stripe
      // Here we will just use the coupon's own ID as a placeholder
      const promotionCodeId = `promo_${coupon.id.replace(/-/g, "")}`;

      return {
        ok: true,
        code: coupon.code,
        promotionCodeId: promotionCodeId,
        type: coupon.discount_type === "percent" ? "percent" : "amount",
        percentOff: coupon.discount_type === "percent" ? Number(coupon.discount_value) : null,
        amountOff: coupon.discount_type === "amount" ? Number(coupon.discount_value) * 100 : null, // Assuming value is in dollars
        currency: "cad",
      };
    } catch (error: any) {
      console.error("[CouponService] Validation error:", error);
      return { ok: false, error: "An unexpected error occurred while validating the coupon." };
    }
  },

  /**
   * (Admin) Increment the usage count of a coupon.
   * This should be called after a successful checkout.
   */
  async incrementCouponUsage(couponCode: string): Promise<{ ok: boolean, error?: string }> {
    try {
      const { data, error } = await supabase.rpc("increment_coupon_usage", {
        p_code: couponCode,
      });

      if (error) {
        console.error("[CouponService] RPC error:", error);
        return { ok: false, error: "Failed to increment coupon usage." };
      }
      
      return { ok: true };
    } catch (error: any) {
      console.error("[CouponService] Increment usage error:", error);
      return { ok: false, error: "An unexpected error occurred." };
    }
  },
};