
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type GratitudeEntry = Database["public"]["Tables"]["gratitude_entries"]["Row"];
type GratitudeEntryInsert = Database["public"]["Tables"]["gratitude_entries"]["Insert"];
type GratitudeEntryUpdate = Database["public"]["Tables"]["gratitude_entries"]["Update"];

export const gratitudeJournalService = {
  /**
   * Create a new gratitude entry
   */
  async createEntry(
    entryData: Omit<GratitudeEntryInsert, "id" | "created_at" | "updated_at">
  ): Promise<GratitudeEntry> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .insert([entryData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Get all entries for a user
   */
  async getUserEntries(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      orderBy?: "created_at" | "updated_at";
      ascending?: boolean;
    }
  ): Promise<GratitudeEntry[]> {
    let query = supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId);

    if (options?.orderBy) {
      query = query.order(options.orderBy, { ascending: options.ascending ?? false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  /**
   * Get a single entry by ID
   */
  async getEntryById(entryId: string): Promise<GratitudeEntry | null> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("id", entryId)
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Update an entry
   */
  async updateEntry(entryId: string, updates: GratitudeEntryUpdate): Promise<GratitudeEntry> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .update(updates)
      .eq("id", entryId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Delete an entry
   */
  async deleteEntry(entryId: string): Promise<void> {
    const { error } = await supabase
      .from("gratitude_entries")
      .delete()
      .eq("id", entryId);

    if (error) throw error;
  },

  /**
   * Get entries by date range
   */
  async getEntriesByDateRange(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<GratitudeEntry[]> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .gte("created_at", startDate)
      .lte("created_at", endDate)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get entries by mood
   */
  async getEntriesByMood(userId: string, mood: string): Promise<GratitudeEntry[]> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .eq("mood", mood)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Search entries by text
   */
  async searchEntries(userId: string, searchTerm: string): Promise<GratitudeEntry[]> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .ilike("entry_text", `%${searchTerm}%`)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get entries by tags
   */
  async getEntriesByTags(userId: string, tags: string[]): Promise<GratitudeEntry[]> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .contains("tags", tags)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Toggle favorite status
   */
  async toggleFavorite(entryId: string, isFavorite: boolean): Promise<GratitudeEntry> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .update({ is_favorite: isFavorite })
      .eq("id", entryId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Get favorite entries
   */
  async getFavoriteEntries(userId: string): Promise<GratitudeEntry[]> {
    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .eq("is_favorite", true)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get entry statistics
   */
  async getEntryStats(userId: string): Promise<{
    totalEntries: number;
    currentStreak: number;
    longestStreak: number;
    moodDistribution: Record<string, number>;
    entriesThisWeek: number;
    entriesThisMonth: number;
    favoriteCount: number;
  }> {
    const allEntries = await this.getUserEntries(userId);

    // Calculate streaks
    const sortedDates = allEntries
      .map((e) => e.created_at ? new Date(e.created_at).toISOString().split("T")[0] : null)
      .filter((date): date is string => date !== null)
      .filter((date, index, self) => self.indexOf(date) === index)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 1;

    // Calculate current streak
    const today = new Date().toISOString().split("T")[0];
    const checkDate = new Date(today);

    for (const dateStr of sortedDates) {
      const checkDateStr = checkDate.toISOString().split("T")[0];

      if (dateStr === checkDateStr) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Calculate longest streak
    for (let i = 0; i < sortedDates.length - 1; i++) {
      const current = new Date(sortedDates[i]);
      const next = new Date(sortedDates[i + 1]);
      const dayDiff = Math.floor(
        (current.getTime() - next.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (dayDiff === 1) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 1;
      }
    }

    longestStreak = Math.max(longestStreak, currentStreak, tempStreak);

    // Mood distribution
    const moodDistribution: Record<string, number> = {};
    allEntries.forEach((entry) => {
      if (entry.mood) {
        moodDistribution[entry.mood] = (moodDistribution[entry.mood] || 0) + 1;
      }
    });

    // Entries this week
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const entriesThisWeek = allEntries.filter(
      (e) => e.created_at && new Date(e.created_at) >= oneWeekAgo
    ).length;

    // Entries this month
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const entriesThisMonth = allEntries.filter(
      (e) => e.created_at && new Date(e.created_at) >= oneMonthAgo
    ).length;

    // Favorite count
    const favoriteCount = allEntries.filter((e) => e.is_favorite).length;

    return {
      totalEntries: allEntries.length,
      currentStreak,
      longestStreak,
      moodDistribution,
      entriesThisWeek,
      entriesThisMonth,
      favoriteCount,
    };
  },

  /**
   * Get today's entry (if exists)
   */
  async getTodayEntry(userId: string): Promise<GratitudeEntry | null> {
    const today = new Date().toISOString().split("T")[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .gte("created_at", today)
      .lt("created_at", tomorrowStr)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  /**
   * Get random past entry (memory lane feature)
   */
  async getRandomPastEntry(userId: string): Promise<GratitudeEntry | null> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .eq("user_id", userId)
      .lt("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;
    if (!data || data.length === 0) return null;

    const randomIndex = Math.floor(Math.random() * data.length);
    return data[randomIndex];
  },
};
