import { supabase } from "@/integrations/supabase/client";

// Local type for Supabase JSON column
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface NoemAgent {
  id: string;
  pillar_id: string;
  pillar_name: string;
  agent_id: string;
  agent_name: string;
  webhook_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface NoemChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface NoemChatSession {
  id: string;
  user_id: string;
  pillar_id: string;
  agent_id: string;
  messages: NoemChatMessage[];
  created_at: string;
  updated_at: string;
}

/**
 * Service for managing Noem AI agents and their configurations
 */
export const noemAgentService = {
  /**
   * Get the Noem agent configuration for a specific pillar
   */
  async getAgentForPillar(pillarId: string): Promise<NoemAgent | null> {
    try {
      // Handle "general" pillar - query for agents with null pillar_id
      if (pillarId === "general") {
        const { data, error } = await supabase
          .from("noem_agents")
          .select("*")
          .is("pillar_id", null)
          .eq("is_active", true)
          .maybeSingle();

        if (error) throw error;
        return data as NoemAgent | null;
      }

      // For specific pillars, query by pillar_id UUID
      const { data, error } = await supabase
        .from("noem_agents")
        .select("*")
        .eq("pillar_id", pillarId)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;
      return data as NoemAgent | null;
    } catch (error) {
      console.error("[NoemAgent] Error fetching agent for pillar:", error);
      return null;
    }
  },

  /**
   * Get all active Noem agents
   */
  async getAllAgents(): Promise<NoemAgent[]> {
    try {
      const { data, error } = await supabase
        .from("noem_agents")
        .select("*")
        .eq("is_active", true)
        .order("pillar_name", { ascending: true });

      if (error) throw error;

      return (data as NoemAgent[]) || [];
    } catch (error) {
      console.error("[NoemAgent] Error fetching all agents:", error);
      return [];
    }
  },

  /**
   * Create or update a Noem agent configuration
   */
  async upsertAgent(agent: Omit<NoemAgent, "id" | "created_at" | "updated_at">): Promise<NoemAgent> {
    try {
      const { data, error } = await supabase
        .from("noem_agents")
        .upsert(
          {
            ...agent,
            updated_at: new Date().toISOString()
          },
          {
            onConflict: "pillar_id"
          }
        )
        .select()
        .single();

      if (error) throw error;

      return data as NoemAgent;
    } catch (error) {
      console.error("[NoemAgent] Error upserting agent:", error);
      throw error;
    }
  },

  /**
   * Delete a Noem agent configuration
   */
  async deleteAgent(pillarId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("noem_agents")
        .delete()
        .eq("pillar_id", pillarId);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error("[NoemAgent] Error deleting agent:", error);
      return false;
    }
  },

  /**
   * Send a message to a Noem agent via API
   */
  async sendMessage(
    agentId: string,
    message: string,
    sessionId?: string,
    context?: Record<string, any>
  ): Promise<{ response: string; sessionId: string }> {
    try {
      const payload = {
        agent_id: agentId,
        message,
        session_id: sessionId,
        context: {
          ...context,
          agent_id: agentId,
          timestamp: new Date().toISOString(),
          platform: "thrive-wealthy-life"
        }
      };

      const doFetch = async () =>
        fetch("/api/noem/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

      let response = await doFetch();
      if (response.status === 504) {
        await new Promise((r) => setTimeout(r, 1500));
        response = await doFetch();
      }

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        let errorMsg = text;
        try {
          const json = text ? JSON.parse(text) : await response.json().catch(() => null);
          if (json && typeof json === "object") {
            errorMsg = (json as Record<string, any>).error || JSON.stringify(json);
          }
        } catch {
          // keep fallback text
        }
        throw new Error(errorMsg || `Failed to send message: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        response: data.response,
        sessionId: data.session_id || sessionId || ""
      };
    } catch (error) {
      console.error("[NoemAgent] Error sending message:", error);
      throw error;
    }
  },

  /**
   * Create a new chat session for a user
   */
  async createSession(userId: string, pillarId: string, agentId: string): Promise<NoemChatSession> {
    try {
      const { data, error } = await supabase
        .from("noem_chat_sessions")
        .insert({
          user_id: userId,
          pillar_id: pillarId,
          agent_id: agentId,
          messages: [] as unknown as Json,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        ...data,
        messages: (Array.isArray(data.messages) ? data.messages : []) as unknown as NoemChatMessage[],
      };
    } catch (error) {
      console.error("[NoemAgent] Error creating session:", error);
      throw error;
    }
  },

  /**
   * Get chat session by ID
   */
  async getSession(sessionId: string): Promise<NoemChatSession | null> {
    try {
      const { data, error } = await supabase
        .from("noem_chat_sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return null;
        }
        throw error;
      }

      return {
        ...data,
        messages: (Array.isArray(data.messages) ? data.messages : []) as unknown as NoemChatMessage[],
      };
    } catch (error) {
      console.error("[NoemAgent] Error fetching session:", error);
      return null;
    }
  },

  /**
   * Update chat session with new messages
   */
  async updateSession(sessionId: string, messages: NoemChatMessage[]): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("noem_chat_sessions")
        .update({
          messages: messages as unknown as Json,
          updated_at: new Date().toISOString()
        })
        .eq("id", sessionId);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error("[NoemAgent] Error updating session:", error);
      return false;
    }
  },

  /**
   * Get user's chat sessions for a specific pillar
   */
  async getUserSessions(userId: string, pillarId?: string): Promise<NoemChatSession[]> {
    try {
      let query = supabase
        .from("noem_chat_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (pillarId) {
        query = query.eq("pillar_id", pillarId);
      }

      const { data, error } = await query;

      if (error) throw error;

      return (data || []).map(s => ({
        ...s,
        messages: (Array.isArray(s.messages) ? s.messages : []) as unknown as NoemChatMessage[],
      }));
    } catch (error) {
      console.error("[NoemAgent] Error fetching user sessions:", error);
      return [];
    }
  }
};
