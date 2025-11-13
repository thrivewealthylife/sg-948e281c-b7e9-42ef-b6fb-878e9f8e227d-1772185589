import { supabase } from "@/integrations/supabase/client";

/**
 * Noem Integration Service
 * 
 * This service handles the TWL app's communication with Noem agent
 * 
 * TWL App is the MASTER:
 * - It decides what events to send to Noem
 * - It validates and accepts/rejects Noem's suggestions
 * - It operates fully autonomously
 * 
 * Noem Agent is the CONVERSATIONAL LAYER:
 * - It listens to app events via webhooks
 * - It can suggest content via API
 * - It provides chat/conversation capabilities
 */

export interface NoemEvent {
  event_type: string;
  user_id: string;
  data: any;
  metadata?: any;
}

export interface NoemInstruction {
  instruction_type: string;
  user_id: string;
  payload: any;
  reason?: string;
}

export const noemIntegrationService = {
  /**
   * Send event to Noem agent
   * Called by TWL app when important events occur
   */
  async notifyNoem(event: NoemEvent): Promise<boolean> {
    try {
      // Call our internal API endpoint which handles webhook delivery
      const response = await fetch("/api/noem/send-event", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(event)
      });

      if (!response.ok) {
        console.error("[Noem Integration] Failed to send event:", await response.text());
        return false;
      }

      return true;
    } catch (error) {
      console.error("[Noem Integration] Error notifying Noem:", error);
      return false;
    }
  },

  /**
   * Get user context for Noem agent
   * Used when Noem needs current user state for conversation
   */
  async getUserContextForNoem(userId: string) {
    try {
      const response = await fetch(`/api/noem/get-user-context?user_id=${userId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json"
        }
      });

      if (!response.ok) {
        console.error("[Noem Integration] Failed to fetch user context");
        return null;
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error("[Noem Integration] Error fetching user context:", error);
      return null;
    }
  },

  /**
   * Process instruction from Noem agent
   * TWL app validates and decides whether to accept
   */
  async processNoemInstruction(instruction: NoemInstruction): Promise<any> {
    try {
      const response = await fetch("/api/noem/post-instruction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(instruction)
      });

      if (!response.ok) {
        console.error("[Noem Integration] Failed to process instruction");
        return { accepted: false, error: "Failed to process instruction" };
      }

      return await response.json();
    } catch (error) {
      console.error("[Noem Integration] Error processing instruction:", error);
      return { accepted: false, error: "Error processing instruction" };
    }
  },

  /**
   * Common events that TWL app sends to Noem
   */
  events: {
    meditationCompleted: (userId: string, meditationData: any) => ({
      event_type: "meditation_completed",
      user_id: userId,
      data: meditationData,
      metadata: { timestamp: new Date().toISOString() }
    }),

    sessionStarted: (userId: string, sessionData: any) => ({
      event_type: "session_started",
      user_id: userId,
      data: sessionData,
      metadata: { timestamp: new Date().toISOString() }
    }),

    goalAchieved: (userId: string, goalData: any) => ({
      event_type: "goal_achieved",
      user_id: userId,
      data: goalData,
      metadata: { timestamp: new Date().toISOString() }
    }),

    streakMilestone: (userId: string, streakData: any) => ({
      event_type: "streak_milestone",
      user_id: userId,
      data: streakData,
      metadata: { timestamp: new Date().toISOString() }
    }),

    pillarProgress: (userId: string, progressData: any) => ({
      event_type: "pillar_progress",
      user_id: userId,
      data: progressData,
      metadata: { timestamp: new Date().toISOString() }
    })
  }
};
