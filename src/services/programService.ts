import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Correctly type against the new database view and tables
type ProgramEnrollment = Database["public"]["Tables"]["program_enrollments"]["Row"];
type ModuleCompletion = Database["public"]["Tables"]["module_completions"]["Row"];
type ContentLibraryItem = Database["public"]["Views"]["content_library"]["Row"];
type ModuleCompletionInsert = Database["public"]["Tables"]["module_completions"]["Insert"];
type Program = Database["public"]["Tables"]["programs"]["Row"];

export interface ProgramProgress {
  program: Program;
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
  user_id: string;
  program_id: string;
  enrollment_id: string;
  content_id: string;
  content_type: string;
  module_number: number;
  week_number?: number;
  day_number?: number;
  completion_source: "guided" | "recorded" | "manual";
  session_duration?: number;
  noem_session_id?: string;
  notes?: string;
  rating?: number;
  metadata?: Record<string, unknown>;
}

export const programService = {
  /**
   * Enroll user in a program.
   */
  async enrollUser(userId: string, programId: string): Promise<ProgramEnrollment> {
    const { data: existing } = await supabase
      .from("program_enrollments")
      .select("id")
      .eq("user_id", userId)
      .eq("program_id", programId)
      .single();

    if (existing) return existing as ProgramEnrollment;

    const { data, error } = await supabase
      .from("program_enrollments")
      .insert({ user_id: userId, program_id: programId, status: "active" })
      .select()
      .single();

    if (error) throw error;
    return data as ProgramEnrollment;
  },

  /**
   * Record module completion from Noem agent or other sources.
   */
  async recordModuleCompletion(data: ModuleCompletionData): Promise<ModuleCompletion> {
    const { data: existing } = await supabase
      .from("module_completions")
      .select("id")
      .eq("user_id", data.user_id)
      .eq("content_id", data.content_id)
      .single();

    if (existing) {
      console.warn(`Module ${data.content_id} already completed by user ${data.user_id}.`);
      return existing as ModuleCompletion;
    }

    const { data: completion, error } = await supabase
      .from("module_completions")
      .insert(data as ModuleCompletionInsert) // Cast to Insert type to ensure compatibility
      .select()
      .single();

    if (error) throw error;
    return completion as ModuleCompletion;
  },

  /**
   * Get user's progress for a specific program.
   */
  async getProgramProgress(userId: string, programId: string): Promise<ProgramProgress | null> {
    const { data: enrollment, error: enrollmentError } = await supabase
      .from("program_enrollments")
      .select("*")
      .eq("user_id", userId)
      .eq("program_id", programId)
      .single();

    if (enrollmentError || !enrollment) return null;

    const { data: program, error: programError } = await supabase
      .from("programs")
      .select("*")
      .eq("id", programId)
      .single();

    if (programError || !program) return null;

    const { data: allModules, error: modulesError } = await supabase
      .from("content_library")
      .select("*")
      .eq("program_id", program.slug) // Match by program slug in the view
      .order("sequence_order", { ascending: true });

    if (modulesError) throw modulesError;

    const totalModules = allModules?.length || 0;

    const { data: completions, error: completionsError } = await supabase
      .from("module_completions")
      .select("content_id")
      .eq("enrollment_id", enrollment.id);

    if (completionsError) throw completionsError;

    const completedIds = new Set(completions?.map(c => c.content_id) || []);
    const completedModulesCount = completedIds.size;
    const completionPercentage = totalModules > 0 ? (completedModulesCount / totalModules) * 100 : 0;

    const nextModule = allModules?.find(m => !completedIds.has(m.id!));
    const upcomingModules = allModules?.filter(m => !completedIds.has(m.id!)).slice(0, 5) || [];

    return {
      program,
      enrollment,
      completed_modules: completedModulesCount,
      total_modules: totalModules,
      completion_percentage: completionPercentage,
      current_week: Math.floor(completedModulesCount / 7) + 1,
      current_day: (completedModulesCount % 7) + 1,
      next_module: nextModule || undefined,
      upcoming_modules: upcomingModules,
    };
  },

  /**
   * Get all user enrollments with progress.
   */
  async getUserEnrollments(userId: string): Promise<ProgramProgress[]> {
    const { data: enrollments, error } = await supabase
      .from("program_enrollments")
      .select("program_id")
      .eq("user_id", userId)
      .eq("status", "active");

    if (error) throw error;

    const progressPromises = enrollments?.map(e => this.getProgramProgress(userId, e.program_id)) || [];
    const results = await Promise.all(progressPromises);
    return results.filter((p): p is ProgramProgress => p !== null);
  },

  /**
   * Get details for a single module by its content ID.
   */
  async getModuleDetails(contentId: string): Promise<ContentLibraryItem | null> {
    const { data, error } = await supabase
      .from("content_library")
      .select("*")
      .eq("id", contentId)
      .single();

    if (error) {
      console.error(`Error fetching module details for ${contentId}:`, error);
      return null;
    }
    return data;
  },

  /**
   * Get user's recent module completions with details.
   */
  async getRecentCompletions(userId: string, limit: number = 10): Promise<(ModuleCompletion & { content_details: ContentLibraryItem | null })[]> {
    const { data: completions, error } = await supabase
      .from("module_completions")
      .select("*")
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    const contentIds = completions.map(c => c.content_id);
    const { data: contentDetails, error: contentError } = await supabase
      .from("content_library")
      .select("*")
      .in("id", contentIds);

    if (contentError) throw contentError;
    
    const contentMap = new Map(contentDetails.map(c => [c.id, c]));

    return completions.map(c => ({
      ...c,
      content_details: contentMap.get(c.content_id) || null
    }));
  }
};
