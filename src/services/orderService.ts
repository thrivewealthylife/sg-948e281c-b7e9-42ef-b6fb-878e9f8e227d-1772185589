
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItem = Database["public"]["Tables"]["order_items"]["Row"];

export const orderService = {
  async getUserOrders(userId: string) {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        items:order_items(
          *,
          product:products(name, slug),
          variant:product_variants(name, price)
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
        items:order_items(
          *,
          product:products(*),
          variant:product_variants(*)
        )
      `)
      .eq("id", orderId)
      .single();

    if (error) throw error;
    return data;
  },

  async createOrder(
    userId: string,
    items: { variantId: string; quantity: number; price: number }[],
    couponId?: string
  ) {
    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let discount = 0;

    if (couponId) {
      const { data: coupon } = await supabase
        .from("coupons")
        .select("*")
        .eq("id", couponId)
        .single();

      if (coupon) {
        if (coupon.discount_type === "percentage") {
          discount = (subtotal * coupon.discount_value) / 100;
          if (coupon.max_discount_amount) {
            discount = Math.min(discount, coupon.max_discount_amount);
          }
        } else {
          discount = Math.min(coupon.discount_value, subtotal);
        }
      }
    }

    const total = subtotal - discount;

    // Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        subtotal,
        discount,
        total,
        coupon_id: couponId,
        status: "pending"
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // Create order items
    const orderItems = items.map(item => ({
      order_id: order.id,
      variant_id: item.variantId,
      quantity: item.quantity,
      price_at_purchase: item.price
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) throw itemsError;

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
        user:profiles(full_name, email),
        items:order_items(
          *,
          product:products(name),
          variant:product_variants(name)
        )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }
};
