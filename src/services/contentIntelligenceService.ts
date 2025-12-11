/**
 * Content Intelligence Service
 * 
 * AI-powered auto-tagging and metadata generation for content library items.
 * 
 * Features:
 * - Keyword-based analysis (fast, free)
 * - AI-powered deep analysis (slower, more accurate)
 * - Bulk operations with progress tracking
 * - Metadata validation
 * - Improvement suggestions
 */

import { openAiService } from './openAiService';
import { meditationLibraryService, type MeditationItem } from './contentLibraryService';

export interface ContentMetadata {
  timeOfDay: Array<'morning' | 'afternoon' | 'evening' | 'night' | 'anytime'>;
  helps_with: string[];
  best_for_moods: string[];
  intensity: 'gentle' | 'moderate' | 'deep';
  energyEffect: 'calming' | 'neutral' | 'energizing';
}

export interface AutoTagResult {
  success: boolean;
  metadata?: ContentMetadata;
  confidence: number;
  reasoning: string;
  error?: string;
}

class ContentIntelligenceService {
  
  /**
   * Auto-generate metadata for a meditation using AI analysis
   */
  async autoTagMeditation(meditation: MeditationItem): Promise<AutoTagResult> {
    try {
      console.log('[ContentIntel] Auto-tagging:', meditation.title);

      // Step 1: Try keyword-based analysis first (fast, free)
      const keywordResult = this.analyzeWithKeywords(meditation);
      
      if (keywordResult.confidence >= 0.8) {
        console.log('[ContentIntel] High confidence from keywords, using that');
        return keywordResult;
      }

      // Step 2: If low confidence, use AI for deeper analysis
      console.log('[ContentIntel] Low keyword confidence, using AI analysis');
      const aiResult = await this.analyzeWithAI(meditation);
      
      return aiResult;
    } catch (error) {
      console.error('[ContentIntel] Auto-tagging failed:', error);
      return {
        success: false,
        confidence: 0,
        reasoning: 'Analysis failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Keyword-based analysis (fast, deterministic)
   */
  private analyzeWithKeywords(meditation: MeditationItem): AutoTagResult {
    const text = `${meditation.title} ${meditation.description} ${meditation.category}`.toLowerCase();
    
    let confidence = 0;
    const metadata: ContentMetadata = {
      timeOfDay: [],
      helps_with: [],
      best_for_moods: [],
      intensity: 'moderate',
      energyEffect: 'neutral'
    };

    // Time of Day Detection
    const timeKeywords = {
      morning: ['morning', 'sunrise', 'wake', 'start your day', 'energize', 'awaken'],
      afternoon: ['afternoon', 'midday', 'lunch', 'focus', 'productivity'],
      evening: ['evening', 'sunset', 'wind down', 'unwind', 'after work'],
      night: ['night', 'bedtime', 'sleep', 'rest', 'dream', 'insomnia'],
      anytime: ['anytime', 'whenever', 'daily', 'regular practice']
    };

    for (const [time, keywords] of Object.entries(timeKeywords)) {
      const matches = keywords.filter(kw => text.includes(kw));
      if (matches.length > 0) {
        metadata.timeOfDay.push(time as any);
        confidence += 0.1 * matches.length;
      }
    }

    // If no specific time detected, mark as anytime
    if (metadata.timeOfDay.length === 0) {
      metadata.timeOfDay.push('anytime');
    }

    // Helps With Detection
    const helpsKeywords = {
      'stress-relief': ['stress', 'tension', 'pressure', 'overwhelm', 'release'],
      'anxiety': ['anxiety', 'anxious', 'worry', 'nervous', 'panic', 'calm'],
      'confidence': ['confidence', 'power', 'strength', 'believe', 'capable', 'worthy'],
      'self-love': ['self-love', 'self-worth', 'acceptance', 'compassion', 'kindness to self'],
      'healing': ['healing', 'recovery', 'trauma', 'pain', 'hurt', 'mend'],
      'sleep': ['sleep', 'rest', 'insomnia', 'bedtime', 'slumber'],
      'energy': ['energy', 'vitality', 'vigor', 'activate', 'energize', 'boost'],
      'focus': ['focus', 'concentration', 'clarity', 'attention', 'sharp', 'clear mind'],
      'relaxation': ['relax', 'unwind', 'ease', 'peaceful', 'tranquil', 'serene'],
      'grief': ['grief', 'loss', 'mourning', 'sorrow', 'bereavement'],
      'forgiveness': ['forgive', 'forgiveness', 'let go', 'release resentment'],
      'gratitude': ['gratitude', 'grateful', 'thankful', 'appreciation', 'blessing'],
      'motivation': ['motivation', 'inspire', 'drive', 'purpose', 'goal']
    };

    for (const [need, keywords] of Object.entries(helpsKeywords)) {
      const matches = keywords.filter(kw => text.includes(kw));
      if (matches.length > 0) {
        metadata.helps_with.push(need);
        confidence += 0.15 * matches.length;
      }
    }

    // Mood Detection
    const moodKeywords = {
      'stressed': ['stressed', 'stress', 'pressure', 'tension'],
      'anxious': ['anxious', 'anxiety', 'worried', 'nervous'],
      'sad': ['sad', 'down', 'depressed', 'blue'],
      'tired': ['tired', 'exhausted', 'fatigued', 'weary'],
      'overwhelmed': ['overwhelmed', 'too much', 'burden'],
      'angry': ['angry', 'frustrated', 'irritated', 'annoyed'],
      'peaceful': ['peaceful', 'calm', 'serene', 'tranquil'],
      'neutral': ['neutral', 'balanced', 'centered'],
      'energetic': ['energetic', 'vibrant', 'lively', 'active']
    };

    for (const [mood, keywords] of Object.entries(moodKeywords)) {
      const matches = keywords.filter(kw => text.includes(kw));
      if (matches.length > 0) {
        metadata.best_for_moods.push(mood);
        confidence += 0.1 * matches.length;
      }
    }

    // Intensity Detection
    if (text.includes('gentle') || text.includes('soft') || text.includes('light')) {
      metadata.intensity = 'gentle';
      confidence += 0.1;
    } else if (text.includes('deep') || text.includes('profound') || text.includes('intensive')) {
      metadata.intensity = 'deep';
      confidence += 0.1;
    }

    // Energy Effect Detection
    if (text.includes('calm') || text.includes('sooth') || text.includes('relax') || text.includes('peace')) {
      metadata.energyEffect = 'calming';
      confidence += 0.1;
    } else if (text.includes('energiz') || text.includes('activat') || text.includes('boost') || text.includes('awaken')) {
      metadata.energyEffect = 'energizing';
      confidence += 0.1;
    }

    // Normalize confidence (0-1 scale)
    confidence = Math.min(confidence, 1.0);

    return {
      success: true,
      metadata,
      confidence,
      reasoning: `Keyword analysis: ${confidence >= 0.8 ? 'High' : 'Low'} confidence (${Math.round(confidence * 100)}%)`
    };
  }

  /**
   * AI-powered deep analysis (slower, more accurate)
   */
  private async analyzeWithAI(meditation: MeditationItem): Promise<AutoTagResult> {
    const prompt = `Analyze this meditation and provide metadata:

Title: ${meditation.title}
Description: ${meditation.description}
Category: ${meditation.category}
Duration: ${meditation.duration}

Provide metadata in this exact JSON format:
{
  "timeOfDay": ["morning"|"afternoon"|"evening"|"night"|"anytime"],
  "helps_with": ["stress-relief"|"anxiety"|"confidence"|"self-love"|"healing"|"sleep"|"energy"|"focus"|"relaxation"|"grief"|"forgiveness"|"gratitude"|"motivation"],
  "best_for_moods": ["stressed"|"anxious"|"sad"|"tired"|"overwhelmed"|"angry"|"peaceful"|"neutral"|"energetic"],
  "intensity": "gentle"|"moderate"|"deep",
  "energyEffect": "calming"|"neutral"|"energizing",
  "reasoning": "Brief explanation of your analysis"
}

Rules:
- timeOfDay: When is this meditation most appropriate? Can select multiple. Use "anytime" if no specific time indicated.
- helps_with: What user needs does this address? Select all that apply.
- best_for_moods: What emotional states is this best for? Select all that apply.
- intensity: How deep/intense is this practice?
- energyEffect: Does this increase, decrease, or maintain energy levels?`;

    try {
      const response = await openAiService.sendMessage(
        prompt,
        {
          userId: 'system',
          userName: 'System'
        },
        [],
        {
          model: 'gpt-4o-mini',
          temperature: 0.3,
          maxTokens: 500
        }
      );

      // Parse JSON from response
      const jsonMatch = response.message.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        success: true,
        metadata: {
          timeOfDay: parsed.timeOfDay || ['anytime'],
          helps_with: parsed.helps_with || [],
          best_for_moods: parsed.best_for_moods || [],
          intensity: parsed.intensity || 'moderate',
          energyEffect: parsed.energyEffect || 'neutral'
        },
        confidence: 0.95,
        reasoning: parsed.reasoning || 'AI analysis'
      };
    } catch (error) {
      console.error('[ContentIntel] AI analysis failed:', error);
      // Fallback to keyword result
      return this.analyzeWithKeywords(meditation);
    }
  }

  /**
   * Bulk auto-tag all meditations
   */
  async bulkAutoTag(
    meditations: MeditationItem[],
    options: {
      onProgress?: (current: number, total: number, currentItem: string) => void;
      forceReanalyze?: boolean;
      useAI?: boolean;
    } = {}
  ): Promise<{
    success: number;
    failed: number;
    skipped: number;
    results: Array<{ id: string; title: string; success: boolean; error?: string; confidence?: number }>;
  }> {
    const results: Array<{ id: string; title: string; success: boolean; error?: string; confidence?: number }> = [];
    let success = 0;
    let failed = 0;
    let skipped = 0;

    for (let i = 0; i < meditations.length; i++) {
      const meditation = meditations[i];
      
      // Progress callback
      if (options.onProgress) {
        options.onProgress(i + 1, meditations.length, meditation.title);
      }
      
      // Skip if already has metadata and not forcing reanalysis
      if (!options.forceReanalyze && meditation.metadata && Object.keys(meditation.metadata).length > 0) {
        console.log(`[ContentIntel] Skipping ${meditation.title} - already has metadata`);
        skipped++;
        results.push({ id: meditation.id, title: meditation.title, success: true });
        continue;
      }

      try {
        let tagResult: AutoTagResult;
        
        if (options.useAI) {
          // Force AI analysis
          tagResult = await this.analyzeWithAI(meditation);
        } else {
          // Use smart analysis (keyword first, AI if needed)
          tagResult = await this.autoTagMeditation(meditation);
        }

        if (tagResult.success && tagResult.metadata) {
          // Update meditation
          await meditationLibraryService.update(meditation.id, {
            metadata: tagResult.metadata as any
          });

          console.log(`[ContentIntel] ✅ Tagged ${meditation.title}`);
          success++;
          results.push({ 
            id: meditation.id, 
            title: meditation.title,
            success: true,
            confidence: tagResult.confidence
          });
        } else {
          console.error(`[ContentIntel] ❌ Failed to tag ${meditation.title}:`, tagResult.error);
          failed++;
          results.push({ 
            id: meditation.id, 
            title: meditation.title,
            success: false, 
            error: tagResult.error 
          });
        }
      } catch (error) {
        console.error(`[ContentIntel] ❌ Error tagging ${meditation.title}:`, error);
        failed++;
        results.push({ 
          id: meditation.id, 
          title: meditation.title,
          success: false, 
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }

      // Rate limiting: Wait 1 second between operations if using AI
      if (options.useAI && i < meditations.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return { success, failed, skipped, results };
  }

  /**
   * Validate metadata completeness
   */
  validateMetadata(metadata: any): {
    isValid: boolean;
    missing: string[];
    warnings: string[];
  } {
    const missing: string[] = [];
    const warnings: string[] = [];

    // Required fields
    if (!metadata.timeOfDay || metadata.timeOfDay.length === 0) {
      missing.push('timeOfDay');
    }
    if (!metadata.helps_with || metadata.helps_with.length === 0) {
      warnings.push('helps_with is empty - may reduce recommendation accuracy');
    }
    if (!metadata.best_for_moods || metadata.best_for_moods.length === 0) {
      warnings.push('best_for_moods is empty - may reduce recommendation accuracy');
    }
    if (!metadata.intensity) {
      missing.push('intensity');
    }
    if (!metadata.energyEffect) {
      missing.push('energyEffect');
    }

    return {
      isValid: missing.length === 0,
      missing,
      warnings
    };
  }

  /**
   * Get metadata quality score (0-100)
   */
  getMetadataQuality(meditation: MeditationItem): {
    score: number;
    issues: string[];
    suggestions: string[];
  } {
    const issues: string[] = [];
    const suggestions: string[] = [];
    let score = 100;

    if (!meditation.metadata || Object.keys(meditation.metadata).length === 0) {
      return {
        score: 0,
        issues: ['No metadata present'],
        suggestions: ['Run auto-tag to generate metadata']
      };
    }

    const metadata = meditation.metadata as any;

    // Check timeOfDay
    if (!metadata.timeOfDay || metadata.timeOfDay.length === 0) {
      score -= 30;
      issues.push('Missing timeOfDay');
      suggestions.push('Add time of day tags');
    }

    // Check helps_with
    if (!metadata.helps_with || metadata.helps_with.length === 0) {
      score -= 25;
      issues.push('Missing helps_with tags');
      suggestions.push('Add user need tags (anxiety, stress, etc.)');
    } else if (metadata.helps_with.length < 2) {
      score -= 10;
      suggestions.push('Consider adding more helps_with tags for better matching');
    }

    // Check best_for_moods
    if (!metadata.best_for_moods || metadata.best_for_moods.length === 0) {
      score -= 20;
      issues.push('Missing best_for_moods');
      suggestions.push('Add mood tags (anxious, stressed, etc.)');
    }

    // Check intensity
    if (!metadata.intensity) {
      score -= 15;
      issues.push('Missing intensity');
      suggestions.push('Set intensity level (gentle/moderate/deep)');
    }

    // Check energyEffect
    if (!metadata.energyEffect) {
      score -= 10;
      issues.push('Missing energyEffect');
      suggestions.push('Set energy effect (calming/neutral/energizing)');
    }

    return {
      score: Math.max(score, 0),
      issues,
      suggestions
    };
  }
}

export const contentIntelligenceService = new ContentIntelligenceService();