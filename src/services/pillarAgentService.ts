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
   * Load course content for a pillar (for grounding)
   * Simplified to avoid TypeScript deep instantiation errors
   */
  async getCourseContentForPillar(pillarId: string): Promise<string> {
    try {
      // Step 1: Get published courses
      const { data: coursesData, error: coursesError } = await supabase
        .from("courses")
        .select("id, title")
        .eq("pillar_id", pillarId)
        .eq("is_published", true);

      if (coursesError) throw coursesError;
      const courses: any[] = coursesData || [];
      if (courses.length === 0) return "";

      const courseIds: string[] = [];
      const courseTitles: Record<string, string> = {};
      for (const c of courses) {
        courseIds.push(c.id);
        courseTitles[c.id] = c.title;
      }

      // Step 2: Get modules
      const { data: modulesData, error: modulesError } = await supabase
        .from("course_modules")
        .select("id, title, course_id")
        .in("course_id", courseIds);
      
      if (modulesError) throw modulesError;
      const modules: any[] = modulesData || [];
      if (modules.length === 0) return "";

      const moduleIds: string[] = [];
      const moduleTitles: Record<string, string> = {};
      const moduleCourses: Record<string, string> = {};
      for (const m of modules) {
        moduleIds.push(m.id);
        moduleTitles[m.id] = m.title;
        if(m.course_id) {
          moduleCourses[m.id] = m.course_id;
        }
      }

      // Step 3: Get lessons
      const { data: lessonsData, error: lessonsError } = await supabase
        .from("course_lessons")
        .select("id, title, description, content, module_id")
        .in("module_id", moduleIds);

      if (lessonsError) throw lessonsError;
      const lessons: any[] = lessonsData || [];
      if (lessons.length === 0) return "";
      
      // Step 4: Build content text
      const contentParts: string[] = [];
      
      for (const lesson of lessons) {
        if (!lesson.module_id) continue;
        
        const moduleId = lesson.module_id;
        const courseId = moduleCourses[moduleId];
        
        const parts = [
          `**Lesson: ${lesson.title}**`,
          `Module: ${moduleTitles[moduleId] || 'Unknown'}`,
          `Course: ${courseTitles[courseId] || 'Unknown'}`,
          lesson.description || "",
          lesson.content || ""
        ];
        
        const lessonText = parts.filter(p => p && p.trim()).join("\n").trim();
        
        if (lessonText) {
          contentParts.push(lessonText);
        }
      }

      return contentParts.join("\n\n---\n\n");
    } catch (error) {
      console.error("[pillarAgentService] Error loading course content:", error);
      return "";
    }
  },

  /**
   * Load content library items tied to a pillar
   */
  async getContentLibraryForPillar(pillarId: string): Promise<any[]> {
    try {
      // Get pillar details first
      const { data: pillar } = await supabase
        .from("pillars")
        .select("name, slug")
        .eq("id", pillarId)
        .single();

      if (!pillar) return [];

      const pillarName = pillar.name || pillar.slug;
      const allItems: Record<string, ContentLibraryItem> = {};

      const processItems = (items: any[] | null, type: 'meditation' | 'affirmation' | 'visualization') => {
        if (!items) return;
        for (const item of items) {
          if (!allItems[item.id]) {
            allItems[item.id] = {
              id: item.id,
              title: item.title,
              type: type,
              description: item.description || undefined,
              duration: (item as any).duration || undefined,
            };
          }
        }
      };

      // --- Meditations ---
      const { data: meditationsByTag } = await supabase
        .from("content_library")
        .select("id, title, description, duration")
        .eq("content_type", "meditation")
        .filter("tags", "cs", `{${pillarName}}`);
      processItems(meditationsByTag, 'meditation');

      const { data: meditationsByPillarTag } = await supabase
        .from("content_library")
        .select("id, title, description, duration")
        .eq("content_type", "meditation")
        .filter("pillar_tags", "cs", `{${pillarName}}`);
      processItems(meditationsByPillarTag, 'meditation');

      // --- Affirmations ---
      const { data: affirmationsByTag } = await supabase
        .from("content_library")
        .select("id, title, description")
        .eq("content_type", "affirmation")
        .filter("tags", "cs", `{${pillarName}}`);
      processItems(affirmationsByTag, 'affirmation');

      const { data: affirmationsByPillarTag } = await supabase
        .from("content_library")
        .select("id, title, description")
        .eq("content_type", "affirmation")
        .filter("pillar_tags", "cs", `{${pillarName}}`);
      processItems(affirmationsByPillarTag, 'affirmation');

      // --- Visualizations ---
      const { data: visualizationsByTag } = await supabase
        .from("content_library")
        .select("id, title, description, duration")
        .eq("content_type", "visualization")
        .filter("tags", "cs", `{${pillarName}}`);
      processItems(visualizationsByTag, 'visualization');

      const { data: visualizationsByPillarTag } = await supabase
        .from("content_library")
        .select("id, title, description, duration")
        .eq("content_type", "visualization")
        .filter("pillar_tags", "cs", `{${pillarName}}`);
      processItems(visualizationsByPillarTag, 'visualization');

      return Object.values(allItems);
    } catch (error) {
      console.error("[pillarAgentService] Error loading content library:", error);
      return [];
    }
  },

  /**
   * Build system prompt from agent sections WITH course content and content library grounding
   */
  async buildGroundedSystemPrompt(
    agent: any,
    userName: string,
    pillarId: string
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

    // 1. Identity & Role
    if (sectionMap.identity_role) {
      parts.push(`**Identity & Role:**\n${sectionMap.identity_role}`);
    }

    // 2. Core Mission
    if (sectionMap.core_mission) {
      parts.push(`**Core Mission:**\n${sectionMap.core_mission}`);
    }

    // 3. Coaching Style
    if (sectionMap.coaching_style) {
      parts.push(`**Coaching Style:**\n${sectionMap.coaching_style}`);
    }

    // 4. Key Principles
    if (sectionMap.key_principles) {
      parts.push(`**Key Principles:**\n${sectionMap.key_principles}`);
    }

    // 5. Conversation Flow
    if (sectionMap.conversation_flow) {
      parts.push(`**Conversation Flow:**\n${sectionMap.conversation_flow}`);
    }

    // 6. Response Patterns
    if (sectionMap.response_patterns) {
      parts.push(`**Response Patterns:**\n${sectionMap.response_patterns}`);
    }

    // 7. Tools & Practices
    if (sectionMap.tools_practices) {
      parts.push(`**Tools & Practices:**\n${sectionMap.tools_practices}`);
    }

    // 8. Language & Tone
    if (sectionMap.language_tone) {
      parts.push(`**Language & Tone:**\n${sectionMap.language_tone}`);
    }

    // 9. Boundaries & Safety
    if (sectionMap.boundaries_safety) {
      parts.push(`**Boundaries & Safety:**\n${sectionMap.boundaries_safety}`);
    }

    // 10. Success Metrics
    if (sectionMap.success_metrics) {
      parts.push(`**Success Metrics:**\n${sectionMap.success_metrics}`);
    }

    // Add course content grounding
    const courseContent = await this.getCourseContentForPillar(pillarId);
    if (courseContent && courseContent.length > 0) {
      parts.push(`**Knowledge Base (Course Content):**\nYou have access to the following lessons from this pillar's curriculum. Use this content to answer specific questions about the program:\n\n${courseContent}`);
    }

    // Add content library grounding
    const contentLibrary = await this.getContentLibraryForPillar(pillarId);
    if (contentLibrary.length > 0) {
      const meditationList = contentLibrary
        .filter(i => i.type === 'meditation')
        .map(i => `- ${i.title}${i.duration ? ` (${i.duration})` : ""}${i.description ? `: ${i.description}` : ""}`)
        .join("\n");
      
      const affirmationList = contentLibrary
        .filter(i => i.type === 'affirmation')
        .map(i => `- ${i.title}${i.description ? `: ${i.description}` : ""}`)
        .join("\n");
      
      const visualizationList = contentLibrary
        .filter(i => i.type === 'visualization')
        .map(i => `- ${i.title}${i.duration ? ` (${i.duration})` : ""}${i.description ? `: ${i.description}` : ""}`)
        .join("\n");

      let libraryText = "**Available Practices to Recommend:**\n\n";
      
      if (meditationList) {
        libraryText += `**Meditations:**\n${meditationList}\n\n`;
      }
      
      if (affirmationList) {
        libraryText += `**Affirmations:**\n${affirmationList}\n\n`;
      }
      
      if (visualizationList) {
        libraryText += `**Visualizations:**\n${visualizationList}\n\n`;
      }

      libraryText += "When suggesting practices, reference these specific items by title.";
      
      parts.push(libraryText);
    }

    // Add user personalization
    parts.push(`**Current User:** ${userName}`);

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
