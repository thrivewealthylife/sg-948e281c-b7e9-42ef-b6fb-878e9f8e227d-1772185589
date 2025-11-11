import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type MeditationFavorite = Database["public"]["Tables"]["meditation_favorites"]["Row"];

export const meditationFavoritesService = {
  /**
   * Check if user has favorited a specific meditation
   */
  async isFavorited(userId: string, meditationId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("meditation_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("meditation_id", meditationId)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },

  /**
   * Get all favorites for a user
   */
  async getUserFavorites(userId: string): Promise<MeditationFavorite[]> {
    const { data, error } = await supabase
      .from("meditation_favorites")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get favorite count for a specific meditation
   */
  async getFavoriteCount(meditationId: string): Promise<number> {
    const { count, error } = await supabase
      .from("meditation_favorites")
      .select("*", { count: "exact", head: true })
      .eq("meditation_id", meditationId);

    if (error) throw error;
    return count || 0;
  },

  /**
   * Add meditation to favorites
   */
  async addFavorite(userId: string, meditationId: string): Promise<MeditationFavorite> {
    const { data, error } = await supabase
      .from("meditation_favorites")
      .insert({
        user_id: userId,
        meditation_id: meditationId
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Remove meditation from favorites
   */
  async removeFavorite(userId: string, meditationId: string): Promise<void> {
    const { error } = await supabase
      .from("meditation_favorites")
      .delete()
      .eq("user_id", userId)
      .eq("meditation_id", meditationId);

    if (error) throw error;
  },

  /**
   * Toggle favorite status for a meditation
   */
  async toggleFavorite(userId: string, meditationId: string): Promise<boolean> {
    const isFav = await this.isFavorited(userId, meditationId);
    
    if (isFav) {
      await this.removeFavorite(userId, meditationId);
      return false;
    } else {
      await this.addFavorite(userId, meditationId);
      return true;
    }
  }
};
