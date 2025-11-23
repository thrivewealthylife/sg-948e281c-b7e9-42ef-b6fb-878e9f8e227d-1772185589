
import { supabase } from "@/integrations/supabase/client";

interface MasterAgentSection {
  id: string;
  section_key: string;
  section_title: string;
  section_content: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

// Ensure options are formatted for tap-first UI
const OPTIONS_FORMAT_GUIDELINE = `
Interaction Guidelines for Choices:
- When offering choices, always format them to be easily tappable:
  1) Prefer a single line starting with "Options:" then short labels separated by commas. Example:
     Options: Guided meditation, Visualization, Journal prompt
  2) Or use bullet lines:
     - Guided meditation
     - Visualization
     - Journal prompt
- Keep labels concise (2–5 words) and action-oriented.
- Avoid embedding long sentences or explanations in the option label.
`;

export const masterAgentService = {
  /**
   * Get master agent configuration (available to all users for reading)
   */
  async getMasterAgentSections(): Promise<MasterAgentSection[]> {
    try {
      const { data, error } = await supabase
        .from("master_agent_sections")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      return (data as MasterAgentSection[]) || [];
    } catch (error) {
      console.error("[masterAgentService] Error fetching sections:", error);
      return [];
    }
  },

  /**
   * Upsert master agent configuration (admin only)
   */
  async upsertMasterAgent(sections: Record<string, string>): Promise<boolean> {
    try {
      // Delete all existing sections
      await supabase.from("master_agent_sections").delete().neq("id", "00000000-0000-0000-0000-000000000000");

      // Insert new sections
      const sectionInserts = Object.entries(sections)
        .filter(([_, content]) => content && content.trim().length > 0)
        .map(([key, content], index) => ({
          section_key: key,
          section_title: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          section_content: content.trim(),
          display_order: index + 1,
        }));

      if (sectionInserts.length > 0) {
        const { error } = await supabase
          .from("master_agent_sections")
          .insert(sectionInserts);

        if (error) throw error;
      }

      return true;
    } catch (error) {
      console.error("[masterAgentService] Error upserting master agent:", error);
      throw error;
    }
  },

  /**
   * Build system prompt from master agent sections with optional custom additions
   */
  buildSystemPrompt(sections: MasterAgentSection[], userName: string, customPrompt?: string): string {
    const sectionMap: Record<string, string> = {};
    sections.forEach(section => {
      sectionMap[section.section_key] = section.section_content;
    });

    const parts: string[] = [];

    // Standard section keys
    const instructionKeys = [
      "identity_role", "core_mission", "coaching_style", "key_principles",
      "conversation_flow", "response_patterns", "tools_practices",
      "language_tone", "boundaries_safety", "success_metrics"
    ];
    
    instructionKeys.forEach(key => {
      if (sectionMap[key]) {
        const title = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        parts.push(`**${title}:**\n${sectionMap[key]}`);
      }
    });

    // Add user personalization
    parts.push(`**Current User:** ${userName}`);

    // Add custom prompt if provided
    if (customPrompt && customPrompt.trim()) {
      parts.push(`**Additional Instructions:**\n${customPrompt.trim()}`);
    }

    const base = parts.join("\n\n");
    const final = [base, OPTIONS_FORMAT_GUIDELINE, `**Current User:** ${userName}`].filter(Boolean).join("\n\n");
    return final;
  },

  /**
   * Get default fallback prompt if master agent not configured
   */
  getDefaultPrompt(userName: string, customPrompt?: string): string {
    let prompt = `You are a supportive AI coach for Thrive Wealthy Life (TWL AI Chat), helping ${userName} with personal growth and manifestation.

Voice and Style:
- Be warm, friendly, and empowering. Use plain language and a conversational tone.
- Keep responses concise: 2–4 short paragraphs max. Use simple bullet points only when they truly help.
- Focus on clarity, practical steps, and encouragement.
- Always end with a brief friendly follow-up question or actionable suggestion to keep momentum (for example: "Would you like a 3-step plan for this?" or "Shall we set a tiny next action for today?").`;

    if (customPrompt && customPrompt.trim()) {
      prompt += "\n\nAdditional Instructions:\n" + customPrompt.trim();
    }

    const baseDefault = prompt;
    const final = [baseDefault, OPTIONS_FORMAT_GUIDELINE, `**Current User:** ${userName}`].filter(Boolean).join("\n\n");
    return final;
  }
};
