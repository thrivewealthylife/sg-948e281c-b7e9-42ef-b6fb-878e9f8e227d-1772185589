import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type UserGoal = Database["public"]["Tables"]["user_goals"]["Row"];
type UserGoalInsert = Database["public"]["Tables"]["user_goals"]["Insert"];
type UserGoalUpdate = Database["public"]["Tables"]["user_goals"]["Update"];

export const userGoalsService = {
  async getUserGoals(userId: string) {
    try {
      // First, try to get user goals with the pillar relationship
      const { data, error } = await supabase
        .from("user_goals")
        .select(`
          *,
          pillars (
            id,
            name,
            slug,
            description
          )
        `)
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        console.error("[userGoalsService] Error fetching user goals:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("[userGoalsService] Exception in getUserGoals:", error);
      throw error;
    }
  },

  async createUserGoals(goals: UserGoalInsert) {
    try {
      const { data, error } = await supabase
        .from("user_goals")
        .insert(goals)
        .select()
        .single();

      if (error) {
        console.error("[userGoalsService] Error creating user goals:", error);
        throw error;
      }

      return data as UserGoal;
    } catch (error) {
      console.error("[userGoalsService] Exception in createUserGoals:", error);
      throw error;
    }
  },

  async updateUserGoals(userId: string, updates: UserGoalUpdate) {
    try {
      const { data, error } = await supabase
        .from("user_goals")
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId)
        .select()
        .single();

      if (error) {
        console.error("[userGoalsService] Error updating user goals:", error);
        throw error;
      }

      return data as UserGoal;
    } catch (error) {
      console.error("[userGoalsService] Exception in updateUserGoals:", error);
      throw error;
    }
  },

  async upsertUserGoals(goals: UserGoalInsert) {
    try {
      const { data, error } = await supabase
        .from("user_goals")
        .upsert(goals, { onConflict: "user_id" })
        .select()
        .single();

      if (error) {
        console.error("[userGoalsService] Error upserting user goals:", error);
        throw error;
      }

      return data as UserGoal;
    } catch (error) {
      console.error("[userGoalsService] Exception in upsertUserGoals:", error);
      throw error;
    }
  }
};
