import { supabase } from "@/integrations/supabase/client";

// Types for practice content
export interface PracticeItem {
  id: string;
  title: string;
  description?: string;
  duration_minutes?: number;
  text_content?: string; // For affirmations
  prompt?: string; // For gratitude
}

export interface PillarPracticeContent {
  meditations: PracticeItem[];
  affirmations: PracticeItem[];
  visualizations: PracticeItem[];
  gratitude: PracticeItem[];
}

export const practiceContentService = {
  /**
   * Fetches all practice content related to a specific Pillar.
   * This is resilient and will return empty arrays for content types that fail to load.
   */
  async getPillarPracticeContent(pillarId: string): Promise<PillarPracticeContent> {
    if (!pillarId) {
      return { meditations: [], affirmations: [], visualizations: [], gratitude: [] };
    }

    const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
      supabase.from("meditation_library").select("*").eq("pillar_id", pillarId)
        .then(({ data }) => data || [])
        .catch(err => {
          console.error("Error fetching pillar meditations:", err);
          return [];
        }),
      
      supabase.from("affirmation_library").select("id, title, text_content").eq("pillar_id", pillarId)
        .then(({ data }) => data || [])
        .catch(err => {
          console.error("Error fetching pillar affirmations:", err);
          return [];
        }),

      supabase.from("visualization_library").select("*").eq("pillar_id", pillarId)
        .then(({ data }) => data || [])
        .catch(err => {
          console.error("Error fetching pillar visualizations:", err);
          return [];
        }),

      supabase.from("gratitude_library").select("id, title:prompt, description").eq("pillar_id", pillarId)
        .then(({ data }) => data?.map(item => ({ ...item, prompt: item.title })) || []) // Keep component compatibility
        .catch(err => {
          console.error("Error fetching pillar gratitude prompts:", err);
          return [];
        }),
    ]);

    return {
      meditations,
      affirmations,
      visualizations,
      gratitude: gratitude.map(g => ({...g, title: g.prompt || ''})) // ensure title exists
    };
  },

  /**
   * Fetches all practice content related to a specific Lesson.
   * This is resilient and will return empty arrays for content types that fail to load.
   */
  async getLessonPracticeContent(lessonId: string): Promise<PillarPracticeContent> {
    if (!lessonId) {
      return { meditations: [], affirmations: [], visualizations: [], gratitude: [] };
    }

    const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
      supabase.from("meditation_library").select("*").eq("lesson_id", lessonId)
        .then(({ data }) => data || [])
        .catch(err => {
          console.error("Error fetching lesson meditations:", err);
          return [];
        }),

      supabase.from("affirmation_library").select("id, title, text_content").eq("lesson_id", lessonId)
        .then(({ data }) => data || [])
        .catch(err => {
          console.error("Error fetching lesson affirmations:", err);
          return [];
        }),
        
      supabase.from("visualization_library").select("*").eq("lesson_id", lessonId)
        .then(({ data }) => data || [])
        .catch(err => {
          console.error("Error fetching lesson visualizations:", err);
          return [];
        }),

      supabase.from("gratitude_library").select("id, title:prompt, description").eq("lesson_id", lessonId)
        .then(({ data }) => data?.map(item => ({ ...item, prompt: item.title })) || []) // Keep component compatibility
        .catch(err => {
          console.error("Error fetching lesson gratitude prompts:", err);
          return [];
        }),
    ]);

    return {
      meditations,
      affirmations,
      visualizations,
      gratitude: gratitude.map(g => ({...g, title: g.prompt || ''})) // ensure title exists
    };
  },
};
