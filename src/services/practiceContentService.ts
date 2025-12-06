import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { contentAnalyticsService } from "./contentAnalyticsService";

/**
 * PRACTICE CONTENT SERVICE
 * 
 * Manages practice content associated with pillars:
 * - Meditations
 * - Affirmations
 * - Visualizations
 * - Gratitude prompts
 */

type GratitudeLibraryRow = Database["public"]["Tables"]["gratitude_library"]["Row"];
type MeditationLibraryRow = Database["public"]["Tables"]["meditation_library"]["Row"];
type VisualizationLibraryRow = Database["public"]["Tables"]["visualization_library"]["Row"];
type AffirmationLibraryRow = Database["public"]["Tables"]["affirmation_library"]["Row"];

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
   * Track content view for analytics
   */
  async trackContentView(
    contentId: string,
    contentType: 'meditation' | 'affirmation' | 'visualization' | 'gratitude',
    language?: string
  ): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      await contentAnalyticsService.trackEvent({
        content_id: contentId,
        content_type: contentType,
        user_id: user?.id,
        event_type: 'view',
        language: language || 'en'
      });
    } catch (error) {
      console.error('[PracticeContent] Error tracking view:', error);
    }
  },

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
   * Get all practice content for a specific lesson
   */
  async getLessonPracticeContent(lessonId: string): Promise<PracticeContent> {
    try {
      const { data: associations, error } = await supabase
        .from("lesson_practice_content")
        .select("practice_id, practice_type")
        .eq("lesson_id", lessonId);

      if (error) {
        console.error("[PracticeContent] Error loading lesson practice associations:", error);
        return { meditations: [], affirmations: [], visualizations: [], gratitude: [] };
      }

      const practiceIds = {
        meditation: associations.filter(a => a.practice_type === 'meditation').map(a => a.practice_id),
        affirmation: associations.filter(a => a.practice_type === 'affirmation').map(a => a.practice_id),
        visualization: associations.filter(a => a.practice_type === 'visualization').map(a => a.practice_id),
        gratitude: associations.filter(a => a.practice_type === 'gratitude').map(a => a.practice_id),
      };

      const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
        practiceIds.meditation.length > 0 ? supabase.from("meditation_library").select("*").in("id", practiceIds.meditation).then(res => res.data) : [],
        practiceIds.affirmation.length > 0 ? supabase.from("affirmation_library").select("*").in("id", practiceIds.affirmation).then(res => res.data) : [],
        practiceIds.visualization.length > 0 ? supabase.from("visualization_library").select("*").in("id", practiceIds.visualization).then(res => res.data) : [],
        practiceIds.gratitude.length > 0 ? supabase.from("gratitude_library").select("*").in("id", practiceIds.gratitude).then(res => res.data) : [],
      ]);

      return {
        meditations: (meditations as MeditationLibraryRow[] || []).map(item => ({
          id: item.id,
          title: item.title || "Untitled",
          description: item.description || undefined,
          category: item.category || undefined,
          duration_minutes: item.duration ? parseInt(item.duration) : undefined,
          audio_url: item.audio_url || undefined,
          image_url: item.image_url || undefined,
          pillar_id: item.pillar_id || undefined
        })),
        affirmations: (affirmations as AffirmationLibraryRow[] || []).map(item => ({
          id: item.id,
          title: item.title || "Untitled",
          text_content: item.content || undefined,
          category: item.category || undefined,
          audio_url: item.audio_url || undefined,
          image_url: item.image_url || undefined,
          pillar_id: item.pillar_id || undefined
        })),
        visualizations: (visualizations as VisualizationLibraryRow[] || []).map(item => ({
          id: item.id,
          title: item.title || "Untitled",
          description: item.description || undefined,
          category: item.category || undefined,
          duration_minutes: item.duration ? parseInt(item.duration) : undefined,
          audio_url: item.audio_url || undefined,
          video_url: item.video_url || undefined,
          image_url: item.image_url || undefined,
          pillar_id: item.pillar_id || undefined
        })),
        gratitude: (gratitude as GratitudeLibraryRow[] || []).map(item => ({
          id: item.id,
          title: item.prompt || "Untitled",
          prompt: item.prompt || undefined,
          category: item.category || undefined,
          audio_url: item.audio_url || undefined,
          image_url: item.image_url || undefined,
          pillar_id: item.pillar_id || undefined
        })),
      };

    } catch (error) {
      console.error("[PracticeContent] Error loading lesson content:", error);
      return { meditations: [], affirmations: [], visualizations: [], gratitude: [] };
    }
  },

  /**
   * Get meditations for a pillar
   */
  async getPillarMeditations(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("id, title, description, category, duration, audio_url, image_url, pillar_id")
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
      image_url: item.image_url || undefined,
      pillar_id: item.pillar_id || undefined,
    }));
  },

  /**
   * Get affirmations for a pillar
   */
  async getPillarAffirmations(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .select("id, title, content, category, audio_url, image_url, pillar_id")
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
      image_url: item.image_url || undefined,
      pillar_id: item.pillar_id || undefined,
    }));
  },

  /**
   * Get visualizations for a pillar
   */
  async getPillarVisualizations(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("visualization_library")
      .select("id, title, description, category, duration, audio_url, video_url, image_url, pillar_id")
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
      image_url: item.image_url || undefined,
      pillar_id: item.pillar_id || undefined,
    }));
  },

  /**
   * Get gratitude prompts for a pillar
   */
  async getPillarGratitude(pillarId: string): Promise<PracticeItem[]> {
    const { data, error } = await supabase
      .from("gratitude_library")
      .select("id, prompt, category, audio_url, image_url, pillar_id")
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
      image_url: item.image_url || undefined,
      pillar_id: item.pillar_id || undefined,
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
      const { data: recentPractices, error: historyError } = await supabase
        .from("user_practice_history")
        .select("practice_id, practice_type")
        .eq("user_id", userId)
        .order("practiced_at", { ascending: false })
        .limit(10);
      
      if (historyError) {
        console.error("[PracticeContent] Error fetching practice history:", historyError);
      }

      const recentIds = recentPractices?.map(p => p.practice_id) || [];

      let targetPillarId = pillarId;
      if (!targetPillarId) {
        const { data: goals } = await supabase
          .from("user_goals")
          .select("primary_focus_pillar_id")
          .eq("user_id", userId)
          .maybeSingle();
        
        targetPillarId = goals?.primary_focus_pillar_id || undefined;
      }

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
