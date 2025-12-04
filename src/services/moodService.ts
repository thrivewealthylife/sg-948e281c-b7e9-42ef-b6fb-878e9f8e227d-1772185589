import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type MoodLog = Database["public"]["Tables"]["mood_logs"]["Row"];
type MoodLogInsert = Database["public"]["Tables"]["mood_logs"]["Insert"];

export const moodService = {
  /**
   * Logs a new mood entry for a user.
   */
  async logMood(
    userId: string,
    mood: string,
    intensity?: number,
    context?: string,
    source?: string
  ): Promise<MoodLog> {
    const newLog: MoodLogInsert = {
      user_id: userId,
      mood,
      intensity,
      context,
      source,
    };

    const { data, error } = await supabase
      .from("mood_logs")
      .insert(newLog)
      .select("*")
      .single();

    if (error) {
      console.error("Error logging mood:", error);
      throw new Error("Failed to log mood.");
    }

    return data as MoodLog;
  },

  /**
   * Retrieves the most recent mood log for a user.
   */
  async getLatestMood(userId: string): Promise<string | null> {
    const { data, error } = await supabase
      .from("mood_logs")
      .select("mood")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (error || !data) {
      return null;
    }

    return data.mood;
  },

  /**
   * Retrieves mood history for a user within a specified date range.
   */
  async getMoodHistory(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<MoodLog[]> {
    const { data, error } = await supabase
      .from("mood_logs")
      .select("*")
      .eq("user_id", userId)
      .gte("created_at", startDate.toISOString())
      .lte("created_at", endDate.toISOString())
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error getting mood history:", error);
      throw new Error("Failed to retrieve mood history.");
    }

    return (data as MoodLog[]) || [];
  },

  /**
   * Retrieves all mood logs for a user, with optional limit.
   */
  async getAllUserMoods(
    userId: string,
    limit?: number
  ): Promise<MoodLog[]> {
    let query = supabase
      .from("mood_logs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (limit) {
      query = query.limit(limit);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error getting all user moods:", error);
      throw new Error("Failed to retrieve user moods.");
    }

    return (data as MoodLog[]) || [];
  },

  /**
   * Provides a summary of mood distribution over a period.
   */
  async getMoodSummary(
    userId: string,
    days: number = 30
  ): Promise<Record<string, number>> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const history = await this.getMoodHistory(userId, startDate, new Date());
    
    const summary = history.reduce((acc, log) => {
      acc[log.mood] = (acc[log.mood] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return summary;
  },
};