
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AffirmationFavorite = Database["public"]["Tables"]["affirmation_favorites"]["Row"];

export const affirmationFavoritesService = {
  /**
   * Check if user has favorited a category
   */
  async isFavorited(userId: string, category: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("affirmation_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("affirmation_category", category)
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
   * Get favorite count for a category
   */
  async getFavoriteCount(category: string): Promise<number> {
    const { count, error } = await supabase
      .from("affirmation_favorites")
      .select("*", { count: "exact", head: true })
      .eq("affirmation_category", category);

    if (error) throw error;
    return count || 0;
  },

  /**
   * Add to favorites
   */
  async addFavorite(userId: string, category: string): Promise<AffirmationFavorite> {
    const { data, error } = await supabase
      .from("affirmation_favorites")
      .insert({
        user_id: userId,
        affirmation_category: category
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Remove from favorites
   */
  async removeFavorite(userId: string, category: string): Promise<void> {
    const { error } = await supabase
      .from("affirmation_favorites")
      .delete()
      .eq("user_id", userId)
      .eq("affirmation_category", category);

    if (error) throw error;
  },

  /**
   * Toggle favorite status
   */
  async toggleFavorite(userId: string, category: string): Promise<boolean> {
    const isFav = await this.isFavorited(userId, category);
    
    if (isFav) {
      await this.removeFavorite(userId, category);
      return false;
    } else {
      await this.addFavorite(userId, category);
      return true;
    }
  }
};
