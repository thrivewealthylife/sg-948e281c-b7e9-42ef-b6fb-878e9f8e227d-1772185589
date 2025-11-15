
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Course = Database["public"]["Tables"]["courses"]["Row"];
export type CourseModule = Database["public"]["Tables"]["course_modules"]["Row"];
export type CourseLesson = Database["public"]["Tables"]["course_lessons"]["Row"];
export type LessonTask = Database["public"]["Tables"]["lesson_tasks"]["Row"];
export type UserLessonProgress = Database["public"]["Tables"]["user_lesson_progress"]["Row"];

export interface ModuleWithLessons extends CourseModule {
  lessons: CourseLessonWithProgress[];
}

export interface CourseLessonWithProgress extends CourseLesson {
  progress?: UserLessonProgress;
  tasks?: LessonTask[];
}

export interface CourseWithModules extends Course {
  modules: ModuleWithLessons[];
}

export const courseService = {
  /**
   * Get course by pillar ID with all modules and lessons
   */
  async getCourseByPillarId(pillarId: string): Promise<CourseWithModules | null> {
    const { data: { user } } = await supabase.auth.getUser();

    // Get course
    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("*")
      .eq("pillar_id", pillarId)
      .single();

    if (courseError || !course) return null;

    // Get modules with lessons
    const { data: modules, error: modulesError } = await supabase
      .from("course_modules")
      .select(`
        *,
        lessons:course_lessons(*)
      `)
      .eq("course_id", course.id)
      .order("order_index", { ascending: true });

    if (modulesError) throw modulesError;

    // Get user progress if logged in
    let progressMap: Record<string, UserLessonProgress> = {};
    if (user) {
      const lessonIds = (modules || []).flatMap(m => 
        (m.lessons as CourseLesson[] || []).map(l => l.id)
      );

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

    // Attach progress to lessons
    const modulesWithProgress: ModuleWithLessons[] = (modules || []).map(m => ({
      ...m,
      lessons: ((m.lessons as CourseLesson[]) || [])
        .sort((a, b) => a.order_index - b.order_index)
        .map(l => ({
          ...l,
          progress: progressMap[l.id]
        }))
    }));

    return {
      ...course,
      modules: modulesWithProgress
    };
  },

  /**
   * Get single lesson with tasks and progress
   */
  async getLessonById(lessonId: string): Promise<CourseLessonWithProgress | null> {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: lesson, error: lessonError } = await supabase
      .from("course_lessons")
      .select("*")
      .eq("id", lessonId)
      .single();

    if (lessonError || !lesson) return null;

    // Get tasks
    const { data: tasks } = await supabase
      .from("lesson_tasks")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("order_index", { ascending: true });

    // Get progress if logged in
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

    return {
      ...lesson,
      tasks: tasks || [],
      progress
    };
  },

  /**
   * Update lesson progress (video position, completion, tasks)
   */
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
        completed: updates.completed ?? false,
        completed_tasks: updates.completedTasks ?? 0,
        total_tasks: updates.totalTasks ?? 0,
        last_watched_position: updates.lastWatchedPosition ?? 0,
        completed_at: updates.completed ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
      });

    if (error) throw error;
  },

  /**
   * Get overall course progress for a user
   */
  async getCourseProgress(courseId: string): Promise<{
    completedLessons: number;
    totalLessons: number;
    percentage: number;
  }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { completedLessons: 0, totalLessons: 0, percentage: 0 };

    // Get all lessons for course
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
    if (totalLessons === 0) {
      return { completedLessons: 0, totalLessons: 0, percentage: 0 };
    }

    const lessonIds = lessons.map(l => l.id);

    const { data: progress } = await supabase
      .from("user_lesson_progress")
      .select("*")
      .eq("user_id", user.id)
      .in("lesson_id", lessonIds)
      .eq("completed", true);

    const completedLessons = progress?.length || 0;
    const percentage = Math.round((completedLessons / totalLessons) * 100);

    return { completedLessons, totalLessons, percentage };
  }
};
