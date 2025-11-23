import { supabase } from "@/integrations/supabase/client";
import { PostgrestError } from "@supabase/supabase-js";

// Types for practice content
export interface PracticeItem {
  id: string;
  title: string;
  description?: string;
  duration?: string;
  duration_minutes?: number;
  text_content?: string; // For affirmations (from 'content' column)
  prompt?: string; // For gratitude
  audio_url?: string;
  image_url?: string;
  video_url?: string;
  pillar_id?: string;
}

export interface PracticeContent {
  meditations: PracticeItem[];
  affirmations: PracticeItem[];
  visualizations: PracticeItem[];
  gratitude: PracticeItem[];
}

// Helper to safely fetch data and return an empty array on error
async function safeQuery<T>(
  query: PromiseLike<{ data: T[] | null; error: PostgrestError | null }>
): Promise<T[]> {
  try {
    const { data, error } = await query;
    if (error) {
      console.error("Error fetching practice content:", error.message);
      return [];
    }
    return data || [];
  } catch (err) {
    if (err instanceof Error) {
      console.error("Unhandled error in safeQuery:", err.message);
    } else {
      console.error("An unknown error occurred in safeQuery", err);
    }
    return [];
  }
}

export const practiceContentService = {
  /**
   * Fetches all practice content related to a specific Pillar.
   */
  async getPillarPracticeContent(pillarId: string): Promise<PracticeContent> {
    if (!pillarId) {
      return { meditations: [], affirmations: [], visualizations: [], gratitude: [] };
    }

    const meditationsQuery = supabase.from("meditation_library").select("*").eq("pillar_id", pillarId);
    const affirmationsQuery = supabase.from("affirmation_library").select("id, title, text_content:content, image_url").eq("pillar_id", pillarId);
    const visualizationsQuery = supabase.from("visualization_library").select("*").eq("pillar_id", pillarId);
    const gratitudeQuery = supabase.from("gratitude_library").select("id, title:prompt, prompt, image_url").eq("pillar_id", pillarId);

    const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
      safeQuery(meditationsQuery),
      safeQuery(affirmationsQuery),
      safeQuery(visualizationsQuery),
      safeQuery(gratitudeQuery),
    ]);

    return { 
      meditations: meditations as PracticeItem[], 
      affirmations: affirmations as PracticeItem[], 
      visualizations: visualizations as PracticeItem[], 
      gratitude: gratitude as PracticeItem[] 
    };
  },

  /**
   * Fetches all practice content related to a specific Lesson.
   */
  async getLessonPracticeContent(lessonId: string): Promise<PracticeContent> {
    if (!lessonId) {
      return { meditations: [], affirmations: [], visualizations: [], gratitude: [] };
    }

    const meditationsQuery = supabase.from("meditation_library").select("*").eq("lesson_id", lessonId);
    const affirmationsQuery = supabase.from("affirmation_library").select("id, title, text_content:content, image_url").eq("lesson_id", lessonId);
    const visualizationsQuery = supabase.from("visualization_library").select("*").eq("lesson_id", lessonId);
    const gratitudeQuery = supabase.from("gratitude_library").select("id, title:prompt, prompt, image_url").eq("lesson_id", lessonId);
    
    const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
      safeQuery(meditationsQuery),
      safeQuery(affirmationsQuery),
      safeQuery(visualizationsQuery),
      safeQuery(gratitudeQuery),
    ]);

    return { 
      meditations: meditations as PracticeItem[], 
      affirmations: affirmations as PracticeItem[], 
      visualizations: visualizations as PracticeItem[], 
      gratitude: gratitude as PracticeItem[] 
    };
  },
};
