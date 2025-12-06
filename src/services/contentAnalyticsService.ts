import { supabase } from "@/integrations/supabase/client";

/**
 * CONTENT ANALYTICS SERVICE
 * 
 * Track and analyze content performance across the platform
 */

export type ContentType = 'meditation' | 'affirmation' | 'gratitude' | 'visualization';
export type EventType = 'view' | 'play' | 'complete' | 'favorite' | 'unfavorite' | 'skip';

export interface AnalyticsEvent {
  content_id: string;
  content_type: ContentType;
  user_id?: string;
  event_type: EventType;
  language?: string;
  duration_seconds?: number;
  completion_percentage?: number;
  metadata?: Record<string, any>;
}

export interface ContentPerformance {
  content_id: string;
  content_type: ContentType;
  total_views: number;
  total_plays: number;
  total_completions: number;
  total_favorites: number;
  avg_completion_percentage: number;
  views_by_language: Record<string, number>;
  last_updated: string;
}

export interface PerformanceMetrics {
  total_views: number;
  total_plays: number;
  completion_rate: number;
  favorite_rate: number;
  avg_completion_percentage: number;
  views_trend: 'up' | 'down' | 'stable';
  popular_languages: Array<{ language: string; count: number }>;
}

export const contentAnalyticsService = {
  /**
   * Track a content event
   */
  async trackEvent(event: AnalyticsEvent): Promise<void> {
    try {
      const { error } = await supabase
        .from('content_analytics')
        .insert([{
          content_id: event.content_id,
          content_type: event.content_type,
          user_id: event.user_id,
          event_type: event.event_type,
          language: event.language || 'en',
          duration_seconds: event.duration_seconds,
          completion_percentage: event.completion_percentage,
          metadata: event.metadata || {}
        }]);

      if (error) throw error;

      // Update performance summary asynchronously
      this.updatePerformanceSummary(event.content_id, event.content_type).catch(console.error);
    } catch (error) {
      console.error('[Analytics] Error tracking event:', error);
      // Don't throw - analytics should never break the app
    }
  },

  /**
   * Update performance summary for a content item
   */
  async updatePerformanceSummary(contentId: string, contentType: ContentType): Promise<void> {
    try {
      // Get all analytics for this content
      const { data: analytics, error: analyticsError } = await supabase
        .from('content_analytics')
        .select('event_type, language, completion_percentage')
        .eq('content_id', contentId)
        .eq('content_type', contentType);

      if (analyticsError) throw analyticsError;

      if (!analytics || analytics.length === 0) return;

      // Calculate metrics
      const views = analytics.filter(a => a.event_type === 'view').length;
      const plays = analytics.filter(a => a.event_type === 'play').length;
      const completions = analytics.filter(a => a.event_type === 'complete').length;
      const favorites = analytics.filter(a => a.event_type === 'favorite').length;
      const unfavorites = analytics.filter(a => a.event_type === 'unfavorite').length;

      // Calculate average completion percentage
      const completionPercentages = analytics
        .filter(a => a.completion_percentage !== null)
        .map(a => a.completion_percentage as number);
      const avgCompletion = completionPercentages.length > 0
        ? completionPercentages.reduce((sum, pct) => sum + pct, 0) / completionPercentages.length
        : 0;

      // Count views by language
      const viewsByLanguage: Record<string, number> = {};
      analytics.forEach(a => {
        const lang = a.language || 'en';
        viewsByLanguage[lang] = (viewsByLanguage[lang] || 0) + 1;
      });

      // Upsert performance summary
      const { error: upsertError } = await supabase
        .from('content_performance_summary')
        .upsert({
          content_id: contentId,
          content_type: contentType,
          total_views: views,
          total_plays: plays,
          total_completions: completions,
          total_favorites: Math.max(0, favorites - unfavorites),
          avg_completion_percentage: Math.round(avgCompletion * 100) / 100,
          views_by_language: viewsByLanguage,
          last_updated: new Date().toISOString()
        }, {
          onConflict: 'content_id,content_type'
        });

      if (upsertError) throw upsertError;
    } catch (error) {
      console.error('[Analytics] Error updating performance summary:', error);
    }
  },

  /**
   * Get performance data for a specific content item
   */
  async getContentPerformance(contentId: string, contentType: ContentType): Promise<ContentPerformance | null> {
    try {
      const { data, error } = await supabase
        .from('content_performance_summary')
        .select('*')
        .eq('content_id', contentId)
        .eq('content_type', contentType)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return null; // Not found
        throw error;
      }

      return data as ContentPerformance;
    } catch (error) {
      console.error('[Analytics] Error fetching performance:', error);
      return null;
    }
  },

  /**
   * Get performance metrics for multiple content items
   */
  async getPerformanceMetrics(contentIds: string[], contentType: ContentType): Promise<Map<string, PerformanceMetrics>> {
    try {
      const { data, error } = await supabase
        .from('content_performance_summary')
        .select('*')
        .eq('content_type', contentType)
        .in('content_id', contentIds);

      if (error) throw error;

      const metricsMap = new Map<string, PerformanceMetrics>();

      data?.forEach(item => {
        const totalPlays = item.total_plays || 0;
        const totalCompletions = item.total_completions || 0;
        const totalViews = item.total_views || 0;
        const totalFavorites = item.total_favorites || 0;

        const completionRate = totalPlays > 0
          ? (totalCompletions / totalPlays) * 100
          : 0;

        const favoriteRate = totalViews > 0
          ? (totalFavorites / totalViews) * 100
          : 0;

        const popularLanguages = Object.entries(item.views_by_language || {})
          .map(([language, count]) => ({ language, count: count as number }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 3);

        metricsMap.set(item.content_id, {
          total_views: totalViews,
          total_plays: totalPlays,
          completion_rate: Math.round(completionRate * 10) / 10,
          favorite_rate: Math.round(favoriteRate * 10) / 10,
          avg_completion_percentage: item.avg_completion_percentage || 0,
          views_trend: 'stable', // TODO: Calculate trend from time-series data
          popular_languages: popularLanguages
        });
      });

      return metricsMap;
    } catch (error) {
      console.error('[Analytics] Error fetching metrics:', error);
      return new Map();
    }
  },

  /**
   * Get top performing content
   */
  async getTopContent(contentType: ContentType, limit: number = 10): Promise<ContentPerformance[]> {
    try {
      const { data, error } = await supabase
        .from('content_performance_summary')
        .select('*')
        .eq('content_type', contentType)
        .order('total_views', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (data || []) as ContentPerformance[];
    } catch (error) {
      console.error('[Analytics] Error fetching top content:', error);
      return [];
    }
  },

  /**
   * Get underperforming content (low views/engagement)
   */
  async getUnderperformingContent(contentType: ContentType, threshold: number = 10): Promise<ContentPerformance[]> {
    try {
      const { data, error } = await supabase
        .from('content_performance_summary')
        .select('*')
        .eq('content_type', contentType)
        .lt('total_views', threshold)
        .order('total_views', { ascending: true })
        .limit(20);

      if (error) throw error;

      return (data || []) as ContentPerformance[];
    } catch (error) {
      console.error('[Analytics] Error fetching underperforming content:', error);
      return [];
    }
  },

  /**
   * Get analytics dashboard data
   */
  async getDashboardData(contentType?: ContentType): Promise<{
    total_content: number;
    total_views: number;
    total_plays: number;
    avg_completion_rate: number;
    top_languages: Array<{ language: string; count: number }>;
    recent_activity: number;
  }> {
    try {
      let query = supabase.from('content_performance_summary').select('*');
      
      if (contentType) {
        query = query.eq('content_type', contentType);
      }

      const { data, error } = await query;

      if (error) throw error;

      const items = data || [];

      const totalViews = items.reduce((sum, item) => sum + (item.total_views || 0), 0);
      const totalPlays = items.reduce((sum, item) => sum + (item.total_plays || 0), 0);
      const totalCompletions = items.reduce((sum, item) => sum + (item.total_completions || 0), 0);
      
      const avgCompletionRate = totalPlays > 0 
        ? (totalCompletions / totalPlays) * 100 
        : 0;

      // Aggregate language counts
      const languageCounts: Record<string, number> = {};
      items.forEach(item => {
        const views = item.views_by_language || {};
        Object.entries(views).forEach(([lang, count]) => {
          languageCounts[lang] = (languageCounts[lang] || 0) + (count as number);
        });
      });

      const topLanguages = Object.entries(languageCounts)
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Count recent activity (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const recentActivity = items.filter(item => 
        item.last_updated ? new Date(item.last_updated) > sevenDaysAgo : false
      ).length;

      return {
        total_content: items.length,
        total_views: totalViews,
        total_plays: totalPlays,
        avg_completion_rate: Math.round(avgCompletionRate * 10) / 10,
        top_languages: topLanguages,
        recent_activity: recentActivity
      };
    } catch (error) {
      console.error('[Analytics] Error fetching dashboard data:', error);
      return {
        total_content: 0,
        total_views: 0,
        total_plays: 0,
        avg_completion_rate: 0,
        top_languages: [],
        recent_activity: 0
      };
    }
  }
};