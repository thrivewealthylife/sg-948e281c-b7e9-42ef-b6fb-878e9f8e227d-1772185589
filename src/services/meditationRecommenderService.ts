import { meditationLibraryService, type MeditationItem } from './contentLibraryService';
import { moodService } from './moodService';
import { supabase } from '@/integrations/supabase/client';

export type UserNeed = 
  | 'stress-relief'
  | 'anxiety'
  | 'confidence'
  | 'self-love'
  | 'healing'
  | 'sleep'
  | 'energy'
  | 'focus'
  | 'relaxation'
  | 'grief'
  | 'forgiveness'
  | 'gratitude'
  | 'motivation'
  | 'general';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export interface RecommendationContext {
  userId: string;
  currentMood?: string;
  conversationHistory?: string[];
  timeOfDay: TimeOfDay;
  explicitNeed?: UserNeed;
}

export interface RecommendationResult {
  needsMoreInfo: boolean;
  questionToAsk?: string;
  recommendedMeditations: MeditationItem[];
  reasoning: string;
  detectedNeed?: UserNeed;
  useLiveMeditation?: boolean; // 🎯 NEW: Flag for OpenAI fallback
}

class MeditationRecommenderService {
  
  /**
   * Main recommendation engine
   */
  async getRecommendations(
    context: RecommendationContext
  ): Promise<RecommendationResult> {
    console.log('[MeditationRec] 🎯 Starting recommendation process:', {
      userId: context.userId,
      mood: context.currentMood,
      timeOfDay: context.timeOfDay,
      explicitNeed: context.explicitNeed
    });

    // STEP 1: Check if we need more info
    const needInfo = await this.needsMoreInformation(context);
    
    if (needInfo.needed) {
      console.log('[MeditationRec] ℹ️ Need more information from user');
      return {
        needsMoreInfo: true,
        questionToAsk: needInfo.question,
        recommendedMeditations: [],
        reasoning: 'Need to understand user state first'
      };
    }

    // STEP 2: Determine user's primary need
    const primaryNeed = await this.determineUserNeed(context);
    
    console.log('[MeditationRec] 🎯 Primary need determined:', primaryNeed);

    // STEP 3: Load all meditations
    const allMeditations = await meditationLibraryService.getAll();

    // STEP 4: Filter by time of day (HARD FILTER)
    const timeAppropriate = this.filterByTimeOfDay(
      allMeditations, 
      context.timeOfDay
    );

    console.log('[MeditationRec] ⏰ Time filtering:', {
      total: allMeditations.length,
      afterTimeFilter: timeAppropriate.length,
      timeOfDay: context.timeOfDay
    });

    // STEP 5: Score and rank by need + mood
    const scored = this.scoreAndRankMeditations(
      timeAppropriate,
      primaryNeed,
      context.currentMood
    );

    // STEP 6: Select top 6 with diversity
    const recommendations = this.selectDiverseTop6(scored);

    console.log('[MeditationRec] ✅ Selected', recommendations.length, 'meditations');

    // 🎯 NEW: Fallback to live meditation if library is empty or no matches
    if (recommendations.length === 0) {
      console.log('[MeditationRec] ⚠️ No library meditations found - will use live generation');
      return {
        needsMoreInfo: false,
        recommendedMeditations: [],
        reasoning: this.buildReasoningMessage(primaryNeed, context.timeOfDay, context.currentMood),
        detectedNeed: primaryNeed,
        useLiveMeditation: true // 🎯 NEW: Signal to use OpenAI fallback
      };
    }

    return {
      needsMoreInfo: false,
      recommendedMeditations: recommendations,
      reasoning: this.buildReasoningMessage(primaryNeed, context.timeOfDay, context.currentMood),
      detectedNeed: primaryNeed
    };
  }

  /**
   * Check if we need to ask the user for more info
   */
  private async needsMoreInformation(
    context: RecommendationContext
  ): Promise<{ needed: boolean; question?: string }> {
    
    // If we have explicit need, we're good
    if (context.explicitNeed && context.explicitNeed !== 'general') {
      console.log('[MeditationRec] ✅ Have explicit need:', context.explicitNeed);
      return { needed: false };
    }

    // Check if we have recent mood (within last 4 hours)
    if (!context.currentMood) {
      try {
        const recentMood = await moodService.getLatestMood(context.userId);
        const moodTimestamp = await this.getMoodTimestamp(context.userId);
        
        if (recentMood && this.isRecentEnough(moodTimestamp, 4)) {
          // We have recent mood, use it
          context.currentMood = recentMood;
          console.log('[MeditationRec] ✅ Found recent mood:', recentMood);
          return { needed: false };
        }
      } catch (error) {
        console.error('[MeditationRec] Error checking mood:', error);
      }
    }

    // Check conversation history for context
    if (context.conversationHistory && context.conversationHistory.length > 0) {
      const hasEmotionalContext = this.hasEmotionalContext(context.conversationHistory);
      if (hasEmotionalContext) {
        console.log('[MeditationRec] ✅ Found emotional context in conversation');
        return { needed: false };
      }
    }

    // If no mood and no explicit need, ask!
    if (!context.currentMood && !context.explicitNeed) {
      console.log('[MeditationRec] ❓ Need to ask for mood/need');
      return {
        needed: true,
        question: this.generateMoodQuestion(context.timeOfDay)
      };
    }

    return { needed: false };
  }

  /**
   * Check if conversation has emotional context
   */
  private hasEmotionalContext(messages: string[]): boolean {
    const recentText = messages.slice(-5).join(' ').toLowerCase();
    const emotionalKeywords = [
      'stress', 'anxious', 'worried', 'sad', 'happy', 'excited',
      'tired', 'overwhelmed', 'angry', 'frustrated', 'peaceful',
      'nervous', 'confident', 'insecure', 'energetic'
    ];
    
    return emotionalKeywords.some(keyword => recentText.includes(keyword));
  }

  /**
   * Generate contextual mood question
   */
  private generateMoodQuestion(timeOfDay: TimeOfDay): string {
    const questions = {
      morning: "Good morning! Before we choose a meditation, how are you feeling right now? What's your energy like as you start your day?",
      afternoon: "How's your afternoon going? What would you like to shift or enhance right now?",
      evening: "How are you feeling this evening? What do you need most right now?",
      night: "As you wind down for the night, how are you feeling? What would help you most before bed?"
    };
    
    return questions[timeOfDay] || questions.evening;
  }

  /**
   * Determine user's primary need from context
   */
  private async determineUserNeed(
    context: RecommendationContext
  ): Promise<UserNeed> {
    // Priority 1: Explicit need stated
    if (context.explicitNeed && context.explicitNeed !== 'general') {
      return context.explicitNeed;
    }

    // Priority 2: Derive from mood
    if (context.currentMood) {
      return this.mapMoodToNeed(context.currentMood);
    }

    // Priority 3: Analyze conversation history
    if (context.conversationHistory && context.conversationHistory.length > 0) {
      return this.detectNeedFromConversation(context.conversationHistory);
    }

    // Priority 4: Default based on time of day
    return this.getDefaultNeedForTime(context.timeOfDay);
  }

  /**
   * Map mood to meditation need
   */
  private mapMoodToNeed(mood: string): UserNeed {
    const moodLower = mood.toLowerCase();
    
    const moodMap: Record<string, UserNeed> = {
      'stressed': 'stress-relief',
      'stress': 'stress-relief',
      'anxious': 'anxiety',
      'anxiety': 'anxiety',
      'worried': 'anxiety',
      'nervous': 'anxiety',
      'sad': 'healing',
      'depressed': 'healing',
      'down': 'healing',
      'tired': 'energy',
      'exhausted': 'relaxation',
      'overwhelmed': 'stress-relief',
      'angry': 'stress-relief',
      'frustrated': 'relaxation',
      'insecure': 'confidence',
      'doubtful': 'confidence',
      'peaceful': 'gratitude',
      'calm': 'gratitude',
      'energetic': 'focus',
      'happy': 'gratitude'
    };
    
    // Check for keyword match
    for (const [key, need] of Object.entries(moodMap)) {
      if (moodLower.includes(key)) {
        return need;
      }
    }
    
    return 'relaxation';
  }

  /**
   * Detect need from conversation history
   */
  private detectNeedFromConversation(messages: string[]): UserNeed {
    const recentText = messages.slice(-5).join(' ').toLowerCase();
    
    const needKeywords: Record<UserNeed, string[]> = {
      'stress-relief': ['stress', 'stressed', 'pressure', 'tension', 'overwhelm'],
      'anxiety': ['anxiety', 'anxious', 'worry', 'nervous', 'panic'],
      'confidence': ['confidence', 'self-doubt', 'insecure', 'believe in myself'],
      'self-love': ['self-love', 'self-worth', 'love myself', 'accept myself'],
      'healing': ['heal', 'pain', 'hurt', 'grief', 'loss', 'trauma'],
      'sleep': ['sleep', 'insomnia', 'rest', 'tired', 'exhausted'],
      'energy': ['energy', 'motivation', 'drive', 'sluggish'],
      'focus': ['focus', 'concentrate', 'distracted', 'attention'],
      'relaxation': ['relax', 'calm down', 'unwind', 'peace'],
      'grief': ['grief', 'loss', 'mourning', 'died', 'passed away'],
      'forgiveness': ['forgive', 'resentment', 'anger', 'grudge'],
      'gratitude': ['grateful', 'thankful', 'appreciate', 'blessing'],
      'motivation': ['motivation', 'inspire', 'goal', 'achieve'],
      'general': []
    };
    
    let maxScore = 0;
    let bestNeed: UserNeed = 'relaxation';
    
    for (const [need, keywords] of Object.entries(needKeywords)) {
      const score = keywords.filter(kw => recentText.includes(kw)).length;
      if (score > maxScore) {
        maxScore = score;
        bestNeed = need as UserNeed;
      }
    }
    
    return bestNeed;
  }

  /**
   * Get default need based on time of day
   */
  private getDefaultNeedForTime(timeOfDay: TimeOfDay): UserNeed {
    const defaults: Record<TimeOfDay, UserNeed> = {
      morning: 'energy',
      afternoon: 'focus',
      evening: 'relaxation',
      night: 'sleep'
    };
    
    return defaults[timeOfDay];
  }

  /**
   * Filter meditations by time of day
   */
  private filterByTimeOfDay(
    meditations: MeditationItem[],
    timeOfDay: TimeOfDay
  ): MeditationItem[] {
    return meditations.filter(meditation => {
      const text = `${meditation.title} ${meditation.description} ${meditation.category}`.toLowerCase();
      
      if (timeOfDay === 'morning') {
        // Exclude sleep/bedtime content
        const excludeKeywords = ['sleep', 'bedtime', 'night', 'dream', 'insomnia'];
        const hasExcluded = excludeKeywords.some(kw => text.includes(kw));
        return !hasExcluded;
      }
      
      if (timeOfDay === 'night') {
        // ONLY include sleep/calming content
        const includeKeywords = ['sleep', 'bedtime', 'night', 'rest', 'calm', 'relax', 'peaceful'];
        const hasIncluded = includeKeywords.some(kw => text.includes(kw));
        return hasIncluded;
      }
      
      if (timeOfDay === 'evening') {
        // Exclude high-energy content
        const excludeKeywords = ['energy', 'energize', 'morning', 'wake', 'activate'];
        const hasExcluded = excludeKeywords.some(kw => text.includes(kw));
        return !hasExcluded;
      }
      
      // Afternoon - most flexible, allow everything
      return true;
    });
  }

  /**
   * Score and rank meditations
   */
  private scoreAndRankMeditations(
    meditations: MeditationItem[],
    primaryNeed: UserNeed,
    mood?: string
  ): Array<{ meditation: MeditationItem; score: number }> {
    return meditations.map(meditation => {
      let score = 0;
      
      const text = `${meditation.title} ${meditation.description} ${meditation.category}`.toLowerCase();
      const needKeywords = this.getNeedKeywords(primaryNeed);
      
      // SCORE FACTOR 1: Need match (highest priority)
      for (const keyword of needKeywords) {
        if (text.includes(keyword)) {
          score += 5;
        }
      }
      
      // SCORE FACTOR 2: Mood match
      if (mood) {
        const moodKeywords = this.getMoodKeywords(mood);
        for (const keyword of moodKeywords) {
          if (text.includes(keyword)) {
            score += 3;
          }
        }
      }
      
      // SCORE FACTOR 3: Duration preference (5-10 min = sweet spot)
      const duration = parseInt(meditation.duration.match(/\d+/)?.[0] || '0');
      if (duration >= 5 && duration <= 10) {
        score += 2;
      } else if (duration >= 10 && duration <= 15) {
        score += 1;
      }
      
      // SCORE FACTOR 4: Category relevance
      const categoryMatch = this.getCategoryScore(meditation.category, primaryNeed);
      score += categoryMatch;
      
      return { meditation, score };
    }).sort((a, b) => b.score - a.score);
  }

  /**
   * Get category score for need
   */
  private getCategoryScore(category: string, need: UserNeed): number {
    const categoryLower = category.toLowerCase();
    
    const categoryMap: Record<UserNeed, string[]> = {
      'stress-relief': ['stress', 'calm', 'peace', 'relaxation'],
      'anxiety': ['anxiety', 'calm', 'peace', 'breathing'],
      'confidence': ['confidence', 'power', 'strength'],
      'self-love': ['self-love', 'compassion', 'kindness'],
      'healing': ['healing', 'recovery', 'peace'],
      'sleep': ['sleep', 'bedtime', 'rest'],
      'energy': ['energy', 'morning', 'vitality'],
      'focus': ['focus', 'concentration', 'clarity'],
      'relaxation': ['relaxation', 'calm', 'peace'],
      'grief': ['grief', 'loss', 'healing'],
      'forgiveness': ['forgiveness', 'letting go'],
      'gratitude': ['gratitude', 'thankfulness'],
      'motivation': ['motivation', 'inspiration'],
      'general': ['mindfulness', 'meditation']
    };
    
    const keywords = categoryMap[need] || [];
    return keywords.some(kw => categoryLower.includes(kw)) ? 3 : 0;
  }

  /**
   * Get keywords for need (for scoring)
   */
  private getNeedKeywords(need: UserNeed): string[] {
    const keywords: Record<UserNeed, string[]> = {
      'stress-relief': ['stress', 'tension', 'pressure', 'overwhelm', 'calm', 'relief'],
      'anxiety': ['anxiety', 'calm', 'peace', 'breathing', 'ground', 'ease'],
      'confidence': ['confidence', 'power', 'strength', 'worth', 'believe', 'bold'],
      'self-love': ['love', 'self', 'compassion', 'kindness', 'acceptance', 'worth'],
      'healing': ['heal', 'recovery', 'peace', 'gentle', 'compassion', 'comfort'],
      'sleep': ['sleep', 'rest', 'bedtime', 'night', 'dream', 'peaceful'],
      'energy': ['energy', 'vitality', 'morning', 'awaken', 'activate', 'boost'],
      'focus': ['focus', 'concentration', 'clarity', 'sharp', 'attention', 'mind'],
      'relaxation': ['relax', 'calm', 'peace', 'rest', 'gentle', 'ease'],
      'grief': ['grief', 'loss', 'healing', 'compassion', 'comfort', 'gentle'],
      'forgiveness': ['forgive', 'release', 'letting go', 'peace', 'free'],
      'gratitude': ['gratitude', 'thankful', 'appreciate', 'blessing', 'grateful'],
      'motivation': ['motivation', 'inspiration', 'goal', 'achieve', 'purpose'],
      'general': ['meditation', 'mindfulness', 'breath', 'present', 'awareness']
    };
    
    return keywords[need] || keywords.general;
  }

  /**
   * Get keywords for mood
   */
  private getMoodKeywords(mood: string): string[] {
    const moodLower = mood.toLowerCase();
    
    if (moodLower.includes('stress') || moodLower.includes('overwhelm')) {
      return ['calm', 'peace', 'relief', 'ease', 'gentle'];
    }
    if (moodLower.includes('anxious') || moodLower.includes('nervous')) {
      return ['calm', 'peace', 'ground', 'breath', 'safe'];
    }
    if (moodLower.includes('sad') || moodLower.includes('down')) {
      return ['gentle', 'compassion', 'healing', 'comfort', 'peace'];
    }
    if (moodLower.includes('tired') || moodLower.includes('exhaust')) {
      return ['rest', 'restore', 'gentle', 'ease', 'calm'];
    }
    
    return ['peace', 'calm', 'gentle'];
  }

  /**
   * Select diverse top 6 meditations
   */
  private selectDiverseTop6(
    scored: Array<{ meditation: MeditationItem; score: number }>
  ): MeditationItem[] {
    const selected: MeditationItem[] = [];
    const usedCategories = new Set<string>();
    
    // First pass: Top matches with category diversity
    for (const item of scored) {
      if (selected.length >= 6) break;
      
      const category = item.meditation.category;
      
      // Prefer different categories for first 3
      if (selected.length < 3) {
        if (!usedCategories.has(category) || selected.length === 0) {
          selected.push(item.meditation);
          usedCategories.add(category);
        }
      } else {
        // After first 3, allow duplicates if score is good
        selected.push(item.meditation);
      }
    }
    
    // Second pass: Fill remaining slots if needed
    for (const item of scored) {
      if (selected.length >= 6) break;
      if (!selected.includes(item.meditation)) {
        selected.push(item.meditation);
      }
    }
    
    return selected;
  }

  /**
   * Build reasoning message for user
   */
  private buildReasoningMessage(
    need: UserNeed,
    timeOfDay: TimeOfDay,
    mood?: string
  ): string {
    const needMessages: Record<UserNeed, string> = {
      'stress-relief': 'to help you release stress and find calm',
      'anxiety': 'to ease anxiety and bring you peace',
      'confidence': 'to boost your confidence and inner strength',
      'self-love': 'to cultivate self-love and acceptance',
      'healing': 'to support your healing journey',
      'sleep': 'to help you relax and prepare for restful sleep',
      'energy': 'to energize and awaken your vitality',
      'focus': 'to sharpen your focus and concentration',
      'relaxation': 'to help you unwind and relax',
      'grief': 'to support you through grief with compassion',
      'forgiveness': 'to help you release and forgive',
      'gratitude': 'to deepen your gratitude practice',
      'motivation': 'to inspire and motivate you',
      'general': 'for your practice'
    };
    
    const timeContext: Record<TimeOfDay, string> = {
      morning: 'this morning',
      afternoon: 'this afternoon',
      evening: 'this evening',
      night: 'tonight'
    };
    
    let message = `Based on what you need ${timeContext[timeOfDay]}`;
    
    if (mood) {
      message += ` and how you're feeling`;
    }
    
    message += `, I've selected meditations ${needMessages[need]}.`;
    
    return message;
  }

  /**
   * Get current time of day
   */
  getCurrentTimeOfDay(): TimeOfDay {
    const hour = new Date().getHours();
    
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  }

  /**
   * Check if mood timestamp is recent enough
   */
  private isRecentEnough(timestamp: string | null, hours: number): boolean {
    if (!timestamp) return false;
    
    const moodTime = new Date(timestamp).getTime();
    const now = Date.now();
    const hoursDiff = (now - moodTime) / (1000 * 60 * 60);
    
    return hoursDiff <= hours;
  }

  /**
   * Get mood timestamp
   */
  private async getMoodTimestamp(userId: string): Promise<string | null> {
    try {
      const { data } = await supabase
        .from('user_moods' as any)
        .select('created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      return (data as any)?.created_at || null;
    } catch (error) {
      return null;
    }
  }
}

export const meditationRecommenderService = new MeditationRecommenderService();