import { supabase } from "@/integrations/supabase/client";

export interface MoodLog {
  id: string;
  user_id: string;
  mood: string;
  created_at: string;
  updated_at: string;
}

export const moodService = {
  /**
   * Log a user's current mood to the database
   */
  async logMood(userId: string, mood: string): Promise<MoodLog | null> {
    try {
      const { data, error } = await supabase
        .from("user_mood_logs")
        .insert({
          user_id: userId,
          mood: mood,
        })
        .select()
        .single();

      if (error) {
        console.error("Error logging mood:", error);
        return null;
      }

      return data as MoodLog;
    } catch (error) {
      console.error("Exception logging mood:", error);
      return null;
    }
  },

  /**
   * Get the user's most recent mood
   */
  async getLatestMood(userId: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from("user_mood_logs")
        .select("mood")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (error) {
        console.error("Error getting latest mood:", error);
        return null;
      }

      return data?.mood || null;
    } catch (error) {
      console.error("Exception getting latest mood:", error);
      return null;
    }
  },

  /**
   * Get mood logs for a specific date range
   */
  async getMoodHistory(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<MoodLog[]> {
    try {
      const { data, error } = await supabase
        .from("user_mood_logs")
        .select("*")
        .eq("user_id", userId)
        .gte("created_at", startDate)
        .lte("created_at", endDate)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error getting mood history:", error);
        return [];
      }

      return (data as MoodLog[]) || [];
    } catch (error) {
      console.error("Exception getting mood history:", error);
      return [];
    }
  },

  /**
   * Get today's mood logs
   */
  async getTodayMoods(userId: string): Promise<MoodLog[]> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startDate = today.toISOString();

      const { data, error } = await supabase
        .from("user_mood_logs")
        .select("*")
        .eq("user_id", userId)
        .gte("created_at", startDate)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error getting today's moods:", error);
        return [];
      }

      return (data as MoodLog[]) || [];
    } catch (error) {
      console.error("Exception getting today's moods:", error);
      return [];
    }
  },
};
