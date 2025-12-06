import { supabase } from "@/integrations/supabase/client";
import OpenAI from "openai";

/**
 * SMART CONTENT RECOMMENDATIONS SERVICE
 * 
 * AI-powered content intelligence and recommendations
 */

export type ContentType = 'meditation' | 'affirmation' | 'gratitude' | 'visualization';
export type RecommendationType = 'auto_tag' | 'category' | 'related_content' | 'translation_priority' | 'quality_improvement';

export interface ContentRecommendation {
  id: string;
  content_id: string;
  content_type: ContentType;
  recommendation_type: RecommendationType;
  recommendation_data: any;
  confidence_score: number;
  status: 'pending' | 'accepted' | 'rejected' | 'applied';
  created_at: string;
}

export interface RelatedContent {
  content_id: string;
  content_type: ContentType;
  title: string;
  similarity_score: number;
  relationship_type: string;
}

export interface ContentTag {
  tag: string;
  confidence: number;
  source: 'ai' | 'manual';
}

const openai = new OpenAI({
  apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY!,
  dangerouslyAllowBrowser: true // Only for admin operations
});

export const contentRecommendationsService = {
  /**
   * Generate AI recommendations for content
   */
  async generateRecommendations(
    contentId: string,
    contentType: ContentType,
    content: {
      title: string;
      description: string;
      transcript?: string;
      category?: string;
    }
  ): Promise<void> {
    try {
      // Generate auto-tags
      const tags = await this.generateTags(content.title, content.description, content.transcript);
      
      if (tags.length > 0) {
        await this.saveRecommendation(contentId, contentType, 'auto_tag', {
          tags: tags
        }, 0.85);
      }

      // Suggest category if missing
      if (!content.category) {
        const suggestedCategory = await this.suggestCategory(content.title, content.description);
        
        if (suggestedCategory) {
          await this.saveRecommendation(contentId, contentType, 'category', {
            suggested_category: suggestedCategory
          }, 0.8);
        }
      }

      // Check translation completeness
      const translationPriority = await this.assessTranslationPriority(contentId, contentType);
      
      if (translationPriority.priority > 0) {
        await this.saveRecommendation(contentId, contentType, 'translation_priority', translationPriority, 0.9);
      }

    } catch (error) {
      console.error('[Recommendations] Error generating recommendations:', error);
    }
  },

  /**
   * Generate tags using AI
   */
  async generateTags(title: string, description: string, transcript?: string): Promise<ContentTag[]> {
    try {
      const content = `Title: ${title}\nDescription: ${description}${transcript ? `\nContent: ${transcript.slice(0, 500)}` : ''}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a content tagging expert. Generate relevant tags for wellness and meditation content. Return only a JSON array of tags."
          },
          {
            role: "user",
            content: `Generate 5-10 relevant tags for this content:\n\n${content}\n\nReturn format: ["tag1", "tag2", ...]`
          }
        ],
        temperature: 0.3,
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(completion.choices[0]?.message?.content || '{"tags":[]}');
      const tags = Array.isArray(result.tags) ? result.tags : [];

      return tags.map((tag: string) => ({
        tag: tag.toLowerCase(),
        confidence: 0.85,
        source: 'ai' as const
      }));
    } catch (error) {
      console.error('[Recommendations] Error generating tags:', error);
      return [];
    }
  },

  /**
   * Suggest category using AI
   */
  async suggestCategory(title: string, description: string): Promise<string | null> {
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a wellness content categorization expert. Suggest the most appropriate category from: Stress Relief, Sleep, Focus, Confidence, Gratitude, Abundance, Health, Relationships, Success, Mindfulness, Breathing, Relaxation."
          },
          {
            role: "user",
            content: `Categorize this content:\n\nTitle: ${title}\nDescription: ${description}\n\nReturn only the category name.`
          }
        ],
        temperature: 0.2,
        max_tokens: 20
      });

      return completion.choices[0]?.message?.content?.trim() || null;
    } catch (error) {
      console.error('[Recommendations] Error suggesting category:', error);
      return null;
    }
  },

  /**
   * Assess translation priority
   */
  async assessTranslationPriority(contentId: string, contentType: ContentType): Promise<{
    priority: number;
    missing_languages: string[];
    reason: string;
  }> {
    try {
      // This would check which languages are missing and how popular the content is
      // For now, return a simple check
      return {
        priority: 0,
        missing_languages: [],
        reason: ''
      };
    } catch (error) {
      console.error('[Recommendations] Error assessing translation priority:', error);
      return {
        priority: 0,
        missing_languages: [],
        reason: ''
      };
    }
  },

  /**
   * Save recommendation to database
   */
  async saveRecommendation(
    contentId: string,
    contentType: ContentType,
    recommendationType: RecommendationType,
    data: any,
    confidence: number
  ): Promise<void> {
    try {
      await supabase
        .from('content_recommendations')
        .insert([{
          content_id: contentId,
          content_type: contentType,
          recommendation_type: recommendationType,
          recommendation_data: data,
          confidence_score: confidence,
          status: 'pending'
        }]);
    } catch (error) {
      console.error('[Recommendations] Error saving recommendation:', error);
    }
  },

  /**
   * Get pending recommendations for content
   */
  async getPendingRecommendations(contentId: string, contentType: ContentType): Promise<ContentRecommendation[]> {
    try {
      const { data, error } = await supabase
        .from('content_recommendations')
        .select('*')
        .eq('content_id', contentId)
        .eq('content_type', contentType)
        .eq('status', 'pending')
        .order('confidence_score', { ascending: false });

      if (error) throw error;

      return (data || []) as ContentRecommendation[];
    } catch (error) {
      console.error('[Recommendations] Error fetching recommendations:', error);
      return [];
    }
  },

  /**
   * Apply recommendation
   */
  async applyRecommendation(recommendationId: string): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      await supabase
        .from('content_recommendations')
        .update({
          status: 'applied',
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', recommendationId);
    } catch (error) {
      console.error('[Recommendations] Error applying recommendation:', error);
    }
  },

  /**
   * Reject recommendation
   */
  async rejectRecommendation(recommendationId: string): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      await supabase
        .from('content_recommendations')
        .update({
          status: 'rejected',
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', recommendationId);
    } catch (error) {
      console.error('[Recommendations] Error rejecting recommendation:', error);
    }
  },

  /**
   * Find related content using similarity
   */
  async findRelatedContent(
    contentId: string,
    contentType: ContentType,
    title: string,
    description: string,
    limit: number = 5
  ): Promise<RelatedContent[]> {
    try {
      // Get all content of the same type
      let query;
      
      switch (contentType) {
        case 'meditation':
          query = supabase.from('meditation_library').select('id, title, description, category');
          break;
        case 'gratitude':
          query = supabase.from('gratitude_library').select('id, prompt as title, category');
          break;
        case 'visualization':
          query = supabase.from('visualization_library').select('id, title, description, category');
          break;
        case 'affirmation':
          query = supabase.from('affirmation_library').select('id, title, content as description, category');
          break;
        default:
          return [];
      }

      const { data, error } = await query.neq('id', contentId).eq('is_active', true);

      if (error) throw error;
      if (!data || data.length === 0) return [];

      // Calculate similarity scores
      const related: RelatedContent[] = [];

      // Type assertion needed because we're querying different tables with slightly different schemas
      const items = data as any[];

      for (const item of items) {
        const itemTitle = item.title || item.prompt || '';
        const itemDescription = item.description || item.content || '';
        
        // Simple similarity based on common words
        const similarity = this.calculateTextSimilarity(
          `${title} ${description}`,
          `${itemTitle} ${itemDescription}`
        );

        if (similarity > 0.3) {
          related.push({
            content_id: item.id,
            content_type: contentType,
            title: itemTitle,
            similarity_score: similarity,
            relationship_type: 'similar'
          });
        }
      }

      return related
        .sort((a, b) => b.similarity_score - a.similarity_score)
        .slice(0, limit);
    } catch (error) {
      console.error('[Recommendations] Error finding related content:', error);
      return [];
    }
  },

  /**
   * Calculate text similarity (simple word overlap)
   */
  calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const words2 = text2.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    if (words1.length === 0 || words2.length === 0) return 0;

    const set1 = new Set(words1);
    const set2 = new Set(words2);

    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);

    return intersection.size / union.size;
  },

  /**
   * Add content tags
   */
  async addTags(contentId: string, contentType: ContentType, tags: string[], tagType: 'manual' | 'auto' = 'manual'): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const tagsToInsert = tags.map(tag => ({
        content_id: contentId,
        content_type: contentType,
        tag: tag.toLowerCase(),
        tag_type: tagType,
        created_by: user?.id
      }));

      await supabase
        .from('content_tags')
        .insert(tagsToInsert);
    } catch (error) {
      console.error('[Recommendations] Error adding tags:', error);
    }
  },

  /**
   * Get content tags
   */
  async getTags(contentId: string, contentType: ContentType): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('content_tags')
        .select('tag')
        .eq('content_id', contentId)
        .eq('content_type', contentType);

      if (error) throw error;

      return (data || []).map(item => item.tag);
    } catch (error) {
      console.error('[Recommendations] Error fetching tags:', error);
      return [];
    }
  }
};