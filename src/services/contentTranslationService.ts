import type { Database } from "@/integrations/supabase/types";

type Journey = Database["public"]["Tables"]["transformation_journeys"]["Row"];
type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

// Update types to allow null values (matching Supabase types)
type Pipeline = {
  id: string;
  name: string;
  description?: string | null;
  steps?: any;
  translations?: Record<string, any> | null;
};
type Course = {
  id: string;
  title: string;
  description?: string | null;
  translations?: Record<string, any> | null;
};
type Module = {
  id: string;
  title: string;
  description?: string | null;
  translations?: Record<string, any> | null;
};
type Lesson = {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  content?: string | null;
  journal_prompt?: string | null;
  translations?: Record<string, any> | null;
};

interface TranslatedContent {
  [key: string]: string | string[];
}

/**
 * Service for handling content translations from database
 * Supports multi-language content for journeys, pillars, pipelines, courses, and lessons
 */
export const contentTranslationService = {
  /**
   * Get translated journey content based on current language
   */
  getTranslatedJourney(journey: Journey, locale: string): Journey {
    if (!journey.translations || locale === "en") {
      return journey;
    }

    const translations = journey.translations as Record<string, TranslatedContent>;
    const localeTranslations = translations[locale];

    if (!localeTranslations) {
      return journey;
    }

    return {
      ...journey,
      title: (localeTranslations.title as string) || journey.title,
      description: (localeTranslations.description as string) || journey.description,
      recommended: (localeTranslations.recommended as string) || journey.recommended,
      solves: (localeTranslations.solves as string[]) || journey.solves,
      steps: (localeTranslations.steps as string[]) || journey.steps,
    };
  },

  /**
   * Get translated pillar content based on current language
   */
  getTranslatedPillar(pillar: Pillar, locale: string): Pillar {
    if (!pillar.translations || locale === "en") {
      return pillar;
    }

    const translations = pillar.translations as Record<string, TranslatedContent>;
    const localeTranslations = translations[locale];

    if (!localeTranslations) {
      return pillar;
    }

    return {
      ...pillar,
      name: (localeTranslations.name as string) || pillar.name,
      description: (localeTranslations.description as string) || pillar.description,
    };
  },

  /**
   * Get translated pipeline content based on current language
   */
  getTranslatedPipeline(pipeline: Pipeline, locale: string): Pipeline {
    if (!pipeline.translations || locale === "en") {
      return pipeline;
    }

    const translations = pipeline.translations as Record<string, TranslatedContent>;
    const localeTranslations = translations[locale];

    if (!localeTranslations) {
      return pipeline;
    }

    // CRITICAL: Don't replace steps structure - only translate text fields
    // Steps contain IDs and other metadata that must be preserved
    const translatedSteps = pipeline.steps;
    
    // If steps exist and we have step translations, apply them carefully
    if (Array.isArray(translatedSteps) && localeTranslations.steps) {
      const stepTranslations = localeTranslations.steps as any;
      
      // Only translate the name, instructions, and ai_prompt fields
      // Preserve all other fields (id, type, order, etc.)
      translatedSteps.forEach((step: any, index: number) => {
        if (stepTranslations[index]) {
          step.name = stepTranslations[index].name || step.name;
          step.instructions = stepTranslations[index].instructions || step.instructions;
          if (step.ai_prompt && stepTranslations[index].ai_prompt) {
            step.ai_prompt = stepTranslations[index].ai_prompt;
          }
        }
      });
    }

    return {
      ...pipeline,
      name: (localeTranslations.name as string) || pipeline.name,
      description: (localeTranslations.description as string) || pipeline.description,
      steps: translatedSteps,
    };
  },

  /**
   * Get translated course content based on current language
   */
  getTranslatedCourse(course: Course, locale: string): Course {
    if (!course.translations || locale === "en") {
      return course;
    }

    const translations = course.translations as Record<string, TranslatedContent>;
    const localeTranslations = translations[locale];

    if (!localeTranslations) {
      return course;
    }

    return {
      ...course,
      title: (localeTranslations.title as string) || course.title,
      description: (localeTranslations.description as string) || course.description,
    };
  },

  /**
   * Get translated module content based on current language
   */
  getTranslatedModule(module: Module, locale: string): Module {
    if (!module.translations || locale === "en") {
      return module;
    }

    const translations = module.translations as Record<string, TranslatedContent>;
    const localeTranslations = translations[locale];

    if (!localeTranslations) {
      return module;
    }

    return {
      ...module,
      title: (localeTranslations.title as string) || module.title,
      description: (localeTranslations.description as string) || module.description,
    };
  },

  /**
   * Get translated lesson content based on current language
   */
  getTranslatedLesson(lesson: Lesson, locale: string): Lesson {
    if (!lesson.translations || locale === "en") {
      return lesson;
    }

    const translations = lesson.translations as Record<string, TranslatedContent>;
    const localeTranslations = translations[locale];

    if (!localeTranslations) {
      return lesson;
    }

    return {
      ...lesson,
      title: (localeTranslations.title as string) || lesson.title,
      subtitle: (localeTranslations.subtitle as string) || lesson.subtitle,
      description: (localeTranslations.description as string) || lesson.description,
      content: (localeTranslations.content as string) || lesson.content,
      journal_prompt: (localeTranslations.journal_prompt as string) || lesson.journal_prompt,
    };
  },

  /**
   * Translate array of journeys
   */
  translateJourneys(journeys: Journey[], locale: string): Journey[] {
    return journeys.map(journey => this.getTranslatedJourney(journey, locale));
  },

  /**
   * Translate array of pillars
   */
  translatePillars(pillars: Pillar[], locale: string): Pillar[] {
    return pillars.map(pillar => this.getTranslatedPillar(pillar, locale));
  },

  /**
   * Translate array of courses
   */
  translateCourses(courses: Course[], locale: string): Course[] {
    return courses.map(course => this.getTranslatedCourse(course, locale));
  },

  /**
   * Translate array of modules
   */
  translateModules(modules: Module[], locale: string): Module[] {
    return modules.map(module => this.getTranslatedModule(module, locale));
  },

  /**
   * Translate array of lessons
   */
  translateLessons(lessons: Lesson[], locale: string): Lesson[] {
    return lessons.map(lesson => this.getTranslatedLesson(lesson, locale));
  },
};