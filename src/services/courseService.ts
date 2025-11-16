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
export type QuizInsert = Database["public"]["Tables"]["lesson_quizzes"]["Insert"];
export type QuizUpdate = Database["public"]["Tables"]["lesson_quizzes"]["Update"];
export type QuestionInsert = Database["public"]["Tables"]["quiz_questions"]["Insert"];
export type AttemptInsert = Database["public"]["Tables"]["quiz_attempts"]["Insert"];


// Interfaces for nested data structures
export interface CourseLessonWithProgress extends CourseLesson {
  progress?: UserLessonProgress;
  tasks?: LessonTask[];
  quiz?: LessonQuiz;
}

export interface ModuleWithLessons extends CourseModule {
  lessons: CourseLessonWithProgress[];
}

export interface CourseWithModules extends Course {
  modules: ModuleWithLessons[];
}

export interface QuizWithQuestions extends LessonQuiz {
  questions: QuizQuestion[];
}

export interface QuizResult {
  score: number;
  totalPoints: number;
  passed: boolean;
  answers: Record<string, string>;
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

  async getModuleById(moduleId: string): Promise<CourseModule | null> {
    const { data, error } = await supabase
      .from("course_modules")
      .select("*")
      .eq("id", moduleId)
      .single();
    if (error) {
        console.error(`Error fetching module ${moduleId}:`, error);
        return null;
    }
    return data;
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
  },

  // --- QUIZ METHODS ---
  async getQuizByLessonId(lessonId: string): Promise<QuizWithQuestions | null> {
    const { data: quiz, error: quizError } = await supabase
      .from("lesson_quizzes")
      .select("*")
      .eq("lesson_id", lessonId)
      .maybeSingle();

    if (quizError || !quiz) return null;

    const { data: questions, error: questionsError } = await supabase
      .from("quiz_questions")
      .select("*")
      .eq("quiz_id", quiz.id)
      .order("order_index", { ascending: true });

    if (questionsError) return null;

    return { ...quiz, questions: questions || [] };
  },

  async createQuiz(quizData: Partial<QuizInsert>): Promise<LessonQuiz> {
    const { data, error } = await supabase
      .from("lesson_quizzes")
      .insert([quizData as unknown as QuizInsert])
      .select()
      .single();
    if (error) throw error;
    return data as LessonQuiz;
  },

  async updateQuiz(quizId: string, updates: Partial<QuizUpdate>): Promise<LessonQuiz> {
    const { data, error } = await supabase
      .from("lesson_quizzes")
      .update(updates)
      .eq("id", quizId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteQuiz(quizId: string): Promise<void> {
    const { error } = await supabase.from("lesson_quizzes").delete().eq("id", quizId);
    if (error) throw error;
  },

  async createQuestion(questionData: Partial<QuestionInsert>): Promise<QuizQuestion> {
    const { data, error } = await supabase
      .from("quiz_questions")
      .insert([questionData as unknown as QuestionInsert])
      .select()
      .single();
    if (error) throw error;
    return data as QuizQuestion;
  },

  async updateQuestion(questionId: string, updates: Partial<QuestionInsert>): Promise<QuizQuestion> {
    const { data, error } = await supabase
      .from("quiz_questions")
      .update(updates)
      .eq("id", questionId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteQuestion(questionId: string): Promise<void> {
    const { error } = await supabase.from("quiz_questions").delete().eq("id", questionId);
    if (error) throw error;
  },

  async submitQuizAttempt(
    quizId: string,
    answers: Record<string, string>,
    timeTakenSeconds: number
  ): Promise<QuizResult> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const quiz = await this.getQuizByLessonId(quizId);
    if (!quiz) throw new Error("Quiz not found");

    let score = 0;
    const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points || 1), 0);

    quiz.questions.forEach(q => {
      const userAnswer = answers[q.id];
      if (userAnswer && userAnswer.toLowerCase().trim() === q.correct_answer.toLowerCase().trim()) {
        score += q.points || 1;
      }
    });

    const passed = (score / totalPoints) * 100 >= (quiz.passing_score || 70);

    const { error } = await supabase
      .from("quiz_attempts")
      .insert([{
        user_id: user.id,
        quiz_id: quizId,
        score,
        total_points: totalPoints,
        passed,
        answers,
        completed_at: new Date().toISOString(),
        time_taken_seconds: timeTakenSeconds
      } as unknown as AttemptInsert]);

    if (error) throw error;

    return { score, totalPoints, passed, answers };
  },

  async getQuizAttempts(quizId: string): Promise<QuizAttempt[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", user.id)
      .eq("quiz_id", quizId)
      .order("started_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // --- CERTIFICATE METHODS ---
  async issueCertificate(courseId: string): Promise<Certificate> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const progress = await this.getCourseProgress(courseId);
    
    // Generate a unique certificate number
    const certificate_number = `TWL-${courseId.substring(0, 4)}-${user.id.substring(0, 4)}-${new Date().getFullYear()}`;

    const { data, error } = await supabase
      .from("course_certificates")
      .upsert({
        user_id: user.id,
        course_id: courseId,
        completion_percentage: progress.percentage,
        issued_at: new Date().toISOString(),
        total_lessons: progress.totalLessons, // Add total_lessons
        certificate_number: certificate_number, // Add certificate_number
      }, { onConflict: "user_id,course_id" })
      .select()
      .single();

    if (error) throw error;
    return data as Certificate;
  },

  async getCertificate(courseId: string): Promise<Certificate | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from("course_certificates")
      .select("*")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    if (error) return null;
    return data;
  },

  async getUserCertificates(): Promise<Certificate[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("course_certificates")
      .select("*")
      .eq("user_id", user.id)
      .order("issued_at", { ascending: false });

    if (error) return [];
    return data || [];
  }
};