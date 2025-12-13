import { supabase } from "@/integrations/supabase/client";
import { unifiedAIBrain } from "./unifiedAIBrain";

// Define simplified CoachingTask type
export type CoachingTask = "general_chat" | "content_recommendation" | "guided_exercise";

/**
 * ANALYTICS & LOGGING HUB
 * 
 * Centralized analytics, monitoring, and insights for the AI system.
 * Tracks all interactions, performance metrics, and user engagement.
 * 
 * Features:
 * - Real-time interaction logging
 * - Performance monitoring
 * - User engagement analytics
 * - Task distribution insights
 * - Error tracking and debugging
 * - Usage reports and dashboards
 */

export interface InteractionLog {
  id: string;
  userId: string;
  sessionId: string;
  task: CoachingTask;
  userMessage: string;
  aiResponse: string;
  confidence: number;
  responseTime: number;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface PerformanceMetrics {
  totalInteractions: number;
  avgResponseTime: number;
  avgConfidence: number;
  successRate: number;
  errorRate: number;
  topTasks: { task: CoachingTask; count: number }[];
  dailyVolume: { date: string; count: number }[];
}

export interface UserEngagement {
  userId: string;
  userName: string;
  totalSessions: number;
  totalMessages: number;
  avgSessionLength: number;
  favoriteTask: CoachingTask;
  lastActive: string;
  streakDays: number;
}

export interface SystemHealth {
  status: "healthy" | "degraded" | "down";
  uptime: number;
  avgResponseTime: number;
  errorRate: number;
  activeUsers: number;
  queuedRequests: number;
  lastChecked: string;
}

class AnalyticsHubService {
  /**
   * Log AI interaction with full context
   */
  async logInteraction(
    userId: string,
    sessionId: string,
    task: CoachingTask,
    userMessage: string,
    aiResponse: string,
    options?: {
      confidence?: number;
      responseTime?: number;
      sources?: string[];
      error?: string;
      pillarSlug?: string;
      metadata?: Record<string, unknown>;
    }
  ): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from("ai_coaching_sessions")
        .insert({
          user_id: userId,
          user_message: userMessage,
          ai_response: aiResponse,
          session_date: new Date().toISOString(),
          metadata: {
            sessionId,
            task,
            confidence: options?.confidence,
            responseTime: options?.responseTime,
            sources: options?.sources,
            error: options?.error,
            pillarSlug: options?.pillarSlug,
            ...options?.metadata
          }
        })
        .select("id")
        .single();

      if (error) throw error;
      return data?.id || null;
    } catch (error) {
      console.error("[AnalyticsHub] Error logging interaction:", error);
      return null;
    }
  }

  /**
   * Get system-wide performance metrics
   */
  async getPerformanceMetrics(
    timeRange?: { startDate: string; endDate: string }
  ): Promise<PerformanceMetrics> {
    try {
      let query = supabase
        .from("ai_coaching_sessions")
        .select("metadata, session_date, created_at");

      if (timeRange) {
        query = query
          .gte("session_date", timeRange.startDate)
          .lte("session_date", timeRange.endDate);
      }

      const { data: sessions } = await query;

      if (!sessions || sessions.length === 0) {
        return {
          totalInteractions: 0,
          avgResponseTime: 0,
          avgConfidence: 0,
          successRate: 0,
          errorRate: 0,
          topTasks: [],
          dailyVolume: []
        };
      }

      // Calculate metrics
      const totalInteractions = sessions.length;
      let totalResponseTime = 0;
      let totalConfidence = 0;
      let errors = 0;
      const taskCounts: Record<string, number> = {};
      const dailyCounts: Record<string, number> = {};

      sessions.forEach(session => {
        const meta = session.metadata as any;

        if (meta?.responseTime) {
          totalResponseTime += meta.responseTime;
        }

        if (meta?.confidence) {
          totalConfidence += meta.confidence;
        }

        if (meta?.error) {
          errors++;
        }

        if (meta?.task) {
          taskCounts[meta.task] = (taskCounts[meta.task] || 0) + 1;
        }

        const date = new Date(session.session_date || session.created_at).toISOString().split("T")[0];
        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
      });

      const avgResponseTime = totalResponseTime / totalInteractions;
      const avgConfidence = totalConfidence / sessions.filter(s => (s.metadata as any)?.confidence).length;
      const successRate = ((totalInteractions - errors) / totalInteractions) * 100;
      const errorRate = (errors / totalInteractions) * 100;

      const topTasks = Object.entries(taskCounts)
        .map(([task, count]) => ({ task: task as CoachingTask, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      const dailyVolume = Object.entries(dailyCounts)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return {
        totalInteractions,
        avgResponseTime: Math.round(avgResponseTime),
        avgConfidence: Math.round(avgConfidence * 100) / 100,
        successRate: Math.round(successRate * 100) / 100,
        errorRate: Math.round(errorRate * 100) / 100,
        topTasks,
        dailyVolume
      };
    } catch (error) {
      console.error("[AnalyticsHub] Error getting performance metrics:", error);
      return {
        totalInteractions: 0,
        avgResponseTime: 0,
        avgConfidence: 0,
        successRate: 0,
        errorRate: 0,
        topTasks: [],
        dailyVolume: []
      };
    }
  }

  /**
   * Get user engagement analytics
   */
  async getUserEngagement(
    userId?: string,
    options?: { limit?: number }
  ): Promise<UserEngagement[]> {
    try {
      let query = supabase
        .from("ai_coaching_sessions")
        .select(`
          user_id,
          metadata,
          session_date,
          profiles!inner(full_name)
        `);

      if (userId) {
        query = query.eq("user_id", userId);
      }

      const { data: sessions } = await query;

      if (!sessions || sessions.length === 0) return [];

      // Group by user
      const userStats: Record<string, {
        userId: string;
        userName: string;
        sessions: Set<string>;
        messages: number;
        tasks: Record<string, number>;
        lastActive: string;
      }> = {};

      sessions.forEach(session => {
        const userId = session.user_id;
        if (!userStats[userId]) {
          userStats[userId] = {
            userId,
            userName: (session.profiles as any)?.full_name || "Unknown User",
            sessions: new Set(),
            messages: 0,
            tasks: {},
            lastActive: session.session_date || ""
          };
        }

        const meta = session.metadata as any;
        if (meta?.sessionId) {
          userStats[userId].sessions.add(meta.sessionId);
        }

        userStats[userId].messages++;

        if (meta?.task) {
          userStats[userId].tasks[meta.task] = (userStats[userId].tasks[meta.task] || 0) + 1;
        }

        if (session.session_date > userStats[userId].lastActive) {
          userStats[userId].lastActive = session.session_date || "";
        }
      });

      // Get streak data
      const { data: progressData } = await supabase
        .from("user_progress")
        .select("user_id, streak_count")
        .in("user_id", Object.keys(userStats));

      const streakMap: Record<string, number> = {};
      progressData?.forEach(p => {
        streakMap[p.user_id] = p.streak_count || 0;
      });

      // Convert to array
      const engagement: UserEngagement[] = Object.values(userStats).map(user => {
        const favoriteTask = Object.entries(user.tasks)
          .sort((a, b) => b[1] - a[1])[0]?.[0] as CoachingTask || "general_chat";

        return {
          userId: user.userId,
          userName: user.userName,
          totalSessions: user.sessions.size,
          totalMessages: user.messages,
          avgSessionLength: Math.round(user.messages / user.sessions.size),
          favoriteTask,
          lastActive: user.lastActive,
          streakDays: streakMap[user.userId] || 0
        };
      });

      return engagement
        .sort((a, b) => b.totalMessages - a.totalMessages)
        .slice(0, options?.limit || 100);
    } catch (error) {
      console.error("[AnalyticsHub] Error getting user engagement:", error);
      return [];
    }
  }

  /**
   * Get system health status
   */
  async getSystemHealth(): Promise<SystemHealth> {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      // Recent interactions
      const { data: recentSessions } = await supabase
        .from("ai_coaching_sessions")
        .select("metadata, created_at")
        .gte("created_at", oneHourAgo.toISOString());

      // Active users
      const { data: activeUsers, error: activeUsersError } = await supabase
        .from("ai_coaching_sessions")
        .select("user_id", { count: "exact", head: false })
        .gte("created_at", oneHourAgo.toISOString());

      const uniqueUsers = activeUsers ? new Set(activeUsers.map(s => s.user_id)).size : 0;

      // Calculate metrics
      let totalResponseTime = 0;
      let errors = 0;

      recentSessions?.forEach(session => {
        const meta = session.metadata as any;
        if (meta?.responseTime) {
          totalResponseTime += meta.responseTime;
        }
        if (meta?.error) {
          errors++;
        }
      });

      const avgResponseTime = recentSessions && recentSessions.length > 0
        ? totalResponseTime / recentSessions.length
        : 0;

      const errorRate = recentSessions && recentSessions.length > 0
        ? (errors / recentSessions.length) * 100
        : 0;

      // Determine status
      let status: "healthy" | "degraded" | "down" = "healthy";
      if (errorRate > 10 || avgResponseTime > 5000) {
        status = "degraded";
      }
      if (errorRate > 50 || avgResponseTime > 15000) {
        status = "down";
      }

      return {
        status,
        uptime: 99.9, // Placeholder - would need separate tracking
        avgResponseTime: Math.round(avgResponseTime),
        errorRate: Math.round(errorRate * 100) / 100,
        activeUsers: uniqueUsers,
        queuedRequests: 0, // Placeholder - would need queue system
        lastChecked: now.toISOString()
      };
    } catch (error) {
      console.error("[AnalyticsHub] Error getting system health:", error);
      return {
        status: "down",
        uptime: 0,
        avgResponseTime: 0,
        errorRate: 100,
        activeUsers: 0,
        queuedRequests: 0,
        lastChecked: new Date().toISOString()
      };
    }
  }

  /**
   * Get task distribution analytics
   */
  async getTaskDistribution(
    timeRange?: { startDate: string; endDate: string }
  ): Promise<{ task: CoachingTask; count: number; percentage: number }[]> {
    try {
      let query = supabase
        .from("ai_coaching_sessions")
        .select("metadata");

      if (timeRange) {
        query = query
          .gte("session_date", timeRange.startDate)
          .lte("session_date", timeRange.endDate);
      }

      const { data: sessions } = await query;

      if (!sessions || sessions.length === 0) return [];

      const taskCounts: Record<string, number> = {};
      let total = 0;

      sessions.forEach(session => {
        const meta = session.metadata as any;
        if (meta?.task) {
          taskCounts[meta.task] = (taskCounts[meta.task] || 0) + 1;
          total++;
        }
      });

      return Object.entries(taskCounts)
        .map(([task, count]) => ({
          task: task as CoachingTask,
          count,
          percentage: Math.round((count / total) * 100 * 100) / 100
        }))
        .sort((a, b) => b.count - a.count);
    } catch (error) {
      console.error("[AnalyticsHub] Error getting task distribution:", error);
      return [];
    }
  }

  /**
   * Get error logs for debugging
   */
  async getErrorLogs(
    options?: { limit?: number; userId?: string }
  ): Promise<any[]> {
    try {
      let query = supabase
        .from("ai_coaching_sessions")
        .select("*")
        .not("metadata->>error", "is", null)
        .order("created_at", { ascending: false });

      if (options?.userId) {
        query = query.eq("user_id", options.userId);
      }

      if (options?.limit) {
        query = query.limit(options.limit);
      }

      const { data } = await query;
      return data || [];
    } catch (error) {
      console.error("[AnalyticsHub] Error getting error logs:", error);
      return [];
    }
  }

  /**
   * Export analytics data for reporting
   */
  async exportAnalytics(
    timeRange: { startDate: string; endDate: string }
  ): Promise<Blob | null> {
    try {
      const [performance, engagement, taskDist] = await Promise.all([
        this.getPerformanceMetrics(timeRange),
        this.getUserEngagement(),
        this.getTaskDistribution(timeRange)
      ]);

      const report = {
        generatedAt: new Date().toISOString(),
        timeRange,
        performance,
        topUsers: engagement.slice(0, 10),
        taskDistribution: taskDist
      };

      const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: "application/json"
      });

      return blob;
    } catch (error) {
      console.error("[AnalyticsHub] Error exporting analytics:", error);
      return null;
    }
  }
}

export const analyticsHub = new AnalyticsHubService();
