import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

export interface PillarProgress {
  id: string;
  user_id: string;
  pillar_id: string;
  pillar_name: string;
  progress_percentage: number;
  completed_activities: number;
  total_activities: number;
  last_activity_date: string;
  created_at: string;
  updated_at: string;
}

// Helper function to check if a string is a valid UUID
const isUuid = (str: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
};

export const pillarsService = {
  /**
   * Get all defined pillars
   */
  async getAllPillars(): Promise<Pillar[]> {
    const { data, error } = await supabase
      .from("pillars")
      .select("*")
      .order("id", { ascending: true });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get single pillar by slug or UUID
   * Automatically detects if input is a UUID and queries the appropriate column
   * Returns null if pillar not found instead of throwing error
   */
  async getPillarBySlug(slugOrId: string): Promise<Pillar | null> {
    // Detect if input is a UUID
    const isId = isUuid(slugOrId);
    
    const { data, error } = await supabase
      .from("pillars")
      .select("*")
      .eq(isId ? "id" : "slug", slugOrId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  /**
   * Get user's progress across all 6 pillars
   */
  async getPillarProgress(): Promise<PillarProgress[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { data, error } = await supabase
      .from("pillar_progress")
      .select("*")
      .eq("user_id", user.id)
      .order("pillar_id", { ascending: true });

    if (error) throw error;
    return (data as PillarProgress[]) || [];
  },

  /**
   * Update progress for a specific pillar
   */
  async updatePillarProgress(
    pillarId: string,
    pillarName: string,
    progressPercentage: number,
    completedActivities: number,
    totalActivities: number
  ): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { error } = await supabase
      .from("pillar_progress")
      .upsert({
        user_id: user.id,
        pillar_id: pillarId,
        pillar_name: pillarName,
        progress_percentage: progressPercentage,
        completed_activities: completedActivities,
        total_activities: totalActivities,
        last_activity_date: new Date().toISOString()
      });

    if (error) throw error;
  },

  /**
   * Calculate overall transformation progress across all pillars
   */
  async getOverallProgress(): Promise<number> {
    const progress = await this.getPillarProgress();
    if (progress.length === 0) return 0;

    const total = progress.reduce((sum, p) => sum + p.progress_percentage, 0);
    return Math.round(total / progress.length);
  }
};
