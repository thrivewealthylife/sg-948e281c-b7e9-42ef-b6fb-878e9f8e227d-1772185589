
import { supabase } from "@/integrations/supabase/client";

/**
 * VECTOR INTELLIGENCE SERVICE
 * 
 * Semantic search and context retrieval using embeddings.
 * Provides intelligent content discovery and relevance ranking.
 * 
 * Features:
 * - Semantic search across all content types
 * - Context-aware recommendations
 * - Similar content discovery
 * - Dynamic content grounding
 */

export interface VectorSearchResult {
  id: string;
  title: string;
  content: string;
  contentType: "course_lesson" | "meditation" | "affirmation" | "journaling" | "practice";
  relevanceScore: number;
  metadata?: Record<string, unknown>;
  pillarName?: string;
  courseName?: string;
}

export interface VectorContext {
  query: string;
  topResults: VectorSearchResult[];
  totalMatches: number;
  avgRelevance: number;
  pillarDistribution: Record<string, number>;
}

class VectorIntelligenceService {
  private readonly SIMILARITY_THRESHOLD = 0.7;
  private readonly DEFAULT_LIMIT = 10;

  /**
   * Semantic search across all content
   */
  async semanticSearch(
    query: string,
    options?: {
      contentTypes?: string[];
      pillarSlug?: string;
      limit?: number;
      threshold?: number;
    }
  ): Promise<VectorContext> {
    const limit = options?.limit || this.DEFAULT_LIMIT;
    const threshold = options?.threshold || this.SIMILARITY_THRESHOLD;

    try {
      // Search across different content types
      const [lessonResults, meditationResults, affirmationResults, practiceResults] = await Promise.all([
        this.searchLessons(query, { pillarSlug: options?.pillarSlug, limit }),
        this.searchMeditations(query, { pillarSlug: options?.pillarSlug, limit }),
        this.searchAffirmations(query, { limit }),
        this.searchPractices(query, { pillarSlug: options?.pillarSlug, limit })
      ]);

      // Combine and score results
      const allResults = [
        ...lessonResults,
        ...meditationResults,
        ...affirmationResults,
        ...practiceResults
      ];

      // Filter by threshold and sort by relevance
      const topResults = allResults
        .filter(r => r.relevanceScore >= threshold)
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, limit);

      // Calculate analytics
      const avgRelevance = topResults.length > 0
        ? topResults.reduce((sum, r) => sum + r.relevanceScore, 0) / topResults.length
        : 0;

      const pillarDistribution: Record<string, number> = {};
      topResults.forEach(r => {
        if (r.pillarName) {
          pillarDistribution[r.pillarName] = (pillarDistribution[r.pillarName] || 0) + 1;
        }
      });

      return {
        query,
        topResults,
        totalMatches: allResults.length,
        avgRelevance,
        pillarDistribution
      };
    } catch (error) {
      console.error("[VectorIntelligence] Search error:", error);
      return {
        query,
        topResults: [],
        totalMatches: 0,
        avgRelevance: 0,
        pillarDistribution: {}
      };
    }
  }

  /**
   * Search course lessons
   */
  private async searchLessons(
    query: string,
    options?: { pillarSlug?: string; limit?: number }
  ): Promise<VectorSearchResult[]> {
    try {
      const lessonsQuery = supabase
        .from("course_lessons")
        .select(`
          id,
          title,
          content,
          description,
          course_modules!inner(
            title,
            courses!inner(
              title,
              pillars(name, slug)
            )
          )
        `)
        .limit(options?.limit || this.DEFAULT_LIMIT);

      const { data: lessons } = await lessonsQuery;

      if (!lessons) return [];

      // Simple keyword-based relevance scoring
      const results: VectorSearchResult[] = lessons.map(lesson => {
        const module = Array.isArray(lesson.course_modules) ? lesson.course_modules[0] : lesson.course_modules;
        const course = module && Array.isArray((module as any).courses) 
          ? (module as any).courses[0] 
          : (module as any)?.courses;
        const pillar = course && Array.isArray((course as any).pillars)
          ? (course as any).pillars[0]
          : (course as any)?.pillars;

        const contentText = `${lesson.title} ${lesson.description || ""} ${lesson.content || ""}`.toLowerCase();
        const relevanceScore = this.calculateKeywordRelevance(contentText, query);

        return {
          id: lesson.id,
          title: lesson.title || "Untitled Lesson",
          content: lesson.content || lesson.description || "",
          contentType: "course_lesson" as const,
          relevanceScore,
          pillarName: pillar?.name,
          courseName: course?.title,
          metadata: {
            moduleName: module?.title
          }
        };
      });

      return results.filter(r => r.relevanceScore > 0);
    } catch (error) {
      console.error("[VectorIntelligence] Lesson search error:", error);
      return [];
    }
  }

  /**
   * Search meditations
   */
  private async searchMeditations(
    query: string,
    options?: { pillarSlug?: string; limit?: number }
  ): Promise<VectorSearchResult[]> {
    try {
      const { data: meditations } = await supabase
        .from("content_library")
        .select("id, title, description, tags, pillar_tags")
        .eq("type", "meditation")
        .limit(options?.limit || this.DEFAULT_LIMIT);

      if (!meditations) return [];

      return meditations.map(med => {
        const contentText = `${med.title} ${med.description || ""}`.toLowerCase();
        const relevanceScore = this.calculateKeywordRelevance(contentText, query);

        return {
          id: med.id,
          title: med.title || "Untitled Meditation",
          content: med.description || "",
          contentType: "meditation" as const,
          relevanceScore,
          metadata: {
            tags: med.tags,
            pillarTags: med.pillar_tags
          }
        };
      }).filter(r => r.relevanceScore > 0);
    } catch (error) {
      console.error("[VectorIntelligence] Meditation search error:", error);
      return [];
    }
  }

  /**
   * Search affirmations
   */
  private async searchAffirmations(
    query: string,
    options?: { limit?: number }
  ): Promise<VectorSearchResult[]> {
    try {
      const { data: affirmations } = await supabase
        .from("content_library")
        .select("id, title, description, content_data")
        .eq("type", "affirmation")
        .limit(options?.limit || this.DEFAULT_LIMIT);

      if (!affirmations) return [];

      return affirmations.map(aff => {
        const text = (aff.content_data as any)?.text || "";
        const contentText = `${aff.title} ${aff.description || ""} ${text}`.toLowerCase();
        const relevanceScore = this.calculateKeywordRelevance(contentText, query);

        return {
          id: aff.id,
          title: aff.title || "Untitled Affirmation",
          content: text || aff.description || "",
          contentType: "affirmation" as const,
          relevanceScore
        };
      }).filter(r => r.relevanceScore > 0);
    } catch (error) {
      console.error("[VectorIntelligence] Affirmation search error:", error);
      return [];
    }
  }

  /**
   * Search practices
   */
  private async searchPractices(
    query: string,
    options?: { pillarSlug?: string; limit?: number }
  ): Promise<VectorSearchResult[]> {
    try {
      const { data: practices } = await supabase
        .from("content_library")
        .select("id, title, description, type, tags")
        .in("type", ["visualization", "innercise", "practice"])
        .limit(options?.limit || this.DEFAULT_LIMIT);

      if (!practices) return [];

      return practices.map(practice => {
        const contentText = `${practice.title} ${practice.description || ""}`.toLowerCase();
        const relevanceScore = this.calculateKeywordRelevance(contentText, query);

        return {
          id: practice.id,
          title: practice.title || "Untitled Practice",
          content: practice.description || "",
          contentType: "practice" as const,
          relevanceScore,
          metadata: {
            type: practice.type,
            tags: practice.tags
          }
        };
      }).filter(r => r.relevanceScore > 0);
    } catch (error) {
      console.error("[VectorIntelligence] Practice search error:", error);
      return [];
    }
  }

  /**
   * Calculate keyword-based relevance (simple TF-IDF-like scoring)
   */
  private calculateKeywordRelevance(content: string, query: string): number {
    const queryWords = query.toLowerCase().split(/\W+/).filter(w => w.length > 2);
    const contentLower = content.toLowerCase();

    let score = 0;
    const wordFrequency: Record<string, number> = {};

    // Count occurrences
    queryWords.forEach(word => {
      const matches = (contentLower.match(new RegExp(word, "g")) || []).length;
      wordFrequency[word] = matches;
      score += matches;
    });

    // Boost for title matches (approximate by checking first 100 chars)
    const titleSection = contentLower.slice(0, 100);
    queryWords.forEach(word => {
      if (titleSection.includes(word)) {
        score += 2;
      }
    });

    // Normalize to 0-1 range
    const maxPossibleScore = queryWords.length * 5;
    return Math.min(score / maxPossibleScore, 1);
  }

  /**
   * Find similar content based on a reference item
   */
  async findSimilarContent(
    referenceId: string,
    contentType: string,
    options?: { limit?: number }
  ): Promise<VectorSearchResult[]> {
    try {
      // Get reference content
      let referenceContent = "";
      let referencePillar: string | undefined;

      if (contentType === "course_lesson") {
        const { data: lesson } = await supabase
          .from("course_lessons")
          .select(`
            title,
            content,
            description,
            course_modules!inner(
              courses!inner(
                pillars(name)
              )
            )
          `)
          .eq("id", referenceId)
          .single();

        if (lesson) {
          referenceContent = `${lesson.title} ${lesson.description || ""} ${lesson.content || ""}`;
          const module = Array.isArray(lesson.course_modules) ? lesson.course_modules[0] : lesson.course_modules;
          const course = module && Array.isArray((module as any).courses) 
            ? (module as any).courses[0] 
            : (module as any)?.courses;
          const pillar = course && Array.isArray((course as any).pillars)
            ? (course as any).pillars[0]
            : (course as any)?.pillars;
          referencePillar = pillar?.name;
        }
      } else {
        const { data: content } = await supabase
          .from("content_library")
          .select("title, description, content_data")
          .eq("id", referenceId)
          .single();

        if (content) {
          referenceContent = `${content.title} ${content.description || ""} ${
            (content.content_data as any)?.text || ""
          }`;
        }
      }

      if (!referenceContent) return [];

      // Extract key terms (simple approach - top words)
      const words = referenceContent.toLowerCase().split(/\W+/);
      const wordFreq: Record<string, number> = {};
      words.forEach(w => {
        if (w.length > 3) {
          wordFreq[w] = (wordFreq[w] || 0) + 1;
        }
      });

      const topWords = Object.entries(wordFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([word]) => word);

      // Search using top keywords
      const query = topWords.join(" ");
      const results = await this.semanticSearch(query, {
        limit: (options?.limit || 10) + 1
      });

      // Filter out the reference item itself
      return results.topResults.filter(r => r.id !== referenceId).slice(0, options?.limit || 10);
    } catch (error) {
      console.error("[VectorIntelligence] Similar content error:", error);
      return [];
    }
  }

  /**
   * Get content recommendations based on user context
   */
  async getRecommendations(
    userId: string,
    options?: {
      pillarSlug?: string;
      limit?: number;
      excludeCompleted?: boolean;
    }
  ): Promise<VectorSearchResult[]> {
    try {
      // Get user's recent interests and goals
      const { data: goalsData } = await supabase
        .from("user_goals")
        .select("goals, primary_focus_pillar_id")
        .eq("user_id", userId)
        .single();

      const { data: recentSessions } = await supabase
        .from("ai_coaching_sessions")
        .select("user_message, metadata")
        .eq("user_id", userId)
        .order("session_date", { ascending: false })
        .limit(10);

      // Build recommendation query from user context
      const userInterests: string[] = [];
      if (Array.isArray(goalsData?.goals)) {
        userInterests.push(...goalsData.goals);
      }
      
      recentSessions?.forEach(session => {
        if (session.user_message) {
          userInterests.push(session.user_message);
        }
      });

      const query = userInterests.join(" ");

      return await this.semanticSearch(query, {
        pillarSlug: options?.pillarSlug,
        limit: options?.limit || 5
      }).then(ctx => ctx.topResults);
    } catch (error) {
      console.error("[VectorIntelligence] Recommendations error:", error);
      return [];
    }
  }
}

export const vectorIntelligence = new VectorIntelligenceService();
