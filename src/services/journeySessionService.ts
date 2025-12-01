import { supabase } from "@/integrations/supabase/client";

export interface JourneySession {
  id: string;
  user_id: string;
  journey_name: string;
  journey_title: string;
  started_at: string;
  completed_at: string | null;
  duration_minutes: number | null;
  mood_before: string | null;
  mood_after: string | null;
  created_at: string;
  updated_at: string;
}

export const journeySessionService = {
  /**
   * Start a new journey session
   */
  async startJourneySession(
    userId: string,
    journeyName: string,
    journeyTitle: string,
    moodBefore?: string
  ): Promise<JourneySession | null> {
    try {
      console.log("[Journey Session] Starting journey session:", {
        userId,
        journeyName,
        journeyTitle,
        moodBefore,
      });

      const { data, error } = await supabase
        .from("user_journey_sessions")
        .insert({
          user_id: userId,
          journey_name: journeyName,
          journey_title: journeyTitle,
          mood_before: moodBefore || null,
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error("[Journey Session] Supabase error:", error);
        throw new Error(`Failed to create journey session: ${error.message}`);
      }

      console.log("[Journey Session] Successfully created:", data);
      return data as JourneySession;
    } catch (error) {
      console.error("[Journey Session] Exception:", error);
      throw error;
    }
  },

  /**
   * Complete a journey session
   */
  async completeJourneySession(
    sessionId: string,
    durationMinutes: number,
    moodAfter?: string
  ): Promise<JourneySession | null> {
    try {
      const { data, error } = await supabase
        .from("user_journey_sessions")
        .update({
          completed_at: new Date().toISOString(),
          duration_minutes: durationMinutes,
          mood_after: moodAfter || null,
        })
        .eq("id", sessionId)
        .select()
        .single();

      if (error) {
        console.error("Error completing journey session:", error);
        return null;
      }

      return data as JourneySession;
    } catch (error) {
      console.error("Exception completing journey session:", error);
      return null;
    }
  },

  /**
   * Get user's journey sessions
   */
  async getUserJourneySessions(
    userId: string,
    limit: number = 10
  ): Promise<JourneySession[]> {
    try {
      const { data, error } = await supabase
        .from("user_journey_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("started_at", { ascending: false })
        .limit(limit);

      if (error) {
        console.error("Error getting journey sessions:", error);
        return [];
      }

      return (data as JourneySession[]) || [];
    } catch (error) {
      console.error("Exception getting journey sessions:", error);
      return [];
    }
  },

  /**
   * Get incomplete journey sessions
   */
  async getIncompleteJourneySessions(
    userId: string
  ): Promise<JourneySession[]> {
    try {
      const { data, error } = await supabase
        .from("user_journey_sessions")
        .select("*")
        .eq("user_id", userId)
        .is("completed_at", null)
        .order("started_at", { ascending: false });

      if (error) {
        console.error("Error getting incomplete sessions:", error);
        return [];
      }

      return (data as JourneySession[]) || [];
    } catch (error) {
      console.error("Exception getting incomplete sessions:", error);
      return [];
    }
  },

  /**
   * Get today's completed journey sessions
   */
  async getTodayCompletedSessions(userId: string): Promise<JourneySession[]> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startDate = today.toISOString();

      const { data, error } = await supabase
        .from("user_journey_sessions")
        .select("*")
        .eq("user_id", userId)
        .not("completed_at", "is", null)
        .gte("completed_at", startDate)
        .order("completed_at", { ascending: false });

      if (error) {
        console.error("Error getting today's completed sessions:", error);
        return [];
      }

      return (data as JourneySession[]) || [];
    } catch (error) {
      console.error("Exception getting today's completed sessions:", error);
      return [];
    }
  },
};
