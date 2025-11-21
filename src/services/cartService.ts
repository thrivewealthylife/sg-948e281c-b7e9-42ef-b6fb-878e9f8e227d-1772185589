
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type CartItem = Database["public"]["Tables"]["cart_items"]["Row"];

export const cartService = {
  async getCart(userId: string) {
    const { data, error } = await supabase
      .from("cart_items")
      .select(`
        *,
        product:products(*),
        variant:product_variants(*)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async addToCart(userId: string, variantId: string, quantity: number = 1) {
    // Check if item already exists
    const { data: existing } = await supabase
      .from("cart_items")
      .select("*")
      .eq("user_id", userId)
      .eq("variant_id", variantId)
      .maybeSingle();

    if (existing) {
      // Update quantity
      const { data, error } = await supabase
        .from("cart_items")
        .update({ quantity: existing.quantity + quantity })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Create new cart item
      const { data, error } = await supabase
        .from("cart_items")
        .insert({
          user_id: userId,
          variant_id: variantId,
          quantity
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  },

  async updateQuantity(cartItemId: string, quantity: number) {
    if (quantity <= 0) {
      return this.removeFromCart(cartItemId);
    }

    const { data, error } = await supabase
      .from("cart_items")
      .update({ quantity })
      .eq("id", cartItemId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async removeFromCart(cartItemId: string) {
    const { error } = await supabase
      .from("cart_items")
      .delete()
      .eq("id", cartItemId);

    if (error) throw error;
    return true;
  },

  async clearCart(userId: string) {
    const { error } = await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", userId);

    if (error) throw error;
    return true;
  },

  calculateCartTotal(cart: any[]) {
    return cart.reduce((total, item) => {
      const price = item.variant?.price || 0;
      return total + (price * item.quantity);
    }, 0);
  }
};
