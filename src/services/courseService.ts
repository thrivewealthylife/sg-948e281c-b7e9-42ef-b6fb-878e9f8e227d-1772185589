import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Base types from Supabase
export type Course = Database["public"]["Tables"]["courses"]["Row"];
export type CourseModule = Database["public"]["Tables"]["course_modules"]["Row"];
export type CourseLesson = Database["public"]["Tables"]["course_lessons"]["Row"];
export type LessonTask = Database["public"]["Tables"]["lesson_tasks"]["Row"];
export type UserLessonProgress = Database["public"]["Tables"]["user_lesson_progress"]["Row"];
export type LessonQuiz = Database["public"]["Tables"]["lesson_quizzes"]["Row"];
export type QuizQuestion = Database["public"]["Tables"]["quiz_questions"]["Row"];
export type QuizAttempt = Database["public"]["Tables"]["quiz_attempts"]["Row"];
export type Certificate = Database["public"]["Tables"]["course_certificates"]["Row"];

// Insert/Update types
export type CourseInsert = Database["public"]["Tables"]["courses"]["Insert"];
export type CourseUpdate = Database["public"]["Tables"]["courses"]["Update"];
export type ModuleInsert = Database["public"]["Tables"]["course_modules"]["Insert"];
export type ModuleUpdate = Database["public"]["Tables"]["course_modules"]["Update"];
export type LessonInsert = Database["public"]["Tables"]["course_lessons"]["Insert"];
export type LessonUpdate = Database["public"]["Tables"]["course_lessons"]["Update"];


// Interfaces for nested data structures
export interface CourseLessonWithProgress extends CourseLesson {
  progress?: UserLessonProgress;
  tasks?: LessonTask[];
}

export interface ModuleWithLessons extends CourseModule {
  lessons: CourseLessonWithProgress[];
}

export interface CourseWithModules extends Course {
  modules: ModuleWithLessons[];
}


export const courseService = {
  // --- ADMIN/BUILDER METHODS ---
  async getAllCourses(): Promise<Course[]> {
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async createCourse(courseData: Partial<CourseInsert>): Promise<Course> {
    const { data, error } = await supabase
      .from("courses")
      .insert([courseData as unknown as CourseInsert])
      .select()
      .single();
    if (error) throw error;
    return data as Course;
  },

  async updateCourse(courseId: string, updates: Partial<CourseUpdate>): Promise<Course> {
    const { data, error } = await supabase
      .from("courses")
      .update(updates)
      .eq("id", courseId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteCourse(courseId: string): Promise<void> {
    const { error } = await supabase.from("courses").delete().eq("id", courseId);
    if (error) throw error;
  },

  async getCourseModules(courseId: string): Promise<ModuleWithLessons[]> {
    const { data: modules, error } = await supabase
      .from("course_modules")
      .select(`
        *,
        lessons:course_lessons(*)
      `)
      .eq("course_id", courseId)
      .order("order_index", { ascending: true });
    
    if (error) throw error;

    const sortedModules = (modules || []).map((module: any) => ({
        ...module,
        lessons: (module.lessons || []).sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
    }));

    return sortedModules as ModuleWithLessons[];
  },

  async createModule(moduleData: Partial<ModuleInsert>): Promise<CourseModule> {
    const { data, error } = await supabase
      .from("course_modules")
      .insert([moduleData as unknown as ModuleInsert])
      .select()
      .single();
    if (error) throw error;
    return data as CourseModule;
  },

  async updateModule(moduleId: string, updates: Partial<ModuleUpdate>): Promise<CourseModule> {
    const { data, error } = await supabase
      .from("course_modules")
      .update(updates)
      .eq("id", moduleId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteModule(moduleId: string): Promise<void> {
    const { error } = await supabase.from("course_modules").delete().eq("id", moduleId);
    if (error) throw error;
  },

  async createLesson(lessonData: Partial<LessonInsert>): Promise<CourseLesson> {
    const { data, error } = await supabase
      .from("course_lessons")
      .insert([lessonData as unknown as LessonInsert])
      .select()
      .single();
    if (error) throw error;
    return data as CourseLesson;
  },

  async updateLesson(lessonId: string, updates: Partial<LessonUpdate>): Promise<CourseLesson> {
    const { data, error } = await supabase
      .from("course_lessons")
      .update(updates)
      .eq("id", lessonId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteLesson(lessonId: string): Promise<void> {
    const { error } = await supabase.from("course_lessons").delete().eq("id", lessonId);
    if (error) throw error;
  },

  // --- USER-FACING METHODS ---

  async getCourseByPillarId(pillarId: string): Promise<CourseWithModules | null> {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("*")
      .eq("pillar_id", pillarId)
      .eq("is_published", true)
      .maybeSingle();

    if (courseError) {
      console.error("[courseService] Error fetching course:", courseError);
      throw courseError;
    }
    
    if (!course) return null;

    const modulesData = await this.getCourseModules(course.id);
    
    let progressMap: Record<string, UserLessonProgress> = {};
    if (user) {
      const lessonIds = modulesData.flatMap(m => m.lessons.map(l => l.id));
      if (lessonIds.length > 0) {
        const { data: progress } = await supabase
          .from("user_lesson_progress")
          .select("*")
          .eq("user_id", user.id)
          .in("lesson_id", lessonIds);

        progressMap = (progress || []).reduce((acc, p) => {
          acc[p.lesson_id] = p;
          return acc;
        }, {} as Record<string, UserLessonProgress>);
      }
    }

    const modulesWithProgress: ModuleWithLessons[] = modulesData.map(m => ({
      ...m,
      lessons: m.lessons.map(l => ({ ...l, progress: progressMap[l.id] }))
    }));

    return { ...course, modules: modulesWithProgress };
  },

  async getLessonById(lessonId: string): Promise<CourseLessonWithProgress | null> {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: lesson, error: lessonError } = await supabase
      .from("course_lessons")
      .select("*")
      .eq("id", lessonId)
      .single();

    if (lessonError || !lesson) return null;

    const { data: tasks } = await supabase
      .from("lesson_tasks")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("order_index", { ascending: true });

    let progress: UserLessonProgress | undefined;
    if (user) {
      const { data: progressData } = await supabase
        .from("user_lesson_progress")
        .select("*")
        .eq("user_id", user.id)
        .eq("lesson_id", lessonId)
        .single();
      progress = progressData || undefined;
    }

    return { ...lesson, tasks: tasks || [], progress };
  },

  async updateLessonProgress(
    lessonId: string,
    updates: {
      completed?: boolean;
      completedTasks?: number;
      totalTasks?: number;
      lastWatchedPosition?: number;
    }
  ): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { error } = await supabase
      .from("user_lesson_progress")
      .upsert({
        user_id: user.id,
        lesson_id: lessonId,
        completed: updates.completed,
        completed_tasks: updates.completedTasks,
        total_tasks: updates.totalTasks,
        last_watched_position: updates.lastWatchedPosition,
        completed_at: updates.completed ? new Date().toISOString() : undefined,
      }, { onConflict: "user_id,lesson_id" });

    if (error) throw error;
  },

  async getCourseProgress(courseId: string): Promise<{
    completedLessons: number;
    totalLessons: number;
    percentage: number;
  }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { completedLessons: 0, totalLessons: 0, percentage: 0 };

    const { data: modules } = await supabase
      .from("course_modules")
      .select("id")
      .eq("course_id", courseId);

    if (!modules || modules.length === 0) {
      return { completedLessons: 0, totalLessons: 0, percentage: 0 };
    }
    const moduleIds = modules.map(m => m.id);

    const { data: lessons } = await supabase
      .from("course_lessons")
      .select("id")
      .in("module_id", moduleIds);

    const totalLessons = lessons?.length || 0;
    if (totalLessons === 0) return { completedLessons: 0, totalLessons: 0, percentage: 0 };

    const lessonIds = lessons.map(l => l.id);

    const { data: progress } = await supabase
      .from("user_lesson_progress")
      .select("lesson_id")
      .eq("user_id", user.id)
      .in("lesson_id", lessonIds)
      .eq("completed", true);

    const completedLessons = progress?.length || 0;
    const percentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    return { completedLessons, totalLessons, percentage };
  }
};