import { supabase } from "@/integrations/supabase/client";

// Types for practice content
export interface PracticeContent {
  id: string;
  title: string;
  description?: string;
  type: "meditation" | "affirmation" | "visualization" | "gratitude";
  duration_minutes?: number;
  audio_url?: string;
  text_content?: string;
  cover_image?: string;
}

export interface PillarPracticeContent {
  meditations: PracticeContent[];
  affirmations: PracticeContent[];
  visualizations: PracticeContent[];
  gratitude: PracticeContent[];
}

export const practiceContentService = {
  // Get practice content for a specific pillar
  async getPillarPracticeContent(pillarId: string): Promise<PillarPracticeContent> {
    const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
      this.getMeditationsForPillar(pillarId),
      this.getAffirmationsForPillar(pillarId),
      this.getVisualizationsForPillar(pillarId),
      this.getGratitudeForPillar(pillarId),
    ]);

    return {
      meditations,
      affirmations,
      visualizations,
      gratitude,
    };
  },

  // Get practice content for a specific lesson
  async getLessonPracticeContent(lessonId: string): Promise<PillarPracticeContent> {
    const [meditations, affirmations, visualizations, gratitude] = await Promise.all([
      this.getMeditationsForLesson(lessonId),
      this.getAffirmationsForLesson(lessonId),
      this.getVisualizationsForLesson(lessonId),
      this.getGratitudeForLesson(lessonId),
    ]);

    return {
      meditations,
      affirmations,
      visualizations,
      gratitude,
    };
  },

  // Meditation queries
  async getMeditationsForPillar(pillarId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("id, title, description, duration_minutes, audio_url")
      .eq("pillar_id", pillarId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching meditations for pillar:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "meditation" as const,
    }));
  },

  async getMeditationsForLesson(lessonId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("id, title, description, duration_minutes, audio_url")
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching meditations for lesson:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "meditation" as const,
    }));
  },

  // Affirmation queries
  async getAffirmationsForPillar(pillarId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .select("id, title, text, audio_url, cover_image")
      .eq("pillar_id", pillarId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching affirmations for pillar:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "affirmation" as const,
      text_content: item.text || undefined,
    }));
  },

  async getAffirmationsForLesson(lessonId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .select("id, title, text, audio_url, cover_image")
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching affirmations for lesson:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "affirmation" as const,
      text_content: item.text || undefined,
    }));
  },

  // Visualization queries
  async getVisualizationsForPillar(pillarId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("visualization_library")
      .select("id, title, description, duration_minutes, audio_url")
      .eq("pillar_id", pillarId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching visualizations for pillar:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "visualization" as const,
    }));
  },

  async getVisualizationsForLesson(lessonId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("visualization_library")
      .select("id, title, description, duration_minutes, audio_url")
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching visualizations for lesson:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "visualization" as const,
    }));
  },

  // Gratitude queries
  async getGratitudeForPillar(pillarId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("gratitude_library")
      .select("id, title, prompt, cover_image")
      .eq("pillar_id", pillarId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching gratitude for pillar:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "gratitude" as const,
      description: item.prompt || undefined,
    }));
  },

  async getGratitudeForLesson(lessonId: string): Promise<PracticeContent[]> {
    const { data, error } = await supabase
      .from("gratitude_library")
      .select("id, title, prompt, cover_image")
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching gratitude for lesson:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      type: "gratitude" as const,
      description: item.prompt || undefined,
    }));
  },
};