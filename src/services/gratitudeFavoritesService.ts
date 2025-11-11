import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type GratitudeFavorite = Database["public"]["Tables"]["gratitude_favorites"]["Row"];

export const gratitudeFavoritesService = {
  /**
   * Check if user has favorited a specific gratitude prompt
   */
  async isFavorited(userId: string, gratitudeId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("gratitude_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("gratitude_id", gratitudeId)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },

  /**
   * Get all favorites for a user
   */
  async getUserFavorites(userId: string): Promise<GratitudeFavorite[]> {
    const { data, error } = await supabase
      .from("gratitude_favorites")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get favorite count for a specific gratitude prompt
   */
  async getFavoriteCount(gratitudeId: string): Promise<number> {
    const { count, error } = await supabase
      .from("gratitude_favorites")
      .select("*", { count: "exact", head: true })
      .eq("gratitude_id", gratitudeId);

    if (error) throw error;
    return count || 0;
  },

  /**
   * Add gratitude prompt to favorites
   */
  async addFavorite(userId: string, gratitudeId: string): Promise<GratitudeFavorite> {
    const { data, error } = await supabase
      .from("gratitude_favorites")
      .insert({
        user_id: userId,
        gratitude_id: gratitudeId
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Remove gratitude prompt from favorites
   */
  async removeFavorite(userId: string, gratitudeId: string): Promise<void> {
    const { error } = await supabase
      .from("gratitude_favorites")
      .delete()
      .eq("user_id", userId)
      .eq("gratitude_id", gratitudeId);

    if (error) throw error;
  },

  /**
   * Toggle favorite status for a gratitude prompt
   */
  async toggleFavorite(userId: string, gratitudeId: string): Promise<boolean> {
    const isFav = await this.isFavorited(userId, gratitudeId);
    
    if (isFav) {
      await this.removeFavorite(userId, gratitudeId);
      return false;
    } else {
      await this.addFavorite(userId, gratitudeId);
      return true;
    }
  }
};
