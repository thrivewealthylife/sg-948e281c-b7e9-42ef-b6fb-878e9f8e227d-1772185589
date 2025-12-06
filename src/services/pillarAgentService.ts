import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type PillarAgent = Database["public"]["Tables"]["pillar_agents"]["Row"];
type PillarAgentInsert = Database["public"]["Tables"]["pillar_agents"]["Insert"];
type PillarAgentSection = Database["public"]["Tables"]["pillar_agent_sections"]["Row"];
type PillarAgentSectionInsert = Database["public"]["Tables"]["pillar_agent_sections"]["Insert"];

export interface PillarAgentWithSections extends PillarAgent {
  sections: PillarAgentSection[];
}

interface ContentLibraryItem {
  id: string;
  title: string;
  type: 'meditation' | 'affirmation' | 'visualization';
  description?: string;
  duration?: string;
}

export const pillarAgentService = {
  /**
   * Get agent configuration for a pillar (public access for all users)
   */
  async getAgentForPillar(pillarId: string): Promise<PillarAgentWithSections | null> {
    try {
      const { data: agent, error: agentError } = await supabase
        .from("pillar_agents")
        .select("*")
        .eq("pillar_id", pillarId)
        .maybeSingle();

      if (agentError) throw agentError;
      if (!agent) return null;

      const { data: sections, error: sectionsError } = await supabase
        .from("pillar_agent_sections")
        .select("*")
        .eq("agent_id", agent.id)
        .order("section_key", { ascending: true });

      if (sectionsError) throw sectionsError;

      return {
        ...agent,
        sections: sections || []
      };
    } catch (error) {
      console.error("[pillarAgentService] Error fetching agent:", error);
      return null;
    }
  },

  /**
   * Get all pillar agents (admin only)
   */
  async getAllAgents(): Promise<any[]> {
    try {
      const { data: agentsData, error: agentsError } = await supabase
        .from("pillar_agents")
        .select(`
          *,
          pillars!inner(id, name, slug)
        `)
        .order("created_at", { ascending: true });

      if (agentsError) throw agentsError;
      if (!agentsData || agentsData.length === 0) return [];

      const agentsWithSections: any[] = [];

      for (const agent of agentsData) {
        const { data: sections, error: sectionsError } = await supabase
          .from("pillar_agent_sections")
          .select("*")
          .eq("agent_id", agent.id)
          .order("section_key", { ascending: true });

        if (sectionsError) {
          console.error("[pillarAgentService] Error fetching sections:", sectionsError);
          continue;
        }

        agentsWithSections.push({
          ...agent,
          sections: sections || []
        });
      }

      return agentsWithSections;
    } catch (error) {
      console.error("[pillarAgentService] Error fetching all agents:", error);
      return [];
    }
  },

  /**
   * Create or update agent for a pillar (admin only)
   */
  async upsertAgent(
    pillarId: string,
    data: {
      agent_name?: string;
      is_active?: boolean;
      sections: Record<string, string>;
    }
  ): Promise<PillarAgentWithSections | null> {
    try {
      // Check if agent exists
      const { data: existingAgent } = await supabase
        .from("pillar_agents")
        .select("id")
        .eq("pillar_id", pillarId)
        .maybeSingle();

      let agentId: string;

      if (existingAgent) {
        // Update existing agent
        const { data: updatedAgent, error: updateError } = await supabase
          .from("pillar_agents")
          .update({
            agent_name: data.agent_name,
            is_active: data.is_active,
            updated_at: new Date().toISOString()
          })
          .eq("id", existingAgent.id)
          .select()
          .single();

        if (updateError) throw updateError;
        agentId = updatedAgent.id;
      } else {
        // Create new agent
        const agentInsert: PillarAgentInsert = {
          pillar_id: pillarId,
          agent_name: data.agent_name,
          is_active: data.is_active ?? true
        };

        const { data: newAgent, error: createError } = await supabase
          .from("pillar_agents")
          .insert(agentInsert)
          .select()
          .single();

        if (createError) throw createError;
        agentId = newAgent.id;
      }

      // Delete existing sections
      await supabase
        .from("pillar_agent_sections")
        .delete()
        .eq("agent_id", agentId);

      // Insert new sections
      const sectionInserts: PillarAgentSectionInsert[] = Object.entries(data.sections)
        .filter(([_, content]) => content && content.trim().length > 0)
        .map(([key, content], index) => ({
          agent_id: agentId,
          section_key: key,
          section_title: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          section_content: content.trim(),
          display_order: index + 1,
        }));

      if (sectionInserts.length > 0) {
        const { error: sectionsError } = await supabase
          .from("pillar_agent_sections")
          .insert(sectionInserts);

        if (sectionsError) throw sectionsError;
      }

      // Fetch and return complete agent with sections
      return await this.getAgentForPillar(pillarId);
    } catch (error) {
      console.error("[pillarAgentService] Error upserting agent:", error);
      throw error;
    }
  },

  /**
   * Delete agent configuration (admin only)
   */
  async deleteAgent(pillarId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("pillar_agents")
        .delete()
        .eq("pillar_id", pillarId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("[pillarAgentService] Error deleting agent:", error);
      return false;
    }
  },

  /**
   * Build system prompt from agent sections WITH course content and content library grounding
   * NOW WITH LANGUAGE SUPPORT
   */
  async buildGroundedSystemPrompt(
    agent: any,
    userName: string,
    pillarId: string,
    userLanguage: 'en' | 'fr' | 'es' | 'ar' = 'en'
  ): Promise<string> {
    const sectionMap: Record<string, string> = {};
    if (agent.sections && Array.isArray(agent.sections)) {
      agent.sections.forEach((section: any) => {
        if (section && section.section_key && section.section_content) {
          sectionMap[section.section_key] = section.section_content;
        }
      });
    }

    const parts: string[] = [];

    // 1. Language Instruction (CRITICAL - Must be first!)
    const languageInstructions = {
      'en': 'You must respond in English. All your messages, feedback, and guidance should be in English.',
      'fr': 'Tu dois répondre en français. Tous tes messages, retours et conseils doivent être en français.',
      'es': 'Debes responder en español. Todos tus mensajes, comentarios y orientación deben estar en español.',
      'ar': 'يجب أن ترد باللغة العربية. يجب أن تكون جميع رسائلك وملاحظاتك وإرشاداتك باللغة العربية.'
    };
    parts.push(`**CRITICAL INSTRUCTION - Language:**\n${languageInstructions[userLanguage]}\n\nNEVER switch languages mid-conversation. Maintain consistency.`);

    // 2. Agent Instructions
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

    // 3. Load and add course content grounding
    try {
      const { data: coursesData, error: coursesError } = await supabase
        .from("courses").select("id, title").eq("pillar_id", pillarId).eq("is_published", true);
      if (coursesError) throw coursesError;
      
      if (coursesData && coursesData.length > 0) {
        const courseIds = coursesData.map(c => c.id);
        const { data: modulesData, error: modulesError } = await supabase
          .from("course_modules").select("id, title, course_id").in("course_id", courseIds);
        if (modulesError) throw modulesError;

        if (modulesData && modulesData.length > 0) {
          const moduleIds = modulesData.map(m => m.id);
          const { data: lessonsData, error: lessonsError } = await supabase
            .from("course_lessons").select("id, title, description, content, module_id").in("module_id", moduleIds);
          if (lessonsError) throw lessonsError;

          if (lessonsData && lessonsData.length > 0) {
            const courseMap = new Map(coursesData.map(c => [c.id, c.title]));
            const moduleMap = new Map(modulesData.map(m => [m.id, { title: m.title, course_id: m.course_id }]));
            
            const courseContentParts: string[] = [];
            for (const lesson of lessonsData) {
              const courseModule = moduleMap.get(lesson.module_id);
              if (!courseModule) continue;
              const courseTitle = courseMap.get(courseModule.course_id);
              
              const lessonText = [
                `**Lesson: ${lesson.title}**`,
                `Module: ${courseModule.title || 'Unknown'}`,
                `Course: ${courseTitle || 'Unknown'}`,
                lesson.description || "",
                lesson.content || ""
              ].filter(p => p && p.trim()).join("\n").trim();
              
              if (lessonText) courseContentParts.push(lessonText);
            }
            const courseContent = courseContentParts.join("\n\n---\n\n");
            if (courseContent) {
              parts.push(`**Knowledge Base (Course Content):**\nYou have access to the following lessons from this pillar's curriculum. Use this content to answer specific questions about the program:\n\n${courseContent}`);
            }
          }
        }
      }
    } catch(e) { console.error("Error loading course content for grounding:", e); }


    // 4. Load and add content library grounding
    try {
        const { data: pillar } = await supabase.from("pillars").select("name, slug").eq("id", pillarId).single();
        if (pillar) {
            const pillarName = pillar.name || pillar.slug;
            const { data: libraryItems, error: libraryError } = await supabase
              .from("content_library")
              .select("id, title, description, duration, type")
              .or(`tags.cs.{${pillarName}},pillar_tags.cs.{${pillarName}}`);
            
            if (libraryError) throw libraryError;

            if (libraryItems && libraryItems.length > 0) {
                const meditationList = libraryItems.filter(i => (i as any).type === 'meditation').map(i => `- ${i.title}${(i as any).duration ? ` (${(i as any).duration})` : ""}`).join("\n");
                const affirmationList = libraryItems.filter(i => (i as any).type === 'affirmation').map(i => `- ${i.title}`).join("\n");
                const visualizationList = libraryItems.filter(i => (i as any).type === 'visualization').map(i => `- ${i.title}${(i as any).duration ? ` (${(i as any).duration})` : ""}`).join("\n");

                let libraryText = "**Available Practices to Recommend:**\n\n";
                if (meditationList) libraryText += `**Meditations:**\n${meditationList}\n\n`;
                if (affirmationList) libraryText += `**Affirmations:**\n${affirmationList}\n\n`;
                if (visualizationList) libraryText += `**Visualizations:**\n${visualizationList}\n\n`;
                libraryText += "When suggesting practices, reference these specific items by title.";
                parts.push(libraryText);
            }
        }
    } catch(e) { console.error("Error loading content library for grounding:", e); }

    // 5. Add user personalization with language context
    parts.push(`**Current User:** ${userName} (Preferred Language: ${userLanguage.toUpperCase()})`);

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

    parts.push(OPTIONS_FORMAT_GUIDELINE);

    return parts.join("\n\n");
  },

  /**
   * Legacy method for backward compatibility (without grounding)
   */
  buildSystemPrompt(agent: any, userName: string): string {
    const sectionMap: Record<string, string> = {};
    if (agent.sections && Array.isArray(agent.sections)) {
      agent.sections.forEach((section: any) => {
        if (section && section.section_key && section.section_content) {
          sectionMap[section.section_key] = section.section_content;
        }
      });
    }

    const parts: string[] = [];

    if (sectionMap.identity_role) {
      parts.push(`**Identity & Role:**\n${sectionMap.identity_role}`);
    }

    if (sectionMap.core_mission) {
      parts.push(`**Core Mission:**\n${sectionMap.core_mission}`);
    }

    if (sectionMap.coaching_style) {
      parts.push(`**Coaching Style:**\n${sectionMap.coaching_style}`);
    }

    if (sectionMap.key_principles) {
      parts.push(`**Key Principles:**\n${sectionMap.key_principles}`);
    }

    if (sectionMap.conversation_flow) {
      parts.push(`**Conversation Flow:**\n${sectionMap.conversation_flow}`);
    }

    if (sectionMap.response_patterns) {
      parts.push(`**Response Patterns:**\n${sectionMap.response_patterns}`);
    }

    if (sectionMap.tools_practices) {
      parts.push(`**Tools & Practices:**\n${sectionMap.tools_practices}`);
    }

    if (sectionMap.language_tone) {
      parts.push(`**Language & Tone:**\n${sectionMap.language_tone}`);
    }

    if (sectionMap.boundaries_safety) {
      parts.push(`**Boundaries & Safety:**\n${sectionMap.boundaries_safety}`);
    }

    if (sectionMap.success_metrics) {
      parts.push(`**Success Metrics:**\n${sectionMap.success_metrics}`);
    }

    parts.push(`**Current User:** ${userName}`);

    return parts.join("\n\n");
  }
};
