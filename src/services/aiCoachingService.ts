import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/integrations/supabase/database.types";

type AICoachingHistory = Database["public"]["Tables"]["ai_coaching_history"]["Row"];
type AICoachingHistoryInsert = Database["public"]["Tables"]["ai_coaching_history"]["Insert"];

export const aiCoachingService = {
  async saveInteraction(interaction: AICoachingHistoryInsert) {
    const { data, error } = await supabase
      .from("ai_coaching_history")
      .insert(interaction)
      .select()
      .single();

    if (error) throw error;
    return data as AICoachingHistory;
  },

  async getUserHistory(userId: string, limit = 50) {
    const { data, error } = await supabase
      .from("ai_coaching_history")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  async getSessionHistory(userId: string, sessionId: string, limit = 50) {
    const { data, error } = await supabase
      .from("ai_coaching_history")
      .select("*")
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data;
  },

  async sendMessageToNoem(
    message: string,
    userId: string,
    contextData?: Record<string, unknown>
  ) {
    const response = {
      text: "I'm here to support your journey. This is a placeholder response until Noem AI is integrated.",
      suggestions: [
        "Tell me about your current goals",
        "Help me with today's practice",
        "Review my progress"
      ]
    };

    await this.saveInteraction({
      user_id: userId,
      message_type: "chat",
      user_message: message,
      ai_response: response.text,
      context_data: (contextData as Json) || {}
    });

    return response;
  },

  async logConversation(userId: string, userMessage: string, aiResponse: string, sessionId?: string) {
    // This combines saving the interaction and maintaining a session log.
    // In a real app, you might separate these concerns more.
    return this.saveInteraction({
      user_id: userId,
      session_id: sessionId,
      message_type: 'conversation',
      user_message: userMessage,
      ai_response: aiResponse,
    });
  }
};