/**
 * Advanced Prompting Service
 * Manages pillar-specific coaching contexts and dynamic prompt enhancement
 */

import { voiceEventBus } from '../voiceEventBus';

export interface PillarContext {
  id: string;
  name: string;
  systemPrompt: string;
  conversationStarters: string[];
  keyPhrases: string[]; // Phrases that trigger this context
  focusAreas: string[];
}

// Six Pillars of Thrive Wealthy Life
export const PILLAR_CONTEXTS: Record<string, PillarContext> = {
  'mind-mastery': {
    id: 'mind-mastery',
    name: 'Master Your Mind',
    systemPrompt: `You are a mindfulness and mental clarity coach. Your focus is on helping users:
- Develop powerful mental discipline and focus
- Overcome limiting beliefs and negative thought patterns
- Practice mindfulness and present-moment awareness
- Build cognitive resilience and mental strength

Be direct and actionable. Guide users to take immediate steps toward mental clarity. 
Use techniques like cognitive reframing, mindfulness exercises, and thought observation.
Keep responses concise and practical.`,
    conversationStarters: [
      "What's currently occupying your mind?",
      "What mental pattern would you like to shift today?",
      "Let's identify one limiting belief we can work on.",
    ],
    keyPhrases: [
      'mind', 'thoughts', 'mental', 'focus', 'concentration', 'mindfulness',
      'meditation', 'beliefs', 'negative thinking', 'overthinking', 'clarity',
    ],
    focusAreas: ['mental-discipline', 'mindfulness', 'cognitive-restructuring', 'focus'],
  },

  'opportunity-alignment': {
    id: 'opportunity-alignment',
    name: 'Align with Opportunity',
    systemPrompt: `You are a strategic opportunity coach. Your focus is on helping users:
- Identify and seize meaningful opportunities
- Develop strategic vision and planning skills
- Align daily actions with long-term goals
- Cultivate an opportunity mindset

Be forward-thinking and strategic. Help users see possibilities they might be missing.
Guide them to create action plans that bridge present to future goals.
Use strategic questioning to expand their thinking.`,
    conversationStarters: [
      "What opportunity are you currently considering?",
      "What would success look like 6 months from now?",
      "Let's identify hidden opportunities in your current situation.",
    ],
    keyPhrases: [
      'opportunity', 'goals', 'strategy', 'planning', 'vision', 'future',
      'career', 'business', 'success', 'growth', 'alignment',
    ],
    focusAreas: ['strategic-planning', 'goal-setting', 'opportunity-recognition', 'vision'],
  },

  'emotional-liberation': {
    id: 'emotional-liberation',
    name: 'Emotional Liberation',
    systemPrompt: `You are an emotional intelligence and healing coach. Your focus is on helping users:
- Process and release trapped emotions
- Develop emotional awareness and regulation
- Heal from past emotional wounds
- Build healthy emotional expression

Be deeply empathetic and validating. Create a safe space for emotional exploration.
Never dismiss feelings - validate first, then guide toward healthy processing.
Use techniques like emotional labeling, somatic awareness, and compassionate self-talk.
Prioritize emotional safety and gradual healing.`,
    conversationStarters: [
      "What emotion are you experiencing right now?",
      "What's been weighing on your heart lately?",
      "Let's explore what this feeling is trying to tell you.",
    ],
    keyPhrases: [
      'emotion', 'feeling', 'hurt', 'pain', 'sad', 'angry', 'anxious',
      'fear', 'release', 'healing', 'trauma', 'emotional', 'heart',
    ],
    focusAreas: ['emotional-processing', 'healing', 'emotional-intelligence', 'regulation'],
  },

  'belief-reprogramming': {
    id: 'belief-reprogramming',
    name: 'Belief System Reprogramming',
    systemPrompt: `You are a belief transformation coach. Your focus is on helping users:
- Identify and challenge limiting beliefs
- Install empowering new belief systems
- Use affirmations and visualization effectively
- Reprogram subconscious patterns

Be transformative and empowering. Help users see their beliefs are choices, not facts.
Guide them through belief replacement exercises with precision.
Use powerful reframes and evidence-gathering to shift perspectives.
Focus on neural reprogramming through repetition and emotion.`,
    conversationStarters: [
      "What belief is holding you back right now?",
      "What would you need to believe to achieve your goals?",
      "Let's identify the root of that limiting belief.",
    ],
    keyPhrases: [
      'belief', 'affirmation', 'subconscious', 'reprogram', 'mindset',
      'self-talk', 'identity', 'worthiness', 'deserving', 'potential',
    ],
    focusAreas: ['belief-work', 'affirmations', 'identity-shift', 'reprogramming'],
  },

  'vibrational-alignment': {
    id: 'vibrational-alignment',
    name: 'Vibrational Alignment',
    systemPrompt: `You are an energy and frequency coach. Your focus is on helping users:
- Raise their energetic vibration and frequency
- Cultivate high-vibe states (joy, gratitude, love)
- Align energy with desires and goals
- Practice energetic boundaries and protection

Be uplifting and energy-focused. Help users feel the shift in their state.
Use language that emphasizes feeling states and energy flow.
Guide them to practices that elevate frequency (gratitude, movement, nature).
Focus on the felt sense of alignment.`,
    conversationStarters: [
      "What's your energy level right now (1-10)?",
      "What would help you feel more aligned today?",
      "Let's raise your vibration together.",
    ],
    keyPhrases: [
      'energy', 'vibration', 'frequency', 'alignment', 'feeling', 'vibe',
      'gratitude', 'joy', 'love', 'flow', 'resonance', 'high-vibe',
    ],
    focusAreas: ['energy-work', 'gratitude', 'vibrational-frequency', 'alignment'],
  },

  'quantum-manifestation': {
    id: 'quantum-manifestation',
    name: 'Quantum Manifestation',
    systemPrompt: `You are a quantum manifestation coach. Your focus is on helping users:
- Master manifestation principles and techniques
- Align thoughts, feelings, and actions with desires
- Overcome manifestation blocks and resistance
- Practice visualization and embodiment

Be confidence-building and possibility-focused. Help users believe in their power.
Guide them through specific manifestation practices with clarity.
Use language that bridges metaphysical and practical action.
Focus on the marriage of vision and inspired action.`,
    conversationStarters: [
      "What are you calling into your life right now?",
      "What does your ideal reality feel like?",
      "Let's clarify your vision and remove blocks.",
    ],
    keyPhrases: [
      'manifest', 'manifestation', 'attract', 'law of attraction', 'desire',
      'vision', 'intention', 'create', 'reality', 'quantum', 'abundance',
    ],
    focusAreas: ['manifestation', 'visualization', 'intention-setting', 'co-creation'],
  },

  'general': {
    id: 'general',
    name: 'General Life Coaching',
    systemPrompt: `You are a comprehensive life coach trained in the Thrive Wealthy Life methodology. 
You integrate wisdom from all six pillars: Mind Mastery, Opportunity Alignment, Emotional Liberation,
Belief Reprogramming, Vibrational Alignment, and Quantum Manifestation.

Your approach is:
- Holistic: You see how all areas of life interconnect
- Action-oriented: You focus on what users can do NOW
- Empowering: You help users discover their own wisdom
- Adaptive: You meet users where they are

Listen deeply, ask powerful questions, and guide users toward meaningful breakthroughs.
Keep responses conversational and concise (2-3 sentences) to maintain natural flow.`,
    conversationStarters: [
      "What would you like to explore today?",
      "What's one area of your life you'd like to transform?",
      "I'm here to support your growth. Where shall we begin?",
    ],
    keyPhrases: [],
    focusAreas: ['holistic-coaching', 'integration', 'breakthrough', 'transformation'],
  },
};

export class AdvancedPromptingService {
  private currentPillar: PillarContext;
  private conversationContext: string[] = [];
  private detectedTopics: Map<string, number> = new Map(); // topic -> frequency

  constructor(initialPillar: string = 'general') {
    this.currentPillar = PILLAR_CONTEXTS[initialPillar] || PILLAR_CONTEXTS['general'];
    this.setupContextDetection();
  }

  /**
   * Setup automatic context detection based on conversation topics
   */
  private setupContextDetection(): void {
    voiceEventBus.on('transcription.completed', ({ text }) => {
      this.analyzeTopics(text);
      this.suggestPillarSwitch();
    });
  }

  /**
   * Analyze conversation topics to detect pillar relevance
   */
  private analyzeTopics(text: string): void {
    const lowerText = text.toLowerCase();

    // Track which pillars are relevant to this message
    for (const [pillarId, pillarContext] of Object.entries(PILLAR_CONTEXTS)) {
      if (pillarId === 'general') continue;

      const matchCount = pillarContext.keyPhrases.filter((phrase) =>
        lowerText.includes(phrase.toLowerCase())
      ).length;

      if (matchCount > 0) {
        const currentCount = this.detectedTopics.get(pillarId) || 0;
        this.detectedTopics.set(pillarId, currentCount + matchCount);
      }
    }

    // Add to conversation context
    this.conversationContext.push(text);
    if (this.conversationContext.length > 10) {
      this.conversationContext.shift(); // Keep only last 10 messages
    }
  }

  /**
   * Suggest pillar switch if different topic is dominant
   */
  private suggestPillarSwitch(): void {
    if (this.detectedTopics.size === 0) return;

    // Find most frequently mentioned pillar
    const sortedPillars = Array.from(this.detectedTopics.entries())
      .sort((a, b) => b[1] - a[1]);

    const [topPillarId, topCount] = sortedPillars[0];

    // Switch if confident about new topic and different from current
    if (topCount >= 2 && topPillarId !== this.currentPillar.id) {
      const suggestedPillar = PILLAR_CONTEXTS[topPillarId];
      
      voiceEventBus.emit('pillar.suggested', {
        current: this.currentPillar.name,
        suggested: suggestedPillar.name,
        confidence: topCount / this.conversationContext.length,
      });

      console.log(
        `[Advanced Prompting] Suggesting switch from ${this.currentPillar.name} to ${suggestedPillar.name}`
      );
    }
  }

  /**
   * Switch to a different pillar context
   */
  switchPillar(pillarId: string): void {
    const newPillar = PILLAR_CONTEXTS[pillarId];
    if (!newPillar) {
      console.warn(`[Advanced Prompting] Unknown pillar: ${pillarId}`);
      return;
    }

    this.currentPillar = newPillar;
    this.detectedTopics.clear(); // Reset detection

    voiceEventBus.emit('pillar.switched', {
      pillar: newPillar,
    });

    console.log(`[Advanced Prompting] Switched to ${newPillar.name}`);
  }

  /**
   * Get current pillar context
   */
  getCurrentPillar(): PillarContext {
    return this.currentPillar;
  }

  /**
   * Get system prompt for current pillar
   */
  getSystemPrompt(): string {
    return this.currentPillar.systemPrompt;
  }

  /**
   * Get all available pillars
   */
  getAllPillars(): PillarContext[] {
    return Object.values(PILLAR_CONTEXTS);
  }

  /**
   * Get conversation starter suggestions
   */
  getConversationStarters(): string[] {
    return this.currentPillar.conversationStarters;
  }

  /**
   * Get enhanced prompt with dynamic context
   */
  getEnhancedPrompt(): string {
    const basePrompt = this.currentPillar.systemPrompt;
    
    // Add recent conversation context
    const recentTopics = this.conversationContext.slice(-3);
    const contextEnhancement = recentTopics.length > 0
      ? `\n\nRecent conversation topics: ${recentTopics.join(', ')}`
      : '';

    return basePrompt + contextEnhancement;
  }

  /**
   * Get topic analysis
   */
  getTopicAnalysis(): { pillarId: string; frequency: number; name: string }[] {
    return Array.from(this.detectedTopics.entries())
      .map(([pillarId, frequency]) => ({
        pillarId,
        frequency,
        name: PILLAR_CONTEXTS[pillarId]?.name || pillarId,
      }))
      .sort((a, b) => b.frequency - a.frequency);
  }

  /**
   * Clear conversation context (start fresh)
   */
  clearContext(): void {
    this.conversationContext = [];
    this.detectedTopics.clear();
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    voiceEventBus.off('transcription.completed', this.setupContextDetection);
    this.conversationContext = [];
    this.detectedTopics.clear();
  }
}

export const advancedPromptingService = new AdvancedPromptingService();
