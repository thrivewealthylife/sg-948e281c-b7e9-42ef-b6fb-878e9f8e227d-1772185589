import type { Database } from "@/integrations/supabase/types";

type Journey = Database["public"]["Tables"]["transformation_journeys"]["Row"];
type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

interface TranslatedContent {
  [key: string]: string | string[];
}

/**
 * Service for handling content translations from database
 * Supports multi-language content for journeys, pillars, and other dynamic content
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
};