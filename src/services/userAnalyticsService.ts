
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export interface ActivityTimelineEntry {
  date: string;
  type: string;
  count: number;
  details?: string;
}

export interface CategoryUsage {
  category: string;
  count: number;
  lastUsed: string;
  trend: "up" | "down" | "stable";
}

export interface ProgressIndicator {
  id: string;
  title: string;
  current: number;
  target: number;
  percentage: number;
  icon: string;
  color: string;
}

export interface UserInsight {
  type: "success" | "info" | "warning" | "tip";
  title: string;
  message: string;
  action?: string;
}

export interface DashboardStats {
  totalActivities: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  totalMinutes: number;
  favoriteCategory: string;
  mostActiveDay: string;
  completionRate: number;
}

export interface ExportData {
  generatedAt: string;
  userId: string;
  stats: DashboardStats;
  activityTimeline: ActivityTimelineEntry[];
  categoryUsage: CategoryUsage[];
  progressIndicators: ProgressIndicator[];
  insights: UserInsight[];
}

export const userAnalyticsService = {
  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const [
      dailySessions,
      journeySessions,
      habits,
      gratitudeEntries,
      journalEntries,
      userProgress
    ] = await Promise.all([
      supabase.from("daily_sessions").select("*").eq("user_id", userId),
      supabase.from("user_journey_sessions").select("*").eq("user_id", userId),
      supabase.from("habit_completions").select("*").eq("user_id", userId),
      supabase.from("gratitude_entries").select("*").eq("user_id", userId),
      supabase.from("journal_entries").select("*").eq("user_id", userId),
      supabase.from("user_progress").select("*").eq("user_id", userId)
    ]);

    const allActivities = [
      ...(dailySessions.data || []),
      ...(journeySessions.data || []),
      ...(habits.data || []),
      ...(gratitudeEntries.data || []),
      ...(journalEntries.data || [])
    ];

    const totalActivities = allActivities.length;
    
    // Calculate streaks
    const activityDates = allActivities
      .map(a => a.created_at ? new Date(a.created_at).toDateString() : null)
      .filter((date): date is string => date !== null)
      .filter((v, i, a) => a.indexOf(v) === i)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const today = new Date().toDateString();
    
    for (let i = 0; i < activityDates.length; i++) {
      const date = new Date(activityDates[i]);
      const expectedDate = new Date();
      expectedDate.setDate(expectedDate.getDate() - i);
      
      if (date.toDateString() === expectedDate.toDateString()) {
        tempStreak++;
        if (i === 0 || activityDates[0] === today) {
          currentStreak = tempStreak;
        }
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 0;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak, currentStreak);

    // Calculate total minutes
    const totalMinutes = (dailySessions.data || []).reduce(
      (sum, s) => sum + (s.duration_minutes || 0),
      0
    ) + (journeySessions.data || []).reduce(
      (sum, s) => sum + (s.duration_minutes || 0),
      0
    );

    // Find favorite category
    const categoryCounts: Record<string, number> = {};
    (dailySessions.data || []).forEach(s => {
      categoryCounts[s.session_type] = (categoryCounts[s.session_type] || 0) + 1;
    });
    const favoriteCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "General";

    // Find most active day
    const dayCount: Record<string, number> = {};
    allActivities.forEach(a => {
      if (a.created_at) {
        const day = new Date(a.created_at).toLocaleDateString("en-US", { weekday: "long" });
        dayCount[day] = (dayCount[day] || 0) + 1;
      }
    });
    const mostActiveDay = Object.entries(dayCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "Monday";

    // Calculate completion rate
    const completedSessions = (dailySessions.data || []).filter(s => s.completed).length;
    const totalSessions = dailySessions.data?.length || 0;
    const completionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;

    return {
      totalActivities,
      currentStreak,
      longestStreak,
      activeDays: activityDates.length,
      totalMinutes,
      favoriteCategory,
      mostActiveDay,
      completionRate
    };
  },

  async getActivityTimeline(userId: string, period: "daily" | "weekly" | "monthly" = "weekly"): Promise<ActivityTimelineEntry[]> {
    const days = period === "daily" ? 7 : period === "weekly" ? 28 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      dailySessions,
      journeySessions,
      habits,
      gratitudeEntries,
      journalEntries
    ] = await Promise.all([
      supabase.from("daily_sessions").select("*").eq("user_id", userId).gte("created_at", startDate.toISOString()),
      supabase.from("user_journey_sessions").select("*").eq("user_id", userId).gte("created_at", startDate.toISOString()),
      supabase.from("habit_completions").select("*").eq("user_id", userId).gte("created_at", startDate.toISOString()),
      supabase.from("gratitude_entries").select("*").eq("user_id", userId).gte("created_at", startDate.toISOString()),
      supabase.from("journal_entries").select("*").eq("user_id", userId).gte("created_at", startDate.toISOString())
    ]);

    const timeline: Record<string, { [key: string]: number }> = {};

    const processActivities = (activities: any[], type: string) => {
      activities.forEach(activity => {
        if (activity.created_at) {
          const date = new Date(activity.created_at).toISOString().split("T")[0];
          if (!timeline[date]) timeline[date] = {};
          timeline[date][type] = (timeline[date][type] || 0) + 1;
        }
      });
    };

    processActivities(dailySessions.data || [], "Sessions");
    processActivities(journeySessions.data || [], "Journeys");
    processActivities(habits.data || [], "Habits");
    processActivities(gratitudeEntries.data || [], "Gratitude");
    processActivities(journalEntries.data || [], "Journal");

    return Object.entries(timeline)
      .map(([date, types]) => ({
        date,
        type: Object.keys(types).join(", "),
        count: Object.values(types).reduce((a, b) => a + b, 0),
        details: Object.entries(types).map(([k, v]) => `${k}: ${v}`).join(", ")
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  async getCategoryUsage(userId: string): Promise<CategoryUsage[]> {
    const [dailySessions, journeySessions] = await Promise.all([
      supabase.from("daily_sessions").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("user_journey_sessions").select("*").eq("user_id", userId).order("created_at", { ascending: false })
    ]);

    const categoryMap: Record<string, { count: number; lastUsed: string; previous: number }> = {};

    // Process daily sessions
    (dailySessions.data || []).forEach((session, index) => {
      const category = session.session_type || "General";
      if (!categoryMap[category]) {
        categoryMap[category] = { count: 0, lastUsed: session.created_at || new Date().toISOString(), previous: 0 };
      }
      categoryMap[category].count++;
      if (index >= (dailySessions.data?.length || 0) / 2) {
        categoryMap[category].previous++;
      }
    });

    // Process journey sessions
    (journeySessions.data || []).forEach((session, index) => {
      const category = session.journey_name || "Journey";
      if (!categoryMap[category]) {
        categoryMap[category] = { count: 0, lastUsed: session.created_at || new Date().toISOString(), previous: 0 };
      }
      categoryMap[category].count++;
      if (index >= (journeySessions.data?.length || 0) / 2) {
        categoryMap[category].previous++;
      }
    });

    return Object.entries(categoryMap)
      .map(([category, data]) => ({
        category,
        count: data.count,
        lastUsed: data.lastUsed,
        trend: data.count > data.previous ? "up" : data.count < data.previous ? "down" : "stable" as "up" | "down" | "stable"
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  },

  async getProgressIndicators(userId: string): Promise<ProgressIndicator[]> {
    const [userProgress, habits, stats] = await Promise.all([
      supabase.from("user_progress").select("*").eq("user_id", userId),
      supabase.from("habits").select("*, habit_completions(*)").eq("user_id", userId).eq("is_active", true),
      this.getDashboardStats(userId)
    ]);

    const indicators: ProgressIndicator[] = [];

    // Current streak milestone
    indicators.push({
      id: "streak",
      title: "Current Streak",
      current: stats.currentStreak,
      target: Math.max(stats.longestStreak, stats.currentStreak + 7),
      percentage: Math.min((stats.currentStreak / Math.max(stats.longestStreak, stats.currentStreak + 7)) * 100, 100),
      icon: "Flame",
      color: "#FF6B35"
    });

    // Total activities milestone
    const activityTarget = Math.ceil((stats.totalActivities + 1) / 100) * 100;
    indicators.push({
      id: "activities",
      title: "Total Activities",
      current: stats.totalActivities,
      target: activityTarget,
      percentage: (stats.totalActivities / activityTarget) * 100,
      icon: "Activity",
      color: "#4ECDC4"
    });

    // Time invested
    const timeTarget = Math.ceil((stats.totalMinutes + 1) / 60) * 60;
    indicators.push({
      id: "time",
      title: "Minutes Practiced",
      current: stats.totalMinutes,
      target: timeTarget,
      percentage: (stats.totalMinutes / timeTarget) * 100,
      icon: "Clock",
      color: "#95E1D3"
    });

    // Pillar progress
    (userProgress.data || []).forEach((progress, index) => {
      if (index < 3) {
        const pillarTarget = 10;
        indicators.push({
          id: `pillar-${progress.pillar_id}`,
          title: `Pillar Level`,
          current: progress.current_level || 1,
          target: pillarTarget,
          percentage: ((progress.current_level || 1) / pillarTarget) * 100,
          icon: "Target",
          color: ["#FFE66D", "#A8DADC", "#457B9D"][index]
        });
      }
    });

    return indicators;
  },

  async getPersonalizedInsights(userId: string): Promise<UserInsight[]> {
    const stats = await this.getDashboardStats(userId);
    const categoryUsage = await this.getCategoryUsage(userId);
    const insights: UserInsight[] = [];

    // Streak insights
    if (stats.currentStreak >= 7) {
      insights.push({
        type: "success",
        title: "🔥 Amazing Consistency!",
        message: `You're on a ${stats.currentStreak}-day streak! Keep the momentum going.`,
        action: "Continue your journey"
      });
    } else if (stats.currentStreak === 0) {
      insights.push({
        type: "info",
        title: "Start Your Streak Today",
        message: "Complete any practice to begin building consistency. Small steps lead to big changes!",
        action: "Start a practice"
      });
    }

    // Category diversity insight
    if (categoryUsage.length > 0) {
      const topCategory = categoryUsage[0];
      if (topCategory.count > stats.totalActivities * 0.6) {
        const otherCategories = categoryUsage.filter(c => c.category !== topCategory.category);
        if (otherCategories.length > 0) {
          insights.push({
            type: "tip",
            title: "Diversify Your Practice",
            message: `You love ${topCategory.category}! Try exploring ${otherCategories[0].category} to expand your growth.`,
            action: `Try ${otherCategories[0].category}`
          });
        }
      }
    }

    // Completion rate insight
    if (stats.completionRate < 70 && stats.totalActivities > 5) {
      insights.push({
        type: "warning",
        title: "Finish What You Start",
        message: `Your completion rate is ${Math.round(stats.completionRate)}%. Try shorter sessions to build consistency.`,
        action: "Try a quick session"
      });
    } else if (stats.completionRate >= 90) {
      insights.push({
        type: "success",
        title: "Exceptional Commitment!",
        message: `You complete ${Math.round(stats.completionRate)}% of your sessions. Your dedication is inspiring!`
      });
    }

    // Active days insight
    if (stats.activeDays >= 30) {
      insights.push({
        type: "success",
        title: "🌟 Milestone Achieved!",
        message: `You've been active for ${stats.activeDays} days! Your transformation is well underway.`
      });
    }

    // Time investment insight
    if (stats.totalMinutes >= 60) {
      const hours = Math.floor(stats.totalMinutes / 60);
      insights.push({
        type: "info",
        title: "Time Well Invested",
        message: `You've dedicated ${hours} hour${hours > 1 ? "s" : ""} to your growth. Every minute counts!`
      });
    }

    // Most active day insight
    if (stats.mostActiveDay) {
      insights.push({
        type: "tip",
        title: `${stats.mostActiveDay}s Work Best for You`,
        message: `You're most active on ${stats.mostActiveDay}s. Consider scheduling important practices then.`,
        action: "View schedule"
      });
    }

    return insights;
  },

  async exportUserData(userId: string): Promise<ExportData> {
    const [stats, activityTimeline, categoryUsage, progressIndicators, insights] = await Promise.all([
      this.getDashboardStats(userId),
      this.getActivityTimeline(userId, "monthly"),
      this.getCategoryUsage(userId),
      this.getProgressIndicators(userId),
      this.getPersonalizedInsights(userId)
    ]);

    return {
      generatedAt: new Date().toISOString(),
      userId,
      stats,
      activityTimeline,
      categoryUsage,
      progressIndicators,
      insights
    };
  }
};
