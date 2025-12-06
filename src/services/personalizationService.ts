
import { supabase } from "@/integrations/supabase/client";

export interface UserPreferences {
  favorite_categories: string[];
  preferred_meditation_duration: string;
  preferred_time_of_day: "morning" | "afternoon" | "evening";
  focus_areas: string[];
  last_activity_date: string;
}

export interface PersonalizedRecommendation {
  content_type: "meditation" | "affirmation" | "quickfix" | "gratitude";
  content_id: string;
  reason: string;
  priority: number;
}

export const personalizationService = {
  /**
   * Match AI-suggested content to library items by ID or title
   * Returns complete content object with image_url
   */
  async matchSuggestionToContent<T extends { id: string, title?: string, description?: string }>(
    suggestion: string | { id?: string, title?: string },
    contentArray: T[]
  ): Promise<T | null> {
    try {
      // If suggestion is just a string (title/description)
      if (typeof suggestion === "string") {
        const normalizedSuggestion = suggestion.toLowerCase().trim();
        
        // Try exact title match first
        let match = contentArray.find(item => 
          item.title?.toLowerCase().trim() === normalizedSuggestion ||
          item.description?.toLowerCase().trim() === normalizedSuggestion
        );
        
        // Try partial match if no exact match
        if (!match) {
          match = contentArray.find(item =>
            item.title?.toLowerCase().includes(normalizedSuggestion) ||
            item.description?.toLowerCase().includes(normalizedSuggestion)
          );
        }
        
        return match || null;
      }
      
      // If suggestion is an object with ID
      if (suggestion.id) {
        const match = contentArray.find(item => item.id === suggestion.id);
        return match || null;
      }
      
      // If suggestion has title
      if (suggestion.title) {
        const normalizedTitle = suggestion.title.toLowerCase().trim();
        const match = contentArray.find(item =>
          item.title?.toLowerCase().trim() === normalizedTitle
        );
        return match || null;
      }
      
      return null;
    } catch (error) {
      console.error("[personalizationService] Error matching suggestion to content:", error);
      return null;
    }
  },

  /**
   * Get user's content preferences
   */
  async getUserPreferences(userId: string): Promise<UserPreferences | null> {
    try {
      // Call the profileService to get preferences
      // This will handle checking if profile exists and returning empty preferences if not
      const preferences = await import("./profileService").then(m => m.profileService.getPreferences(userId));
      
      // If preferences is empty object or null, return null
      if (!preferences || Object.keys(preferences).length === 0) {
        return null;
      }
      
      // Return the preferences (if it exists in the expected format)
      return preferences as UserPreferences | null;
    } catch (error) {
      // Catch any network errors and return null gracefully
      console.log("[personalizationService] Profile preferences not available, using defaults");
      return null;
    }
  },

  /**
   * Update user preferences
   */
  async updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<boolean> {
    const currentPrefs = await this.getUserPreferences(userId);
    const updatedPrefs = { ...currentPrefs, ...preferences };

    const { error } = await supabase
      .from("profiles")
      .update({
        metadata: {
          preferences: updatedPrefs
        }
      })
      .eq("id", userId);

    return !error;
  },

  /**
   * Get time-based recommendations
   */
  getTimeBasedFilter(hour?: number): { categories: string[], durations: string[] } {
    // Use provided hour or default to noon (12) for SSR consistency
    const currentHour = hour ?? 12;

    if (currentHour >= 5 && currentHour < 12) {
      // Morning: Energizing content
      return {
        categories: ["Morning", "Energy", "Focus", "Motivation"],
        durations: ["5 min", "10 min"]
      };
    } else if (currentHour >= 12 && currentHour < 18) {
      // Afternoon: Focus and stress relief
      return {
        categories: ["Focus", "Stress Relief", "Quick Reset"],
        durations: ["5 min", "10 min", "15 min"]
      };
    } else {
      // Evening: Relaxation and wind-down
      return {
        categories: ["Evening", "Sleep", "Relaxation", "Gratitude"],
        durations: ["10 min", "15 min", "20 min"]
      };
    }
  },

  /**
   * Get content rotation seed based on date
   * This ensures different content each day
   */
  getDailyRotationSeed(): number {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();
    
    // Create a deterministic but daily-changing seed
    return (year * 10000) + (month * 100) + day;
  },

  /**
   * Shuffle array with seed for deterministic randomization
   */
  shuffleWithSeed<T>(array: T[], seed: number): T[] {
    const shuffled = [...array];
    let currentSeed = seed;
    
    for (let i = shuffled.length - 1; i > 0; i--) {
      // Simple seeded random number generator
      currentSeed = (currentSeed * 9301 + 49297) % 233280;
      const j = Math.floor((currentSeed / 233280) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    return shuffled;
  },

  /**
   * Get personalized daily content
   */
  async getDailyPersonalizedContent(userId: string) {
    try {
      // Get user preferences (may be null if profile doesn't exist yet)
      const preferences = await this.getUserPreferences(userId);
      
      // Get current hour only on client-side (typeof window check)
      const currentHour = typeof window !== 'undefined' ? new Date().getHours() : undefined;
      const timeFilter = this.getTimeBasedFilter(currentHour);
      const dailySeed = this.getDailyRotationSeed();

      // Get user's active goals and pillars (may be empty if user is new)
      const { data: goalsData, error: goalsError } = await supabase
        .from("user_goals")
        .select("*")
        .eq("user_id", userId);
      
      if (goalsError) {
        console.error("[personalizationService] Error fetching goals:", goalsError);
      }
      
      const goals = goalsData || [];

      // Get recent activity to avoid repetition (may be empty for new users)
      const { data: recentSessions, error: sessionsError } = await supabase
        .from("daily_sessions")
        .select("content_ids, created_at")
        .eq("user_id", userId)
        .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order("created_at", { ascending: false })
        .limit(10);

      if (sessionsError) {
        console.error("[personalizationService] Error fetching recent sessions:", sessionsError);
      }

      const recentContentIds = new Set(
        recentSessions?.flatMap(s => s.content_ids || []) || []
      );

      // Fetch all pillars to map IDs to names
      const { data: allPillars } = await supabase.from("pillars").select("id, name");
      const pillarMap = new Map(allPillars?.map(p => [p.id, p.name]));
      const goalPillarNames = goals
        .map(g => g.primary_focus_pillar_id ? pillarMap.get(g.primary_focus_pillar_id) : undefined)
        .filter(Boolean) as string[];

      // Build personalized query criteria
      const priorityCategories = [
        ...(preferences?.favorite_categories || []),
        ...timeFilter.categories,
        ...goalPillarNames
      ];

      return {
        preferences,
        timeFilter,
        dailySeed,
        priorityCategories: [...new Set(priorityCategories)],
        recentContentIds: Array.from(recentContentIds),
        goals: goals || []
      };
    } catch (error) {
      console.error("[personalizationService] Error getting personalized content:", error);
      // Return default personalization data on error
      return {
        preferences: null,
        timeFilter: this.getTimeBasedFilter(),
        dailySeed: this.getDailyRotationSeed(),
        priorityCategories: this.getTimeBasedFilter().categories,
        recentContentIds: [],
        goals: []
      };
    }
  },

  /**
   * Filter and sort content based on personalization
   */
  personalizeContent<T extends { id: string, category: string, duration?: string }>(
    content: T[],
    personalizationData: any
  ): T[] {
    if (!personalizationData) return content;

    const { priorityCategories, recentContentIds, dailySeed } = personalizationData;

    // Filter out recently viewed content
    let filtered = content.filter(item => !recentContentIds.includes(item.id));

    // If we filtered everything, use all content
    if (filtered.length === 0) filtered = [...content];

    // Score each item based on personalization factors
    const scored = filtered.map(item => {
      let score = 0;

      // Priority category match (+10 points)
      if (priorityCategories.includes(item.category)) {
        score += 10;
      }

      // Time-appropriate duration (+5 points)
      if (item.duration && personalizationData.timeFilter.durations.includes(item.duration)) {
        score += 5;
      }

      return { item, score };
    });

    // Sort by score (descending) and shuffle within score groups for variety
    scored.sort((a, b) => b.score - a.score);

    // Shuffle top-scored items with daily seed for daily variation
    const topScored = scored.filter(s => s.score >= 10);
    const others = scored.filter(s => s.score < 10);

    const shuffledTop = this.shuffleWithSeed(topScored, dailySeed);
    const shuffledOthers = this.shuffleWithSeed(others, dailySeed + 1);

    return [...shuffledTop, ...shuffledOthers].map(s => s.item);
  },

  /**
   * Track content interaction for learning
   */
  async trackContentInteraction(
    userId: string,
    contentId: string,
    contentType: string,
    interactionType: "view" | "complete" | "favorite" | "skip"
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("user_content_interactions")
        .upsert({
          user_id: userId,
          content_id: contentId,
          content_type: contentType,
          interaction_type: interactionType,
          created_at: new Date().toISOString()
        });

      return !error;
    } catch (error) {
      console.error("Error tracking interaction:", error);
      return false;
    }
  },

  /**
   * Generate AI Coach recommendation prompt
   * This will be used with Noem.AI integration
   */
  generateAICoachPrompt(userData: any): string {
    const { preferences, goals, recentSessions, timeFilter } = userData;

    return `
You are an AI wellness coach. Based on the following user data, recommend 3 personalized content items for today:

User Goals: ${goals?.map((g: any) => `${g.pillar} - ${g.description}`).join(", ") || "No active goals"}
Recent Activity: ${recentSessions?.length || 0} sessions in the past 7 days
Time of Day: ${timeFilter.categories.join(", ")}
Preferences: ${preferences?.favorite_categories?.join(", ") || "Not set"}

Provide recommendations in this format:
1. [Content Type] - [Title] - [Reason]
2. [Content Type] - [Title] - [Reason]
3. [Content Type] - [Title] - [Reason]

Focus on variety, user's goals, and appropriate timing.
    `.trim();
  }
};
