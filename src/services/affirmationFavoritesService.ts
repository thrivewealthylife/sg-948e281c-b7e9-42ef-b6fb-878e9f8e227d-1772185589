
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AffirmationFavorite = Database["public"]["Tables"]["affirmation_favorites"]["Row"];

export const affirmationFavoritesService = {
  /**
   * Check if user has favorited a specific affirmation
   */
  async isFavorited(userId: string, affirmationId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("affirmation_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("affirmation_id", affirmationId)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },

  /**
   * Get all favorites for a user
   */
  async getUserFavorites(userId: string): Promise<AffirmationFavorite[]> {
    const { data, error } = await supabase
      .from("affirmation_favorites")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get favorite count for a specific affirmation
   */
  async getFavoriteCount(affirmationId: string): Promise<number> {
    const { count, error } = await supabase
      .from("affirmation_favorites")
      .select("*", { count: "exact", head: true })
      .eq("affirmation_id", affirmationId);

    if (error) throw error;
    return count || 0;
  },

  /**
   * Add affirmation to favorites
   */
  async addFavorite(userId: string, affirmationId: string): Promise<AffirmationFavorite> {
    const { data, error } = await supabase
      .from("affirmation_favorites")
      .insert({
        user_id: userId,
        affirmation_id: affirmationId
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Remove affirmation from favorites
   */
  async removeFavorite(userId: string, affirmationId: string): Promise<void> {
    const { error } = await supabase
      .from("affirmation_favorites")
      .delete()
      .eq("user_id", userId)
      .eq("affirmation_id", affirmationId);

    if (error) throw error;
  },

  /**
   * Toggle favorite status for an affirmation
   */
  async toggleFavorite(userId: string, affirmationId: string): Promise<boolean> {
    const isFav = await this.isFavorited(userId, affirmationId);
    
    if (isFav) {
      await this.removeFavorite(userId, affirmationId);
      return false;
    } else {
      await this.addFavorite(userId, affirmationId);
      return true;
    }
  }
};
