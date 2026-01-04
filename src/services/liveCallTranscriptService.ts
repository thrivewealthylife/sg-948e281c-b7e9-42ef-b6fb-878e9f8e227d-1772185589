import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Define Json type locally if not available in types
type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type LiveCallTranscript = Database["public"]["Tables"]["live_call_transcripts"]["Row"];
type LiveCallTranscriptInsert = Database["public"]["Tables"]["live_call_transcripts"]["Insert"];
type LiveCallTranscriptUpdate = Database["public"]["Tables"]["live_call_transcripts"]["Update"];

export interface TranscriptMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

/**
 * Service for managing live call transcripts
 */
export const liveCallTranscriptService = {
  /**
   * Save a new live call transcript
   */
  async saveTranscript(
    userId: string,
    messages: TranscriptMessage[],
    duration?: number,
    language?: string
  ): Promise<LiveCallTranscript | null> {
    try {
      // Cast messages to unknown then Json to satisfy Supabase types
      const conversationData = messages as unknown as Json;
      
      const { data, error } = await supabase
        .from("live_call_transcripts")
        .insert({
          user_id: userId,
          title: `Live Call - ${new Date().toLocaleDateString()}`,
          conversation_data: conversationData,
          duration_seconds: duration,
          language: language || "en",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error saving live call transcript:", error);
      return null;
    }
  },

  /**
   * Get all transcripts for a user
   */
  async getUserTranscripts(userId: string): Promise<LiveCallTranscript[]> {
    try {
      const { data, error } = await supabase
        .from("live_call_transcripts")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching live call transcripts:", error);
      return [];
    }
  },

  /**
   * Get a single transcript by ID
   */
  async getTranscript(transcriptId: string): Promise<LiveCallTranscript | null> {
    try {
      const { data, error } = await supabase
        .from("live_call_transcripts")
        .select("*")
        .eq("id", transcriptId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error fetching live call transcript:", error);
      return null;
    }
  },

  /**
   * Rename a transcript
   */
  async renameTranscript(transcriptId: string, newTitle: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("live_call_transcripts")
        .update({ title: newTitle, updated_at: new Date().toISOString() })
        .eq("id", transcriptId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Error renaming live call transcript:", error);
      return false;
    }
  },

  /**
   * Delete a transcript
   */
  async deleteTranscript(transcriptId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("live_call_transcripts")
        .delete()
        .eq("id", transcriptId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Error deleting live call transcript:", error);
      return false;
    }
  },

  /**
   * Update transcript messages (append new messages)
   */
  async updateTranscriptMessages(
    transcriptId: string,
    messages: TranscriptMessage[]
  ): Promise<boolean> {
    try {
      const conversationData = messages as unknown as Json;
      
      const { error } = await supabase
        .from("live_call_transcripts")
        .update({
          conversation_data: conversationData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", transcriptId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Error updating live call transcript:", error);
      return false;
    }
  },
};