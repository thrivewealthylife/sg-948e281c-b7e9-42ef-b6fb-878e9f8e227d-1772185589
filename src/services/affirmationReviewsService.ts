
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AffirmationReview = Database["public"]["Tables"]["affirmation_reviews"]["Row"];
type AffirmationReviewInsert = Database["public"]["Tables"]["affirmation_reviews"]["Insert"];
type AffirmationReviewUpdate = Database["public"]["Tables"]["affirmation_reviews"]["Update"];

export interface ReviewWithProfile extends AffirmationReview {
  profiles?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

export const affirmationReviewsService = {
  /**
   * Get all reviews for a specific affirmation category
   */
  async getReviewsByCategory(category: string): Promise<ReviewWithProfile[]> {
    try {
      // TEMPORARY FIX: Comment out the foreign key join until affirmation_reviews table is created
      // const { data, error } = await supabase
      //   .from("affirmation_reviews")
      //   .select(`
      //     *,
      //     profiles!affirmation_reviews_user_id_fkey (
      //       full_name,
      //       avatar_url
      //     )
      //   `)
      //   .eq("affirmation_category", category)
      //   .order("created_at", { ascending: false });

      // if (error) throw error;

      // return (data as ReviewWithProfile[]) || [];
      
      // Return empty array until affirmation_reviews table is created
      console.warn("[affirmationReviewsService] affirmation_reviews table not yet created, returning empty array");
      return [];
    } catch (error) {
      console.error("[affirmationReviewsService] Error fetching reviews:", error);
      return [];
    }
  },

  /**
   * Get review statistics for a category
   */
  async getReviewStats(category: string): Promise<ReviewStats> {
    const { data, error } = await supabase
      .from("affirmation_reviews")
      .select("rating")
      .eq("affirmation_category", category);

    if (error) throw error;

    const reviews = data || [];
    const totalReviews = reviews.length;

    if (totalReviews === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
      };
    }

    const ratingDistribution = reviews.reduce((acc, review) => {
      acc[review.rating as keyof typeof acc]++;
      return acc;
    }, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });

    const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews;

    return {
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews,
      ratingDistribution
    };
  },

  /**
   * Get user's review for a specific category
   */
  async getUserReview(userId: string, category: string): Promise<AffirmationReview | null> {
    const { data, error } = await supabase
      .from("affirmation_reviews")
      .select("*")
      .eq("user_id", userId)
      .eq("affirmation_category", category)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  /**
   * Create or update a review
   */
  async upsertReview(
    userId: string,
    category: string,
    rating: number,
    reviewText?: string
  ): Promise<AffirmationReview> {
    const reviewData: AffirmationReviewInsert = {
      user_id: userId,
      affirmation_category: category,
      rating,
      review_text: reviewText || null,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from("affirmation_reviews")
      .upsert(reviewData, {
        onConflict: "user_id,affirmation_category"
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Delete a review
   */
  async deleteReview(userId: string, category: string): Promise<void> {
    const { error } = await supabase
      .from("affirmation_reviews")
      .delete()
      .eq("user_id", userId)
      .eq("affirmation_category", category);

    if (error) throw error;
  }
};
