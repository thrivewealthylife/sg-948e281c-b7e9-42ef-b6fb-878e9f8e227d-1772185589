
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type UserGoal = Database["public"]["Tables"]["user_goals"]["Row"];
type UserGoalInsert = Database["public"]["Tables"]["user_goals"]["Insert"];
type UserGoalUpdate = Database["public"]["Tables"]["user_goals"]["Update"];

export const userGoalsService = {
  async getUserGoals(userId: string) {
    const { data, error } = await supabase
      .from("user_goals")
      .select(`
        *,
        pillars!user_goals_primary_focus_pillar_id_fkey (
          id,
          name,
          slug,
          description
        )
      `)
      .eq("user_id", userId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data;
  },

  async createUserGoals(goals: UserGoalInsert) {
    const { data, error } = await supabase
      .from("user_goals")
      .insert(goals)
      .select()
      .single();

    if (error) throw error;
    return data as UserGoal;
  },

  async updateUserGoals(userId: string, updates: UserGoalUpdate) {
    const { data, error } = await supabase
      .from("user_goals")
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw error;
    return data as UserGoal;
  },

  async upsertUserGoals(goals: UserGoalInsert) {
    const { data, error } = await supabase
      .from("user_goals")
      .upsert(goals, { onConflict: "user_id" })
      .select()
      .single();

    if (error) throw error;
    return data as UserGoal;
  }
};
