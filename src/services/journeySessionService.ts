import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type JourneySession = Database["public"]["Tables"]["user_journey_sessions"]["Row"];
type JourneySessionInsert = Database["public"]["Tables"]["user_journey_sessions"]["Insert"];
type JourneySessionUpdate = Database["public"]["Tables"]["user_journey_sessions"]["Update"];

export interface SessionMessage {
  role: "assistant" | "user" | "system";
  content: string;
  step?: string;
}

export interface CreateSessionParams {
  userId: string;
  journeyName: string;
  journeyTitle: string;
  totalSteps: number;
  moodBefore?: string;
}

export interface UpdateSessionParams {
  currentStep?: number;
  stepData?: Record<string, any>;
  moodAfter?: string;
  completedAt?: string;
  durationMinutes?: number;
  messages?: SessionMessage[];
}

export const journeySessionService = {
  /**
   * Create a new journey session
   */
  async createSession(params: CreateSessionParams): Promise<JourneySession> {
    const { data, error } = await supabase
      .from("user_journey_sessions")
      .insert({
        user_id: params.userId,
        journey_name: params.journeyName,
        journey_title: params.journeyTitle,
        total_steps: params.totalSteps,
        mood_before: params.moodBefore,
        current_step: 0,
        step_data: {}
      } as any) // Add 'as any' to bypass stale types
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Update an existing journey session
   */
  async updateSession(sessionId: string, updates: UpdateSessionParams): Promise<JourneySession> {
    const updateData: any = {};

    if (updates.currentStep !== undefined) {
      updateData.current_step = updates.currentStep;
    }
    if (updates.stepData !== undefined) {
      updateData.step_data = updates.stepData as any;
    }
    if (updates.moodAfter !== undefined) {
      updateData.mood_after = updates.moodAfter;
    }
    if (updates.completedAt !== undefined) {
      updateData.completed_at = updates.completedAt;
    }
    if (updates.durationMinutes !== undefined) {
      updateData.duration_minutes = updates.durationMinutes;
    }
    if (updates.messages !== undefined) {
      updateData.messages = updates.messages as any;
    }

    const { data, error } = await supabase
      .from("user_journey_sessions")
      .update(updateData as any) // Add 'as any' to bypass stale types
      .eq("id", sessionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Add a message to the session's message log
   */
  async addMessage(sessionId: string, message: SessionMessage): Promise<JourneySession> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error("Session not found");

    const currentMessages = (session.messages as unknown as SessionMessage[]) || [];
    const updatedMessages = [...currentMessages, message];

    return this.updateSession(sessionId, { messages: updatedMessages });
  },

  /**
   * Get a specific journey session by ID
   */
  async getSession(sessionId: string): Promise<JourneySession | null> {
    const { data, error } = await supabase
      .from("user_journey_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw error;
    }
    return data;
  },

  /**
   * Get all sessions for a user
   */
  async getUserSessions(userId: string, limit = 20): Promise<JourneySession[]> {
    const { data, error } = await supabase
      .from("user_journey_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  /**
   * Get active (incomplete) sessions for a user
   */
  async getIncompleteJourneySessions(userId: string): Promise<JourneySession[]> {
    const { data, error } = await supabase
      .from("user_journey_sessions")
      .select("*")
      .eq("user_id", userId)
      .is("completed_at", null)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Complete a journey session
   */
  async completeSession(sessionId: string, moodAfter?: string): Promise<JourneySession> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error("Session not found");

    if (!session.started_at) {
      throw new Error("Session has no start time and cannot be completed.");
    }

    const startTime = new Date(session.started_at);
    const endTime = new Date();
    const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / 60000);

    return this.updateSession(sessionId, {
      completedAt: endTime.toISOString(),
      durationMinutes,
      moodAfter
    });
  },

  /**
   * Add step data to a session
   */
  async addStepData(sessionId: string, stepName: string, stepData: any): Promise<JourneySession> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error("Session not found");

    const currentStepData = ((session as any).step_data as Record<string, any>) || {};
    const updatedStepData = {
      ...currentStepData,
      [stepName]: stepData
    };

    return this.updateSession(sessionId, {
      stepData: updatedStepData,
      currentStep: ((session as any).current_step || 0) + 1
    });
  },

  /**
   * Starts a journey session. This is a convenience wrapper around createSession.
   */
  async startJourneySession(
    userId: string,
    journeyName: string,
    journeyTitle: string,
    moodBefore?: string
  ): Promise<JourneySession> {
    const totalSteps = 9; // Hardcoded for DailyExercise, can be dynamic later
    return this.createSession({
      userId,
      journeyName,
      journeyTitle,
      totalSteps,
      moodBefore,
    });
  },

  /**
   * Get session statistics for a user
   */
  async getSessionStats(userId: string) {
    const { data, error } = await supabase
      .from("user_journey_sessions")
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;

    const sessions = data || [];
    const completed = sessions.filter(s => s.completed_at !== null);
    const totalMinutes = completed.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);

    return {
      totalSessions: sessions.length,
      completedSessions: completed.length,
      activeSessions: sessions.length - completed.length,
      totalMinutes,
      averageMinutes: completed.length > 0 ? Math.round(totalMinutes / completed.length) : 0
    };
  }
};
