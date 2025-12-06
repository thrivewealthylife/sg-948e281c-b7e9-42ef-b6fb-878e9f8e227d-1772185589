import { supabase } from "@/integrations/supabase/client";

/**
 * TRANSLATION MEMORY SERVICE
 * 
 * Manages translation memory for reusing translations and ensuring consistency
 */

export interface TranslationMemoryEntry {
  id: string;
  source_text: string;
  source_language: string;
  target_text: string;
  target_language: string;
  content_type?: string;
  context?: string;
  usage_count: number;
  quality_score: number;
  created_at: string;
  last_used_at: string;
}

export interface TranslationMatch {
  entry: TranslationMemoryEntry;
  match_percentage: number;
  suggestion: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  source_language: string;
  translations: Record<string, string>;
  category?: string;
  notes?: string;
}

export const translationMemoryService = {
  /**
   * Add a translation to memory
   */
  async addTranslation(
    sourceText: string,
    sourceLang: string,
    targetText: string,
    targetLang: string,
    contentType?: string,
    context?: string
  ): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Check if exact match exists
      const { data: existing } = await supabase
        .from('translation_memory')
        .select('id, usage_count')
        .eq('source_text', sourceText)
        .eq('source_language', sourceLang)
        .eq('target_language', targetLang)
        .single();

      if (existing) {
        // Update usage count
        await supabase
          .from('translation_memory')
          .update({
            usage_count: (existing.usage_count || 0) + 1,
            last_used_at: new Date().toISOString()
          })
          .eq('id', existing.id);
      } else {
        // Insert new translation
        await supabase
          .from('translation_memory')
          .insert([{
            source_text: sourceText,
            source_language: sourceLang,
            target_text: targetText,
            target_language: targetLang,
            content_type: contentType,
            context: context,
            usage_count: 1,
            quality_score: 1.0,
            created_by: user?.id
          }]);
      }
    } catch (error) {
      console.error('[TranslationMemory] Error adding translation:', error);
    }
  },

  /**
   * Find translation matches
   */
  async findMatches(
    sourceText: string,
    sourceLang: string,
    targetLang: string,
    threshold: number = 0.8
  ): Promise<TranslationMatch[]> {
    try {
      // Get exact matches first
      const { data: exactMatches } = await supabase
        .from('translation_memory')
        .select('*')
        .eq('source_text', sourceText)
        .eq('source_language', sourceLang)
        .eq('target_language', targetLang)
        .order('quality_score', { ascending: false })
        .limit(1);

      if (exactMatches && exactMatches.length > 0) {
        return [{
          entry: exactMatches[0] as TranslationMemoryEntry,
          match_percentage: 100,
          suggestion: exactMatches[0].target_text
        }];
      }

      // Get fuzzy matches using similarity
      const { data: fuzzyMatches } = await supabase
        .from('translation_memory')
        .select('*')
        .eq('source_language', sourceLang)
        .eq('target_language', targetLang)
        .order('quality_score', { ascending: false })
        .limit(10);

      if (!fuzzyMatches || fuzzyMatches.length === 0) {
        return [];
      }

      // Calculate similarity scores
      const matches: TranslationMatch[] = [];
      
      for (const entry of fuzzyMatches) {
        const similarity = this.calculateSimilarity(sourceText, entry.source_text);
        
        if (similarity >= threshold) {
          matches.push({
            entry: entry as TranslationMemoryEntry,
            match_percentage: Math.round(similarity * 100),
            suggestion: entry.target_text
          });
        }
      }

      return matches.sort((a, b) => b.match_percentage - a.match_percentage);
    } catch (error) {
      console.error('[TranslationMemory] Error finding matches:', error);
      return [];
    }
  },

  /**
   * Calculate similarity between two strings (Levenshtein distance)
   */
  calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  },

  /**
   * Levenshtein distance algorithm
   */
  levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  },

  /**
   * Save translation batch from bulk translation
   */
  async saveBulkTranslations(
    translations: Array<{
      sourceText: string;
      sourceLang: string;
      targetText: string;
      targetLang: string;
      contentType: string;
    }>
  ): Promise<void> {
    try {
      for (const translation of translations) {
        await this.addTranslation(
          translation.sourceText,
          translation.sourceLang,
          translation.targetText,
          translation.targetLang,
          translation.contentType
        );
      }
    } catch (error) {
      console.error('[TranslationMemory] Error saving bulk translations:', error);
    }
  },

  /**
   * Get translation statistics
   */
  async getStatistics(): Promise<{
    total_entries: number;
    by_language: Record<string, number>;
    most_used: TranslationMemoryEntry[];
    coverage_by_type: Record<string, number>;
  }> {
    try {
      const { data: entries, error } = await supabase
        .from('translation_memory')
        .select('*');

      if (error) throw error;

      const byLanguage: Record<string, number> = {};
      const coverageByType: Record<string, number> = {};

      entries?.forEach(entry => {
        const langPair = `${entry.source_language}-${entry.target_language}`;
        byLanguage[langPair] = (byLanguage[langPair] || 0) + 1;

        if (entry.content_type) {
          coverageByType[entry.content_type] = (coverageByType[entry.content_type] || 0) + 1;
        }
      });

      // Get most used entries
      const { data: mostUsed } = await supabase
        .from('translation_memory')
        .select('*')
        .order('usage_count', { ascending: false })
        .limit(10);

      return {
        total_entries: entries?.length || 0,
        by_language: byLanguage,
        most_used: (mostUsed || []) as TranslationMemoryEntry[],
        coverage_by_type: coverageByType
      };
    } catch (error) {
      console.error('[TranslationMemory] Error fetching statistics:', error);
      return {
        total_entries: 0,
        by_language: {},
        most_used: [],
        coverage_by_type: {}
      };
    }
  },

  /**
   * Glossary Management
   */
  async addGlossaryTerm(
    term: string,
    sourceLang: string,
    translations: Record<string, string>,
    category?: string,
    notes?: string
  ): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      await supabase
        .from('translation_glossary')
        .upsert({
          term,
          source_language: sourceLang,
          translations,
          category,
          notes,
          created_by: user?.id,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'term,source_language'
        });
    } catch (error) {
      console.error('[TranslationMemory] Error adding glossary term:', error);
    }
  },

  /**
   * Get glossary terms
   */
  async getGlossary(sourceLang: string = 'en'): Promise<GlossaryTerm[]> {
    try {
      const { data, error } = await supabase
        .from('translation_glossary')
        .select('*')
        .eq('source_language', sourceLang)
        .order('term');

      if (error) throw error;

      return (data || []) as GlossaryTerm[];
    } catch (error) {
      console.error('[TranslationMemory] Error fetching glossary:', error);
      return [];
    }
  },

  /**
   * Apply glossary to text
   */
  applyGlossary(text: string, glossary: GlossaryTerm[], targetLang: string): string {
    let result = text;

    glossary.forEach(entry => {
      const translation = entry.translations[targetLang];
      if (translation) {
        // Case-insensitive replacement
        const regex = new RegExp(`\\b${entry.term}\\b`, 'gi');
        result = result.replace(regex, translation);
      }
    });

    return result;
  }
};