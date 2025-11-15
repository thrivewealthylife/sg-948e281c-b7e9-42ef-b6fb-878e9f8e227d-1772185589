import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ContentCategory = Database["public"]["Tables"]["content_categories"]["Row"];

export const categoryService = {
  async getAll(): Promise<ContentCategory[]> {
    const { data, error } = await supabase
      .from("content_categories")
      .select("*")
      .order("name", { ascending: true });
    
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<ContentCategory> {
    const { data, error } = await supabase
      .from("content_categories")
      .select("*")
      .eq("id", id)
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async create(category: { name: string; cover_image_url?: string }): Promise<ContentCategory> {
    const { data, error } = await supabase
      .from("content_categories")
      .insert(category)
      .select()
      .single();
      
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<ContentCategory>): Promise<ContentCategory> {
    const { data, error } = await supabase
      .from("content_categories")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
      
    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from("content_categories")
      .delete()
      .eq("id", id);
      
    if (error) throw error;
    return true;
  }
};