
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type CartItem = Database["public"]["Tables"]["cart_items"]["Row"] & {
  products: Database["public"]["Tables"]["products"]["Row"];
  product_variations: Database["public"]["Tables"]["product_variations"]["Row"];
};

export const cartService = {
  async getCart(userId: string) {
    const { data, error } = await supabase
      .from("cart_items")
      .select(`
        *,
        products(*),
        product_variations(*)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return (data as CartItem[]) || [];
  },

  async addToCart(userId: string, variantId: string, productId: string, price: number, quantity: number = 1) {
    // Check if item already exists
    const { data: existing } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", userId)
      .eq("variation_id", variantId)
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
          product_id: productId,
          variation_id: variantId,
          quantity,
          price_at_add: price,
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

  calculateCartTotal(cart: CartItem[]) {
    return cart.reduce((total, item) => {
      return total + (item.price_at_add * item.quantity);
    }, 0);
  }
};
