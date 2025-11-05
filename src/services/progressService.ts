
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type UserProgress = Database["public"]["Tables"]["user_progress"]["Row"];
type UserProgressInsert = Database["public"]["Tables"]["user_progress"]["Insert"];
type UserProgressUpdate = Database["public"]["Tables"]["user_progress"]["Update"];

export const progressService = {
  async getUserProgress(userId: string) {
    const { data, error } = await supabase
      .from("user_progress")
      .select(`
        *,
        pillars!user_progress_pillar_id_fkey (
          id,
          name,
          slug,
          icon
        )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data;
  },

  async getUserProgressByPillar(userId: string, pillarId: string) {
    const { data, error } = await supabase
      .from("user_progress")
      .select(`
        *,
        pillars!user_progress_pillar_id_fkey (
          id,
          name,
          slug,
          icon
        )
      `)
      .eq("user_id", userId)
      .eq("pillar_id", pillarId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data;
  },

  async initializeProgress(userId: string, pillarId: string) {
    const { data, error } = await supabase
      .from("user_progress")
      .insert({
        user_id: userId,
        pillar_id: pillarId,
        current_level: 1,
        total_sessions_completed: 0,
        streak_count: 0,
        longest_streak: 0
      })
      .select()
      .single();

    if (error) throw error;
    return data as UserProgress;
  },

  async updateProgress(userId: string, pillarId: string, updates: UserProgressUpdate) {
    const { data, error } = await supabase
      .from("user_progress")
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq("user_id", userId)
      .eq("pillar_id", pillarId)
      .select()
      .single();

    if (error) throw error;
    return data as UserProgress;
  },

  async updateStreak(userId: string, pillarId: string) {
    const progress = await this.getUserProgressByPillar(userId, pillarId);
    
    if (!progress) {
      return await this.initializeProgress(userId, pillarId);
    }

    const today = new Date().toDateString();
    const lastSession = progress.last_session_date 
      ? new Date(progress.last_session_date).toDateString() 
      : null;

    let newStreakCount = progress.streak_count || 0;
    
    if (lastSession === today) {
      return progress;
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();

    if (lastSession === yesterdayStr) {
      newStreakCount += 1;
    } else if (lastSession !== today) {
      newStreakCount = 1;
    }

    const newLongestStreak = Math.max(
      progress.longest_streak || 0,
      newStreakCount
    );

    return await this.updateProgress(userId, pillarId, {
      streak_count: newStreakCount,
      longest_streak: newLongestStreak,
      last_session_date: new Date().toISOString(),
      total_sessions_completed: (progress.total_sessions_completed || 0) + 1
    });
  },

  async getTotalProgress(userId: string) {
    const allProgress = await this.getUserProgress(userId);
    
    const totalSessions = allProgress.reduce(
      (sum, p) => sum + (p.total_sessions_completed || 0), 
      0
    );
    
    const currentStreak = Math.max(
      ...allProgress.map(p => p.streak_count || 0),
      0
    );
    
    const longestStreak = Math.max(
      ...allProgress.map(p => p.longest_streak || 0),
      0
    );

    return {
      totalSessions,
      currentStreak,
      longestStreak,
      activePillars: allProgress.length
    };
  }
};
