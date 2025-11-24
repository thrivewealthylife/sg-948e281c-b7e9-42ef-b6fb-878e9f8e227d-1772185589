import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { programService } from "./programService";
import { tarventService } from "./tarventService";

type UserProgress = Database["public"]["Tables"]["user_progress"]["Row"];
type UserProgressInsert = Database["public"]["Tables"]["user_progress"]["Insert"];
type UserProgressUpdate = Database["public"]["Tables"]["user_progress"]["Update"];

type ProgressWithPillar = UserProgress & {
    pillars: {
        id: string;
        name: string;
        slug: string;
        icon: string;
        total_levels: number;
    } | null;
    completion_percentage: number;
};

export const progressService = {
  async getUserProgress(userId: string): Promise<ProgressWithPillar[]> {
    const { data, error } = await supabase
      .from("user_progress")
      .select(`
        *,
        pillars!inner (
          id,
          name,
          slug,
          icon,
          total_levels
        )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    
    // Manually calculate completion percentage and ensure correct types
    const progressWithCompletion = data.map(item => {
      const pillarData = item.pillars as { total_levels: number } | null;
      return {
        ...item,
        completion_percentage: ((item.current_level || 0) / (pillarData?.total_levels || 10)) * 100,
        pillars: item.pillars as ProgressWithPillar['pillars'],
      };
    });

    return progressWithCompletion;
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

  async calculateStreak(userId: string): Promise<number> {
    const { data, error } = await supabase
      .from("daily_sessions")
      .select("session_date")
      .eq("user_id", userId)
      .eq("completed", true)
      .order("session_date", { ascending: false });

    if (error) {
      console.error("Error fetching sessions for streak calculation:", error);
      return 0;
    }

    if (!data || data.length === 0) {
      return 0;
    }

    const sessionDates = data.map(s => new Date(s.session_date + 'T00:00:00')); // Avoid timezone issues
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const uniqueDates = [...new Set(sessionDates.map(d => d.toDateString()))];

    // Check if today is in the list
    const todayStr = today.toDateString();
    if (uniqueDates.includes(todayStr)) {
        streak = 1;
        const currentDate = new Date(today);
        currentDate.setDate(currentDate.getDate() - 1);

        while (uniqueDates.includes(currentDate.toDateString())) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
        }
    } else {
        // If no session today, check for yesterday
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        if (uniqueDates.includes(yesterday.toDateString())) {
            streak = 1;
            const currentDate = new Date(yesterday);
            currentDate.setDate(currentDate.getDate() - 1);
            while (uniqueDates.includes(currentDate.toDateString())) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            }
        }
    }
    
    return streak;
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

    // Add program-based progress
    let programProgress = null;
    try {
      const enrollments = await programService.getUserEnrollments(userId);
      if (enrollments.length > 0) {
        // Use the first active enrollment (typically 6 Pillar Program)
        programProgress = enrollments[0];
      }
    } catch (error) {
      console.error("Error fetching program progress:", error);
    }

    return {
      totalSessions,
      currentStreak,
      longestStreak,
      activePillars: allProgress.length,
      programProgress
    };
  },

  /**
   * Get comprehensive stats including program progress
   */
  async getComprehensiveStats(userId: string) {
    const [basicProgress, enrollments] = await Promise.all([
      this.getTotalProgress(userId),
      programService.getUserEnrollments(userId)
    ]);

    return {
      ...basicProgress,
      programs: enrollments,
      totalModulesCompleted: enrollments.reduce(
        (sum, p) => sum + p.completed_modules,
        0
      ),
      totalModules: enrollments.reduce(
        (sum, p) => sum + p.total_modules,
        0
      )
    };
  },

  /**
   * Track activity completion and update pillar progress
   */
  async trackActivityCompletion(
    userId: string,
    pillarName: string,
    activityType: "meditation" | "affirmation" | "gratitude" | "journaling" | "visualization" | "habit"
  ): Promise<void> {
    try {
      const { data: pillars } = await supabase.from("pillars").select("id").eq("name", pillarName).single();
      if (!pillars) {
        console.warn(`Pillar with name "${pillarName}" not found. Cannot track progress.`);
        return;
      }
      const pillarId = pillars.id;

      // Get current progress
      const { data: progress } = await supabase
        .from("pillar_progress")
        .select("*")
        .eq("user_id", userId)
        .eq("pillar_id", pillarId)
        .single();

      if (progress) {
        // Update existing progress
        const newCompleted = progress.completed_activities + 1;
        const newPercentage = Math.min(
          Math.round((newCompleted / progress.total_activities) * 100),
          100
        );

        await supabase
          .from("pillar_progress")
          .update({
            completed_activities: newCompleted,
            progress_percentage: newPercentage,
            last_activity_date: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq("id", progress.id);

        // Track in Tarvent for segmentation
        void tarventService.trackPillarCompletion(
          userId,
          pillarName,
          newPercentage
        ).catch(err => console.error("[Tarvent] Failed to track pillar completion:", err));
      } else {
        // Create initial progress entry
        await supabase
          .from("pillar_progress")
          .insert({
            user_id: userId,
            pillar_id: pillarId,
            pillar_name: pillarName,
            completed_activities: 1,
            total_activities: 100,
            progress_percentage: 1,
            last_activity_date: new Date().toISOString()
          });
      }
    } catch (error) {
      console.error("Error tracking activity completion:", error);
    }
  },

  /**
   * Initialize pillar progress for new users
   */
  async initializePillarProgress(userId: string): Promise<void> {
    const { data: pillars } = await supabase.from("pillars").select("id, name");
    if (!pillars) return;

    const { data: existingProgress } = await supabase.from("pillar_progress").select("pillar_id").eq("user_id", userId);
    const existingPillarIds = existingProgress?.map(p => p.pillar_id) || [];

    const progressEntries = pillars
      .filter(p => !existingPillarIds.includes(p.id))
      .map(pillar => ({
        user_id: userId,
        pillar_id: pillar.id,
        pillar_name: pillar.name,
        completed_activities: 0,
        total_activities: 100, // Default total activities
        progress_percentage: 0
    }));

    if (progressEntries.length > 0) {
        await supabase
          .from("pillar_progress")
          .insert(progressEntries);
    }
  }
};
