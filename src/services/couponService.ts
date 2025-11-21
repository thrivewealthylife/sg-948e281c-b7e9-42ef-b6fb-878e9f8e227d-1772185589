
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Coupon = Database["public"]["Tables"]["coupons"]["Row"];
export type CouponInsert = Database["public"]["Tables"]["coupons"]["Insert"];
export type CouponUpdate = Database["public"]["Tables"]["coupons"]["Update"];

export const couponService = {
  async getAllCoupons() {
    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getCouponByCode(code: string) {
    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", code.toUpperCase())
      .eq("is_active", true)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null; // Coupon not found
      }
      throw error;
    }

    return data;
  },

  async validateCoupon(code: string, cartTotal: number) {
    const coupon = await this.getCouponByCode(code);
    
    if (!coupon) {
      return { valid: false, error: "Coupon not found" };
    }

    // Check expiration
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      return { valid: false, error: "Coupon has expired" };
    }

    // Check usage limit
    if (coupon.max_uses !== null && coupon.times_used >= coupon.max_uses) {
      return { valid: false, error: "Coupon usage limit reached" };
    }

    // Check minimum order amount
    if (coupon.min_order_amount && cartTotal < coupon.min_order_amount) {
      return { 
        valid: false, 
        error: `Minimum order amount of $${coupon.min_order_amount} required` 
      };
    }

    return { valid: true, coupon };
  },

  async calculateDiscount(coupon: Coupon, cartTotal: number) {
    if (coupon.discount_type === "percentage") {
      const discount = (cartTotal * coupon.discount_value) / 100;
      return Math.min(discount, coupon.max_discount_amount || discount);
    } else {
      return Math.min(coupon.discount_value, cartTotal);
    }
  },

  async createCoupon(coupon: CouponInsert) {
    const { data, error } = await supabase
      .from("coupons")
      .insert({
        ...coupon,
        code: coupon.code.toUpperCase()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateCoupon(id: string, updates: CouponUpdate) {
    const { data, error } = await supabase
      .from("coupons")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteCoupon(id: string) {
    const { error } = await supabase
      .from("coupons")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  async incrementUsage(couponId: string) {
    const { data, error } = await supabase
      .from("coupons")
      .update({ times_used: supabase.sql`times_used + 1` })
      .eq("id", couponId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
