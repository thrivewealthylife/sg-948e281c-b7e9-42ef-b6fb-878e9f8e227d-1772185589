import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { getCourseContextForPillar } from "./aiGroundingService";

type PillarAgent = Database["public"]["Tables"]["pillar_agents"]["Row"];
type PillarAgentInsert = Database["public"]["Tables"]["pillar_agents"]["Insert"];
type PillarAgentSection = Database["public"]["Tables"]["pillar_agent_sections"]["Row"];
type PillarAgentSectionInsert = Database["public"]["Tables"]["pillar_agent_sections"]["Insert"];

// Explicit types to prevent TS errors
type LessonType = Database["public"]["Tables"]["course_lessons"]["Row"];
type ModuleType = Database["public"]["Tables"]["course_modules"]["Row"] & {
  course_lessons: LessonType[];
};
type CourseType = Database["public"]["Tables"]["courses"]["Row"] & {
  course_modules: ModuleType[];
};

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

      // Use `any` to break the type instantiation loop. This is a pragmatic fix.
      const agents = agentsData as any[];
      if (!agents || agents.length === 0) return [];

      const agentsWithSections: PillarAgentWithSections[] = [];

      for (const agent of agents) {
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
   */
  async getCourseContentForPillar(pillarId: string): Promise<string> {
    try {
      // Step 1: Fetch published courses for the pillar
      const { data: courses, error: coursesError } = await supabase
        .from("courses")
        .select("id, title")
        .eq("pillar_id", pillarId)
        .eq("is_published", true);

      if (coursesError) throw coursesError;
      if (!courses || courses.length === 0) return "";

      const courseIds = (courses as any[]).map((c: any) => c.id);

      // Step 2: Fetch modules for those courses
      const { data: modules, error: modulesError } = await supabase
        .from("course_modules")
        .select("id, title, course_id")
        .in("course_id", courseIds);
      
      if (modulesError) throw modulesError;
      if (!modules || modules.length === 0) return "";

      const moduleIds = (modules as any[]).map((m: any) => m.id);
      const modulesByCourseId = new Map<string, any[]>();
      (modules as any[]).forEach((m: any) => {
        if (!modulesByCourseId.has(m.course_id)) {
          modulesByCourseId.set(m.course_id, []);
        }
        modulesByCourseId.get(m.course_id)!.push(m);
      });

      // Step 3: Fetch lessons for those modules
      const { data: lessons, error: lessonsError } = await supabase
        .from("course_lessons")
        .select("id, title, description, content, module_id")
        .in("module_id", moduleIds);

      if (lessonsError) throw lessonsError;
      if (!lessons || lessons.length === 0) return "";
      
      const lessonsByModuleId = new Map<string, any[]>();
      (lessons as any[]).forEach((l: any) => {
        if (!lessonsByModuleId.has(l.module_id)) {
          lessonsByModuleId.set(l.module_id, []);
        }
        lessonsByModuleId.get(l.module_id)!.push(l);
      });

      // Step 4: Assemble the text content
      const courseTexts: string[] = [];
      (courses as any[]).forEach((course: any) => {
        const courseModules = modulesByCourseId.get(course.id) || [];
        courseModules.forEach((mod: any) => {
          const moduleLessons = lessonsByModuleId.get(mod.id) || [];
          moduleLessons.forEach((lesson: any) => {
            const lessonText = [
              `**Lesson: ${lesson.title}**`,
              `Module: ${mod.title}`,
              `Course: ${course.title}`,
              lesson.description || "",
              lesson.content || ""
            ].filter(Boolean).join("\n").trim();
            
            if (lessonText) {
              courseTexts.push(lessonText);
            }
          });
        });
      });

      return courseTexts.join("\n\n---\n\n");
    } catch (error) {
      console.error("[pillarAgentService] Error loading course content:", error);
      return "";
    }
  },

  /**
   * Load content library items tied to a pillar
   */
  async getContentLibraryForPillar(pillarId: string): Promise<ContentLibraryItem[]> {
    try {
      // Get pillar details first
      const { data: pillar } = await supabase
        .from("pillars")
        .select("name, slug")
        .eq("id", pillarId)
        .single();

      if (!pillar) return [];

      const pillarName = pillar.name || pillar.slug;
      const items: ContentLibraryItem[] = [];

      // Fetch meditations tagged to this pillar
      const { data: meditations } = await supabase
        .from("content_library")
        .select("id, title, description, duration")
        .eq("content_type", "meditation")
        .or(`tags.cs.{${pillarName}},pillar_tags.cs.{${pillarName}}`);

      if (meditations) {
        items.push(...meditations.map(m => ({
          id: m.id,
          title: m.title,
          type: 'meditation' as const,
          description: m.description || undefined,
          duration: m.duration || undefined
        })));
      }

      // Fetch affirmations tagged to this pillar
      const { data: affirmations } = await supabase
        .from("content_library")
        .select("id, title, description")
        .eq("content_type", "affirmation")
        .or(`tags.cs.{${pillarName}},pillar_tags.cs.{${pillarName}}`);

      if (affirmations) {
        items.push(...affirmations.map(a => ({
          id: a.id,
          title: a.title,
          type: 'affirmation' as const,
          description: a.description || undefined
        })));
      }

      // Fetch visualizations tagged to this pillar
      const { data: visualizations } = await supabase
        .from("content_library")
        .select("id, title, description, duration")
        .eq("content_type", "visualization")
        .or(`tags.cs.{${pillarName}},pillar_tags.cs.{${pillarName}}`);

      if (visualizations) {
        items.push(...visualizations.map(v => ({
          id: v.id,
          title: v.title,
          type: 'visualization' as const,
          description: v.description || undefined,
          duration: v.duration || undefined
        })));
      }

      return items;
    } catch (error) {
      console.error("[pillarAgentService] Error loading content library:", error);
      return [];
    }
  },

  /**
   * Build system prompt from agent sections WITH course content and content library grounding
   */
  async buildGroundedSystemPrompt(
    agent: any, // Use `any` to break the type instantiation loop.
    userName: string,
    pillarId: string
  ): Promise<string> {
    const sectionMap: Record<string, string> = {};
    agent.sections.forEach((section: PillarAgentSection) => {
      sectionMap[section.section_key] = section.section_content ?? "";
    });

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

    // NEW: Add course content grounding
    const courseContent = await this.getCourseContentForPillar(pillarId);
    if (courseContent && courseContent.length > 0) {
      parts.push(`**Knowledge Base (Course Content):**\nYou have access to the following lessons from this pillar's curriculum. Use this content to answer specific questions about the program:\n\n${courseContent}`);
    }

    // NEW: Add content library grounding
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
  buildSystemPrompt(agent: any, userName: string): string { // Use `any` to break the type instantiation loop.
    const sectionMap: Record<string, string> = {};
    agent.sections.forEach((section: PillarAgentSection) => {
      sectionMap[section.section_key] = section.section_content ?? "";
    });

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
