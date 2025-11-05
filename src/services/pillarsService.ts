
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

export const pillarsService = {
  async getAllPillars() {
    const { data, error } = await supabase
      .from("pillars")
      .select("*")
      .order("order_index", { ascending: true });

    if (error) throw error;
    return data as Pillar[];
  },

  async getPillarBySlug(slug: string) {
    const { data, error } = await supabase
      .from("pillars")
      .select("*")
      .eq("slug", slug)
      .single();

    if (error) throw error;
    return data as Pillar;
  },

  async getPillarById(id: string) {
    const { data, error } = await supabase
      .from("pillars")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as Pillar;
  }
};
