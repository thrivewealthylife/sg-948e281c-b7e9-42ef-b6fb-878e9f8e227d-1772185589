
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Habit = Database["public"]["Tables"]["habits"]["Row"];
type HabitInsert = Database["public"]["Tables"]["habits"]["Insert"];
type HabitUpdate = Database["public"]["Tables"]["habits"]["Update"];
type HabitCompletion = Database["public"]["Tables"]["habit_completions"]["Row"];
type HabitCompletionInsert = Database["public"]["Tables"]["habit_completions"]["Insert"];

export const habitsService = {
  /**
   * Create a new habit
   */
  async createHabit(habitData: Omit<HabitInsert, "id" | "created_at" | "updated_at">): Promise<Habit> {
    const { data, error } = await supabase
      .from("habits")
      .insert([habitData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Get all habits for the current user
   */
  async getUserHabits(userId: string): Promise<Habit[]> {
    const { data, error } = await supabase
      .from("habits")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Get a single habit by ID
   */
  async getHabitById(habitId: string): Promise<Habit | null> {
    const { data, error } = await supabase
      .from("habits")
      .select("*")
      .eq("id", habitId)
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Update a habit
   */
  async updateHabit(habitId: string, updates: HabitUpdate): Promise<Habit> {
    const { data, error } = await supabase
      .from("habits")
      .update(updates)
      .eq("id", habitId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Delete a habit
   */
  async deleteHabit(habitId: string): Promise<void> {
    const { error } = await supabase
      .from("habits")
      .delete()
      .eq("id", habitId);

    if (error) throw error;
  },

  /**
   * Toggle habit completion for today
   */
  async toggleHabitCompletion(habitId: string, userId: string, date?: string): Promise<{ completed: boolean; completion?: HabitCompletion }> {
    const completionDate = date || new Date().toISOString().split("T")[0];

    // Check if already completed today
    const { data: existing, error: checkError } = await supabase
      .from("habit_completions")
      .select("*")
      .eq("habit_id", habitId)
      .eq("user_id", userId)
      .eq("completed_date", completionDate)
      .maybeSingle();

    if (checkError) throw checkError;

    if (existing) {
      // Already completed, remove completion
      const { error: deleteError } = await supabase
        .from("habit_completions")
        .delete()
        .eq("id", existing.id);

      if (deleteError) throw deleteError;

      // Update habit streak and last_completed
      await this.updateHabitStreak(habitId, userId);

      return { completed: false };
    } else {
      // Not completed, add completion
      const completionData: HabitCompletionInsert = {
        habit_id: habitId,
        user_id: userId,
        completed_date: completionDate,
      };

      const { data: newCompletion, error: insertError } = await supabase
        .from("habit_completions")
        .insert([completionData])
        .select()
        .single();

      if (insertError) throw insertError;

      // Update habit streak and last_completed
      await this.updateHabitStreak(habitId, userId);

      return { completed: true, completion: newCompletion };
    }
  },

  /**
   * Get habit completions for a specific habit
   */
  async getHabitCompletions(habitId: string, userId: string, startDate?: string, endDate?: string): Promise<HabitCompletion[]> {
    let query = supabase
      .from("habit_completions")
      .select("*")
      .eq("habit_id", habitId)
      .eq("user_id", userId)
      .order("completed_date", { ascending: false });

    if (startDate) {
      query = query.gte("completed_date", startDate);
    }

    if (endDate) {
      query = query.lte("completed_date", endDate);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  /**
   * Get all completions for a user within a date range
   */
  async getUserCompletions(userId: string, startDate?: string, endDate?: string): Promise<HabitCompletion[]> {
    let query = supabase
      .from("habit_completions")
      .select("*")
      .eq("user_id", userId)
      .order("completed_date", { ascending: false });

    if (startDate) {
      query = query.gte("completed_date", startDate);
    }

    if (endDate) {
      query = query.lte("completed_date", endDate);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  /**
   * Calculate and update habit streak
   */
  async updateHabitStreak(habitId: string, userId: string): Promise<void> {
    // Get all completions for this habit
    const completions = await this.getHabitCompletions(habitId, userId);

    if (completions.length === 0) {
      // No completions, reset streak
      await supabase
        .from("habits")
        .update({ current_streak: 0, longest_streak: 0, last_completed: null })
        .eq("id", habitId);
      return;
    }

    // Sort completions by date (most recent first)
    const sortedDates = completions
      .map(c => c.completed_date)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    // Calculate current streak
    let currentStreak = 0;
    const today = new Date().toISOString().split("T")[0];
    const checkDate = new Date(today);

    for (const dateStr of sortedDates) {
      const completionDate = dateStr;
      const checkDateStr = checkDate.toISOString().split("T")[0];

      if (completionDate === checkDateStr) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Calculate longest streak
    let longestStreak = 0;
    let tempStreak = 1;

    for (let i = 0; i < sortedDates.length - 1; i++) {
      const current = new Date(sortedDates[i]);
      const next = new Date(sortedDates[i + 1]);
      const dayDiff = Math.floor((current.getTime() - next.getTime()) / (1000 * 60 * 60 * 24));

      if (dayDiff === 1) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 1;
      }
    }

    longestStreak = Math.max(longestStreak, currentStreak, 1);

    // Update habit with new streak data
    const { error } = await supabase
      .from("habits")
      .update({
        current_streak: currentStreak,
        longest_streak: longestStreak,
        last_completed: sortedDates[0],
        updated_at: new Date().toISOString(),
      })
      .eq("id", habitId);

    if (error) throw error;
  },

  /**
   * Get habits with their completion status for today
   */
  async getHabitsWithTodayStatus(userId: string): Promise<(Habit & { completedToday: boolean })[]> {
    const habits = await this.getUserHabits(userId);
    const today = new Date().toISOString().split("T")[0];

    const { data: todayCompletions, error } = await supabase
      .from("habit_completions")
      .select("habit_id")
      .eq("user_id", userId)
      .eq("completed_date", today);

    if (error) throw error;

    const completedHabitIds = new Set(todayCompletions?.map(c => c.habit_id) || []);

    return habits.map(habit => ({
      ...habit,
      completedToday: completedHabitIds.has(habit.id),
    }));
  },

  /**
   * Get habit statistics
   */
  async getHabitStats(habitId: string, userId: string): Promise<{
    totalCompletions: number;
    completionRate: number;
    currentStreak: number;
    longestStreak: number;
    lastSevenDays: boolean[];
  }> {
    const habit = await this.getHabitById(habitId);
    if (!habit) throw new Error("Habit not found");

    // Get completions from the last 30 days for completion rate
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split("T")[0];

    const completions = await this.getHabitCompletions(habitId, userId, thirtyDaysAgoStr);

    // Calculate completion rate (last 30 days)
    const completionRate = (completions.length / 30) * 100;

    // Get last 7 days completion status
    const lastSevenDays: boolean[] = [];
    const today = new Date();
    const completionDates = new Set(completions.map(c => c.completed_date));

    for (let i = 6; i >= 0; i--) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dateStr = checkDate.toISOString().split("T")[0];
      lastSevenDays.push(completionDates.has(dateStr));
    }

    return {
      totalCompletions: completions.length,
      completionRate: Math.round(completionRate),
      currentStreak: habit.current_streak || 0,
      longestStreak: habit.longest_streak || 0,
      lastSevenDays,
    };
  },

  /**
   * Archive or unarchive a habit
   */
  async toggleArchiveHabit(habitId: string, archived: boolean): Promise<Habit> {
    const { data, error } = await supabase
      .from("habits")
      .update({ is_archived: archived })
      .eq("id", habitId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};
