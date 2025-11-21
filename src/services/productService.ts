
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductInsert = Database["public"]["Tables"]["products"]["Insert"];
export type ProductUpdate = Database["public"]["Tables"]["products"]["Update"];
export type ProductVariant = Database["public"]["Tables"]["product_variants"]["Row"];

export const productService = {
  async getAllProducts(includeInactive = false) {
    let query = supabase
      .from("products")
      .select(`
        *,
        variants:product_variants(*)
      `)
      .order("created_at", { ascending: false });

    if (!includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async getProductById(id: string) {
    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        variants:product_variants(*)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  },

  async getProductBySlug(slug: string) {
    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        variants:product_variants(*)
      `)
      .eq("slug", slug)
      .eq("is_active", true)
      .single();

    if (error) throw error;
    return data;
  },

  async createProduct(product: ProductInsert) {
    const { data, error } = await supabase
      .from("products")
      .insert(product)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateProduct(id: string, updates: ProductUpdate) {
    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteProduct(id: string) {
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  async createVariant(variant: Database["public"]["Tables"]["product_variants"]["Insert"]) {
    const { data, error } = await supabase
      .from("product_variants")
      .insert(variant)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateInventory(variantId: string, quantity: number) {
    const { data, error } = await supabase
      .from("product_variants")
      .update({ stock_quantity: quantity })
      .eq("id", variantId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
