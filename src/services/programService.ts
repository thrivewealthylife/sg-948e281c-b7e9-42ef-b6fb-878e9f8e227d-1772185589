import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type ProgramEnrollment = Database["public"]["Tables"]["program_enrollments"]["Row"];
type ModuleCompletion = Database["public"]["Tables"]["module_completions"]["Row"];
type ContentLibraryItem = Database["public"]["Tables"]["content_library"]["Row"];

export interface ProgramProgress {
  program: {
    id: string;
    name: string;
    description: string;
    total_modules: number;
  };
  enrollment: ProgramEnrollment;
  completed_modules: number;
  total_modules: number;
  completion_percentage: number;
  current_week: number;
  current_day: number;
  next_module?: ContentLibraryItem;
  upcoming_modules: ContentLibraryItem[];
}

export interface ModuleCompletionData {
  content_id: string;
  user_id: string;
  completion_source: "guided" | "recorded" | "manual";
  session_data?: Record<string, unknown>;
}

export const programService = {
  /**
   * Enroll user in the 6 Pillar Program
   */
  async enrollUser(userId: string, programId: string): Promise<ProgramEnrollment> {
    // Check if already enrolled
    const { data: existing } = await supabase
      .from("program_enrollments")
      .select("*")
      .eq("user_id", userId)
      .eq("program_id", programId)
      .single();

    if (existing) {
      return existing as ProgramEnrollment;
    }

    // Calculate target completion date (90 days from now for 6 Pillar Program)
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 90);

    const { data, error } = await supabase
      .from("program_enrollments")
      .insert({
        user_id: userId,
        program_id: programId,
        enrolled_at: new Date().toISOString(),
        target_completion_date: targetDate.toISOString(),
        status: "active"
      })
      .select()
      .single();

    if (error) throw error;
    return data as ProgramEnrollment;
  },

  /**
   * Record module completion from Noem agent
   */
  async recordModuleCompletion(data: ModuleCompletionData): Promise<ModuleCompletion> {
    // Check if already completed
    const { data: existing } = await supabase
      .from("module_completions")
      .select("*")
      .eq("user_id", data.user_id)
      .eq("content_id", data.content_id)
      .single();

    if (existing) {
      console.log("Module already completed:", data.content_id);
      return existing as ModuleCompletion;
    }

    const { data: completion, error } = await supabase
      .from("module_completions")
      .insert({
        user_id: data.user_id,
        content_id: data.content_id,
        completed_at: new Date().toISOString(),
        completion_source: data.completion_source,
        session_data: data.session_data
      })
      .select()
      .single();

    if (error) throw error;
    return completion as ModuleCompletion;
  },

  /**
   * Get user's program progress
   */
  async getProgramProgress(userId: string, programId: string): Promise<ProgramProgress | null> {
    // Get enrollment
    const { data: enrollment, error: enrollmentError } = await supabase
      .from("program_enrollments")
      .select("*")
      .eq("user_id", userId)
      .eq("program_id", programId)
      .single();

    if (enrollmentError || !enrollment) {
      return null;
    }

    // Get all modules in the program
    const { data: allModules, error: modulesError } = await supabase
      .from("content_library")
      .select("*")
      .eq("program_id", programId)
      .eq("type", "program_module")
      .eq("is_active", true)
      .order("sequence_order", { ascending: true });

    if (modulesError) throw modulesError;

    const totalModules = allModules?.length || 0;

    // Get completed modules
    const { data: completions, error: completionsError } = await supabase
      .from("module_completions")
      .select(`
        *,
        content_library!module_completions_content_id_fkey (
          id,
          title,
          program_id,
          sequence_order
        )
      `)
      .eq("user_id", userId)
      .in(
        "content_id",
        allModules?.map(m => m.id) || []
      );

    if (completionsError) throw completionsError;

    const completedModules = completions?.length || 0;
    const completionPercentage = totalModules > 0 ? (completedModules / totalModules) * 100 : 0;

    // Find next uncompleted module
    const completedIds = new Set(completions?.map(c => c.content_id) || []);
    const nextModule = allModules?.find(m => !completedIds.has(m.id));

    // Calculate current week/day based on completed modules
    // Assuming 7 days per week structure
    const currentDay = completedModules % 7 || 7;
    const currentWeek = Math.floor(completedModules / 7) + 1;

    // Get upcoming 5 modules
    const upcomingModules = allModules
      ?.filter(m => !completedIds.has(m.id))
      .slice(0, 5) || [];

    // Get program metadata
    const { data: program } = await supabase
      .from("programs")
      .select("id, name, description, total_modules")
      .eq("id", programId)
      .single();

    return {
      program: program || {
        id: programId,
        name: "6 Pillar Program",
        description: "Complete transformation program",
        total_modules: totalModules
      },
      enrollment: enrollment as ProgramEnrollment,
      completed_modules: completedModules,
      total_modules: totalModules,
      completion_percentage: completionPercentage,
      current_week: currentWeek,
      current_day: currentDay,
      next_module: nextModule as ContentLibraryItem | undefined,
      upcoming_modules: upcomingModules as ContentLibraryItem[]
    };
  },

  /**
   * Get all user enrollments with progress
   */
  async getUserEnrollments(userId: string): Promise<ProgramProgress[]> {
    const { data: enrollments, error } = await supabase
      .from("program_enrollments")
      .select("program_id")
      .eq("user_id", userId)
      .eq("status", "active");

    if (error) throw error;

    const progressPromises = enrollments?.map(e => 
      this.getProgramProgress(userId, e.program_id)
    ) || [];

    const results = await Promise.all(progressPromises);
    return results.filter((p): p is ProgramProgress => p !== null);
  },

  /**
   * Get module details by content ID
   */
  async getModuleDetails(contentId: string): Promise<ContentLibraryItem | null> {
    const { data, error } = await supabase
      .from("content_library")
      .select("*")
      .eq("id", contentId)
      .single();

    if (error) {
      console.error("Error fetching module details:", error);
      return null;
    }

    return data as ContentLibraryItem;
  },

  /**
   * Check if user has completed a specific module
   */
  async hasCompletedModule(userId: string, contentId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("module_completions")
      .select("id")
      .eq("user_id", userId)
      .eq("content_id", contentId)
      .single();

    return !error && !!data;
  },

  /**
   * Get user's recent module completions
   */
  async getRecentCompletions(userId: string, limit: number = 10): Promise<ModuleCompletion[]> {
    const { data, error } = await supabase
      .from("module_completions")
      .select(`
        *,
        content_library!module_completions_content_id_fkey (
          id,
          title,
          description,
          duration,
          category
        )
      `)
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []) as ModuleCompletion[];
  }
};
