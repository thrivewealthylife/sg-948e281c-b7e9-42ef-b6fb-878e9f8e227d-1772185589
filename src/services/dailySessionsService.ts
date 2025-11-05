
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type DailySession = Database["public"]["Tables"]["daily_sessions"]["Row"];
type DailySessionInsert = Database["public"]["Tables"]["daily_sessions"]["Insert"];
type DailySessionUpdate = Database["public"]["Tables"]["daily_sessions"]["Update"];

export const dailySessionsService = {
  async getTodaySession(userId: string, pillarId?: string) {
    const today = new Date().toISOString().split("T")[0];
    
    let query = supabase
      .from("daily_sessions")
      .select(`
        *,
        pillars!daily_sessions_pillar_id_fkey (
          id,
          name,
          slug
        )
      `)
      .eq("user_id", userId)
      .eq("session_date", today);

    if (pillarId) {
      query = query.eq("pillar_id", pillarId);
    }

    const { data, error } = await query.order("created_at", { ascending: false }).limit(1);

    if (error) throw error;
    return data && data.length > 0 ? data[0] : null;
  },

  async getUserSessions(userId: string, limit = 30) {
    const { data, error } = await supabase
      .from("daily_sessions")
      .select(`
        *,
        pillars!daily_sessions_pillar_id_fkey (
          id,
          name,
          slug
        )
      `)
      .eq("user_id", userId)
      .order("session_date", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  async createSession(session: DailySessionInsert) {
    const { data, error } = await supabase
      .from("daily_sessions")
      .insert(session)
      .select()
      .single();

    if (error) throw error;
    return data as DailySession;
  },

  async updateSession(sessionId: string, updates: DailySessionUpdate) {
    const { data, error } = await supabase
      .from("daily_sessions")
      .update(updates)
      .eq("id", sessionId)
      .select()
      .single();

    if (error) throw error;
    return data as DailySession;
  },

  async completeSession(sessionId: string, notes?: string, moodAfter?: string) {
    return await this.updateSession(sessionId, {
      completed: true,
      notes,
      mood_after: moodAfter
    });
  }
};
