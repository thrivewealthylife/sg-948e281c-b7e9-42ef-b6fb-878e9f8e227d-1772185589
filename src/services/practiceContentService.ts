
import { supabase } from "@/integrations/supabase/client";

/**
 * PRACTICE CONTENT SERVICE
 * 
 * Manages practice content associated with pillars:
 * - Meditations
 * - Affirmations
 * - Visualizations
 * - Gratitude prompts
 */

export interface PracticeItem {
  id: string;
  title: string;
  description?: string;
  category?: string;
  duration_minutes?: number;
  audio_url?: string;
  video_url?: string;
  image_url?: string;
  text_content?: string;
  prompt?: string;
  pillar_id?: string;
}

export interface PracticeContent {
  meditations: PracticeItem[];
  affirmations: PracticeItem[];
  visualizations: PracticeItem[];
  gratitude: PracticeItem[];
}

export const practiceContentService = {
  /**
   * Get all practice content for a specific pillar
   */
  async getPillarPracticeContent(pillarId: string): Promise<PracticeContent> {
    try {
      const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
        this.getPillarMeditations(pillarId),
        this.getPillarAffirmations(pillarId),
        this.getPillarVisualizations(pillarId),
        this.getPillarGratitude(pillarId)
      ]);

      return {
        meditations,
        affirmations,
        visualizations,
        gratitude
      };
    } catch (error) {
      console.error("[PracticeContent] Error loading pillar content:", error);
      return {
        meditations: [],
        affirmations: [],
        visualizations: [],
        gratitude: []
      };
    }
  },

  /**
   * Get meditations for a pillar
   */
  async getPillarMeditations(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("id, title, description, category, duration, audio_url, image_url")
      .eq("pillar_id", pillarId)
      .eq("is_active", true);

    if (error) {
      console.error("[PracticeContent] Error loading meditations:", error);
      return [];
    }

    return (data || []).map(item => ({
      id: item.id,
      title: item.title || "Untitled Meditation",
      description: item.description || undefined,
      category: item.category || undefined,
      duration_minutes: item.duration ? parseInt(item.duration) : undefined,
      audio_url: item.audio_url || undefined,
      image_url: item.image_url || undefined
    }));
  },

  /**
   * Get affirmations for a pillar
   */
  async getPillarAffirmations(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .select("id, title, content, category, audio_url, image_url")
      .eq("pillar_id", pillarId)
      .eq("is_active", true);

    if (error) {
      console.error("[PracticeContent] Error loading affirmations:", error);
      return [];
    }

    return (data || []).map(item => ({
      id: item.id,
      title: item.title || "Untitled Affirmation",
      text_content: item.content || undefined,
      category: item.category || undefined,
      audio_url: item.audio_url || undefined,
      image_url: item.image_url || undefined
    }));
  },

  /**
   * Get visualizations for a pillar
   */
  async getPillarVisualizations(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("visualization_library")
      .select("id, title, description, category, duration, audio_url, video_url, image_url")
      .eq("pillar_id", pillarId)
      .eq("is_active", true);

    if (error) {
      console.error("[PracticeContent] Error loading visualizations:", error);
      return [];
    }

    return (data || []).map(item => ({
      id: item.id,
      title: item.title || "Untitled Visualization",
      description: item.description || undefined,
      category: item.category || undefined,
      duration_minutes: item.duration ? parseInt(item.duration) : undefined,
      audio_url: item.audio_url || undefined,
      video_url: item.video_url || undefined,
      image_url: item.image_url || undefined
    }));
  },

  /**
   * Get gratitude prompts for a pillar
   */
  async getPillarGratitude(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("gratitude_library")
      .select("id, prompt, category, audio_url, image_url")
      .eq("pillar_id", pillarId)
      .eq("is_active", true);

    if (error) {
      console.error("[PracticeContent] Error loading gratitude:", error);
      return [];
    }

    return (data || []).map(item => ({
      id: item.id,
      title: item.prompt || "Untitled Prompt",
      prompt: item.prompt || undefined,
      category: item.category || undefined,
      audio_url: item.audio_url || undefined,
      image_url: item.image_url || undefined
    }));
  },

  /**
   * Get recommended practice for user based on their context
   */
  async getRecommendedPractice(
    userId: string,
    pillarId?: string
  ): Promise<PracticeItem | null> {
    try {
      // Get user's recent practices to avoid repetition
      const { data: recentPractices } = await supabase
        .from("user_practice_history")
        .select("practice_id, practice_type")
        .eq("user_id", userId)
        .order("practiced_at", { ascending: false })
        .limit(10);

      const recentIds = recentPractices?.map(p => p.practice_id) || [];

      // Get user's primary focus pillar if not specified
      let targetPillarId = pillarId;
      if (!targetPillarId) {
        const { data: goals } = await supabase
          .from("user_goals")
          .select("primary_focus_pillar_id")
          .eq("user_id", userId)
          .maybeSingle();
        
        targetPillarId = goals?.primary_focus_pillar_id || undefined;
      }

      // Get random practice from target pillar, excluding recent ones
      if (targetPillarId) {
        const content = await this.getPillarPracticeContent(targetPillarId);
        const allPractices = [
          ...content.meditations,
          ...content.affirmations,
          ...content.visualizations,
          ...content.gratitude
        ];

        const untriedPractices = allPractices.filter(p => !recentIds.includes(p.id));
        
        if (untriedPractices.length > 0) {
          const randomIndex = Math.floor(Math.random() * untriedPractices.length);
          return untriedPractices[randomIndex];
        }
      }

      return null;
    } catch (error) {
      console.error("[PracticeContent] Error getting recommendation:", error);
      return null;
    }
  }
};
