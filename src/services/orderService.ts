
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { couponService } from "./couponService";

export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItemInsert = Database["public"]["Tables"]["order_items"]["Insert"];

export const orderService = {
  async getUserOrders(userId: string) {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        order_items(
          *,
          products(name),
          product_variations(name)
        )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getOrderById(orderId: string) {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        order_items(
          *,
          products(*),
          product_variations(*)
        )
      `)
      .eq("id", orderId)
      .single();

    if (error) throw error;
    return data;
  },

  async createOrder(
    userId: string,
    items: {
      productId: string;
      productName: string;
      variantId: string;
      variantName: string;
      quantity: number;
      price: number;
    }[],
    couponCode?: string
  ) {
    // 1. Calculate totals
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let discountAmount = 0;
    let validCoupon;

    if (couponCode) {
      const { valid, coupon, error } = await couponService.validateCoupon(couponCode, subtotal);
      if (valid && coupon) {
        discountAmount = await couponService.calculateDiscount(coupon, subtotal);
        validCoupon = coupon;
      } else {
        console.warn("Coupon validation failed:", error);
      }
    }

    const totalAmount = subtotal - discountAmount;

    // 2. Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        subtotal,
        discount_amount: discountAmount,
        total_amount: totalAmount,
        coupon_code: validCoupon?.code,
        status: "pending",
        order_number: `TWL-${Date.now()}` // Simple order number
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // 3. Create order items
    const orderItems: OrderItemInsert[] = items.map(item => ({
      order_id: order.id,
      product_id: item.productId,
      variation_id: item.variantId,
      product_name: item.productName,
      variation_name: item.variantName,
      quantity: item.quantity,
      unit_price: item.price,
      total_price: item.price * item.quantity
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      // Rollback order creation if items fail
      await supabase.from("orders").delete().eq("id", order.id);
      throw itemsError;
    }

    // 4. Increment coupon usage if applied
    if (validCoupon) {
      await couponService.incrementUsage(validCoupon.id);
    }

    return order;
  },

  async updateOrderStatus(orderId: string, status: Order["status"]) {
    const { data, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getAllOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        profiles(full_name, email),
        order_items(
          *,
          products(name),
          product_variations(name)
        )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }
};
