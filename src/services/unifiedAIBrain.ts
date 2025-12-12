import { supabase } from "@/integrations/supabase/client";
import { openAiService, ChatMessage, UserContext } from "./openAiService";
import { pillarAgentService } from "./pillarAgentService";
import { getCourseContextForPillar, buildGroundingSystemPrompt } from "./aiGroundingService";
import { masterAgentService } from "./masterAgentService";
import { tokenLimitService, estimateTokenCount, calculateMessageTokens } from "./tokenLimitService";
import { meditationRecommenderService, type UserNeed } from "./meditationRecommenderService";

/**
 * Voice Mode Mapping - Routes AI tasks to appropriate voice contexts
 */
const TASK_TO_VOICE_MODE: Record<CoachingTask, string> = {
  // CONVERSATION MODE - Quick, responsive, natural dialogue
  'general_chat': 'conversation',
  'course_question': 'conversation',
  'pillar_guidance': 'conversation',
  'practice_recommendation': 'conversation',
  
  // COACHING MODE - Encouraging, motivating, supportive
  'affirmation': 'coaching',
  'innercise': 'coaching',
  'wealth_alignment': 'coaching',
  'journaling': 'coaching',
  
  // MEDITATION MODE - Slow, calm, soothing, spacious
  'meditation': 'meditation',
  'breathing_exercise': 'meditation',
  'visualization': 'meditation'
};

/**
 * UNIFIED AI BRAIN FOR TWL AI COACHING
 * 
 * Single intelligent core that handles ALL coaching tasks through one endpoint.
 * Features:
 * - Automatic task detection and routing
 * - Shared memory layer across all interactions
 * - Context-aware responses with course grounding
 * - Specialized handlers for each coaching domain
 * - Persistent conversation history
 * - 🎯 NEW: Exercise completion detection and follow-up prompts
 */

export type CoachingTask = 
  | "meditation"
  | "affirmation"
  | "journaling"
  | "innercise"
  | "pillar_guidance"
  | "wealth_alignment"
  | "visualization"
  | "general_chat"
  | "course_question"
  | "practice_recommendation"
  | "breathing_exercise";

export interface TaskDetectionResult {
  task: CoachingTask;
  confidence: number;
  pillarSlug?: string;
  requiresGrounding: boolean;
  reasoning: string;
}

export interface MemoryContext {
  userId: string;
  sessionId: string;
  conversationHistory: ChatMessage[];
  userProfile?: {
    name: string;
    primaryFocus?: string;
    goals?: string[];
    currentStreak?: number;
    recentPractices?: string[];
    preferences?: Record<string, unknown>;
  };
  pillarContext?: {
    pillarId: string;
    pillarName: string;
    pillarSlug: string;
    agentConfig?: any;
  };
  taskHistory: {
    task: CoachingTask;
    timestamp: string;
    success: boolean;
  }[];
  // 🎯 NEW: Exercise state tracking
  currentExercise?: {
    type: CoachingTask;
    startedAt: string;
    isComplete: boolean;
    awaitingFollowUp: boolean;
  };
  // 🎯 NEW: Meditation selection state
  awaitingMeditationChoice?: {
    availableMeditations: Array<{
      id: string;
      title: string;
      duration: string;
      category: string;
      imageUrl?: string | null;
    }>;
    timestamp: string;
    awaitingMoodResponse?: boolean;
  };
}

export interface AIBrainResponse {
  message: string;
  task: CoachingTask;
  confidence: number;
  sources?: string[];
  suggestedActions?: string[];
  nextSteps?: string[];
  metadata?: Record<string, unknown>;
  // 🎯 NEW: UI actions for visual components
  uiAction?: {
    type: 'show_meditation_picker' | 'play_meditation' | 'close_picker';
    payload?: any;
  };
}

class UnifiedAIBrain {
  private memoryCache: Map<string, MemoryContext> = new Map();
  
  // 🎯 NEW: Track voice context to prevent thrashing
  private lastVoiceContext: string = 'conversation';
  private voiceContextConfirmCount: number = 0;

  // 🎯 NEW: Exercise completion keywords
  private exerciseCompletionKeywords = [
    "that's it", "we're done", "exercise complete", "practice complete",
    "well done", "great job", "you did it", "completed", "finished",
    "take a moment", "how do you feel", "how was that"
  ];

  /**
   * MAIN ENTRY POINT: Intelligent routing and response generation
   */
  async processMessage(
    message: string,
    userId: string,
    options?: {
      sessionId?: string;
      pillarSlug?: string;
      forceTask?: CoachingTask;
      temperature?: number;
      useStreaming?: boolean;
      onChunk?: (chunk: string) => void;
      onTaskDetected?: (task: CoachingTask, confidence: number) => void;
      onExerciseComplete?: (exerciseType: CoachingTask) => void; // 🎯 NEW callback
      onVoiceContextChange?: (context: string) => void; // 🎯 NEW callback
      language?: 'en' | 'fr' | 'es' | 'ar';
    }
  ): Promise<AIBrainResponse> {
    try {
      // 1. Load or create memory context
      const memoryContext = await this.getMemoryContext(userId, options?.sessionId, options?.pillarSlug);

      // 🔒 TOKEN LIMIT CHECK - Before processing
      const userProfile = memoryContext.userProfile;
      const userPlan = (userProfile?.preferences as any)?.plan || 'free';
      const userRole = (userProfile?.preferences as any)?.role || '';
      
      // Estimate tokens for this request (input + expected output)
      const inputTokens = estimateTokenCount(message);
      const conversationTokens = calculateMessageTokens(memoryContext.conversationHistory);
      const estimatedResponseTokens = 2000; // Average response size
      const totalEstimatedTokens = inputTokens + conversationTokens + estimatedResponseTokens;
      
      console.log(`[AIBrain] Token check: ${totalEstimatedTokens} tokens estimated for user plan: ${userPlan}`);
      
      const tokenCheck = await tokenLimitService.canUseTokens(
        userId,
        totalEstimatedTokens,
        userPlan,
        userRole
      );
      
      if (!tokenCheck.allowed) {
        console.warn(`[AIBrain] Token limit exceeded for user ${userId}: ${tokenCheck.reason}`);
        
        // Return helpful error message based on language
        const limitMessages = {
          en: `⚠️ ${tokenCheck.reason}\n\nUpgrade to Premium for 5x more tokens and unlimited access to all features!`,
          fr: `⚠️ ${tokenCheck.reason}\n\nPassez à Premium pour 5x plus de jetons et un accès illimité à toutes les fonctionnalités !`,
          es: `⚠️ ${tokenCheck.reason}\n\n¡Actualiza a Premium para 5x más tokens y acceso ilimitado a todas las funciones!`,
          ar: `⚠️ ${tokenCheck.reason}\n\nقم بالترقية إلى Premium للحصول على 5 أضعاف الرموز والوصول غير المحدود إلى جميع الميزات!`
        };
        
        return {
          message: limitMessages[options?.language || 'en'] || limitMessages.en,
          task: "general_chat",
          confidence: 1.0,
          metadata: {
            tokenLimitExceeded: true,
            usage: tokenCheck.usage,
            reason: tokenCheck.reason
          }
        };
      }

      // 2. Detect task type (or use forced task)
      const taskDetection = options?.forceTask 
        ? { task: options.forceTask, confidence: 1.0, requiresGrounding: false, reasoning: "Forced task" }
        : await this.detectTask(message, memoryContext);

      console.log(`[AIBrain] Task detected: ${taskDetection.task} (confidence: ${taskDetection.confidence})`);

      // 🎯 NEW: Auto-switch voice context based on task
      const voiceContext = this.mapTaskToVoiceMode(taskDetection.task);
      const shouldSwitch = this.shouldSwitchVoiceContext(voiceContext);
      
      if (shouldSwitch && options?.onVoiceContextChange) {
        console.log(`[AIBrain] 🎙️ Switching voice context: ${this.lastVoiceContext} → ${voiceContext}`);
        options.onVoiceContextChange(voiceContext);
        this.lastVoiceContext = voiceContext;
        this.voiceContextConfirmCount = 1;
      } else if (voiceContext === this.lastVoiceContext) {
        this.voiceContextConfirmCount++;
      }

      // 🎯 NEW: Track exercise start
      const isExerciseTask = this.isExerciseTask(taskDetection.task);
      if (isExerciseTask && !memoryContext.currentExercise) {
        memoryContext.currentExercise = {
          type: taskDetection.task,
          startedAt: new Date().toISOString(),
          isComplete: false,
          awaitingFollowUp: false
        };
        console.log(`[AIBrain] 🎯 Started exercise: ${taskDetection.task}`);
      }

      // Notify via callback if provided
      if (options?.onTaskDetected) {
        options.onTaskDetected(taskDetection.task, taskDetection.confidence);
      }

      // 3. Route to specialized handler
      const response = await this.routeToHandler(
        message,
        memoryContext,
        taskDetection,
        {
          temperature: options?.temperature,
          useStreaming: options?.useStreaming,
          onChunk: options?.onChunk,
          language: options?.language
        }
      );

      // 🎯 NEW: Detect exercise completion and add follow-up prompt
      if (memoryContext.currentExercise && !memoryContext.currentExercise.isComplete) {
        const isComplete = this.detectExerciseCompletion(response.message);
        if (isComplete) {
          memoryContext.currentExercise.isComplete = true;
          memoryContext.currentExercise.awaitingFollowUp = true;
          console.log(`[AIBrain] ✅ Exercise complete: ${memoryContext.currentExercise.type}`);
          
          // 🎯 CRITICAL FIX: Only notify completion AFTER full response is done
          // Not during streaming chunks
          if (options?.onExerciseComplete) {
            // Delay notification slightly to ensure TTS has started
            setTimeout(() => {
              if (options?.onExerciseComplete) {
                options.onExerciseComplete(memoryContext.currentExercise!.type);
              }
            }, 1000); // Wait 1 second after text completes
          }
          
          // Add follow-up prompt to response
          const followUpPrompt = this.generateFollowUpPrompt(
            memoryContext.currentExercise.type,
            options?.language || 'en'
          );
          response.message += `\n\n${followUpPrompt}`;
          response.suggestedActions = ["Another exercise", "Continue daily program", "Explore more practices"];
        }
      }

      // 🎯 NEW: Handle follow-up responses
      if (memoryContext.currentExercise?.awaitingFollowUp) {
        const userWantsMore = this.detectUserWantsMore(message);
        const userWantsToContinue = this.detectUserWantsToContinue(message);
        
        if (userWantsToContinue) {
          memoryContext.currentExercise = undefined; // Clear exercise state
          response.message = this.generateCongratulationsMessage(options?.language || 'en');
          response.suggestedActions = ["Go to daily program", "Check my progress", "Set new goal"];
          response.metadata = {
            ...response.metadata,
            redirectToDailyProgram: true
          };
        } else if (userWantsMore) {
          memoryContext.currentExercise = undefined; // Clear to start new exercise
        }
      }

      // 4. Update memory with interaction
      await this.updateMemory(memoryContext, message, response.message, taskDetection.task);

      // 🔒 TOKEN USAGE TRACKING - After successful response
      const actualTokensUsed = inputTokens + estimateTokenCount(response.message);
      console.log(`[AIBrain] Tracking token usage: ${actualTokensUsed} tokens`);
      
      await tokenLimitService.incrementUsage(userId, actualTokensUsed).catch(err => {
        console.error('[AIBrain] Failed to track token usage:', err);
        // Don't fail the request if tracking fails
      });

      // 5. Log interaction
      await this.logInteraction(userId, message, response, taskDetection);

      return response;
    } catch (error) {
      console.error("[AIBrain] Error processing message:", error);
      return {
        message: "I'm experiencing technical difficulties. Please try again in a moment.",
        task: "general_chat",
        confidence: 0,
        metadata: { error: error instanceof Error ? error.message : "Unknown error" }
      };
    }
  }

  // 🎯 NEW: Check if task is an exercise type
  private isExerciseTask(task: CoachingTask): boolean {
    return [
      "meditation",
      "affirmation",
      "visualization",
      "breathing_exercise",
      "innercise"
    ].includes(task);
  }

  // 🎯 NEW: Detect if AI response indicates exercise completion
  private detectExerciseCompletion(aiResponse: string): boolean {
    const lowerResponse = aiResponse.toLowerCase();
    return this.exerciseCompletionKeywords.some(keyword => 
      lowerResponse.includes(keyword)
    );
  }

  // 🎯 NEW: Generate follow-up prompt after exercise
  private generateFollowUpPrompt(exerciseType: CoachingTask, language: 'en' | 'fr' | 'es' | 'ar'): string {
    const prompts = {
      en: {
        meditation: "How do you feel after that meditation? 🧘‍♀️",
        affirmation: "How did that affirmation resonate with you? ✨",
        visualization: "How was that visualization experience? 🌟",
        breathing_exercise: "How do you feel after the breathing exercise? 🌬️",
        innercise: "How was that innercise for you? 💪",
        default: "How did that feel? 💫"
      },
      fr: {
        meditation: "Comment vous sentez-vous après cette méditation ? 🧘‍♀️",
        affirmation: "Cette affirmation a-t-elle résonné en vous ? ✨",
        visualization: "Comment s'est passée cette visualisation ? 🌟",
        breathing_exercise: "Comment vous sentez-vous après cet exercice de respiration ? 🌬️",
        innercise: "Comment s'est passé cet innercise ? 💪",
        default: "Comment vous sentez-vous ? 💫"
      },
      es: {
        meditation: "¿Cómo te sientes después de esa meditación? 🧘‍♀️",
        affirmation: "¿Cómo resonó esa afirmación contigo? ✨",
        visualization: "¿Cómo fue esa experiencia de visualización? 🌟",
        breathing_exercise: "¿Cómo te sientes después del ejercicio de respiración? 🌬️",
        innercise: "¿Cómo fue ese innercise para ti? 💪",
        default: "¿Cómo te sentiste? 💫"
      },
      ar: {
        meditation: "كيف تشعر بعد هذا التأمل؟ 🧘‍♀️",
        affirmation: "كيف كان صدى هذا التأكيد معك؟ ✨",
        visualization: "كيف كانت تجربة التصور هذه؟ 🌟",
        breathing_exercise: "كيف تشعر بعد تمرين التنفس؟ 🌬️",
        innercise: "كيف كان هذا الـ innercise بالنسبة لك؟ 💪",
        default: "كيف كان شعورك؟ 💫"
      }
    };

    const langPrompts = prompts[language] || prompts.en;
    return langPrompts[exerciseType as keyof typeof langPrompts] || langPrompts.default;
  }

  // 🎯 NEW: Detect if user wants more exercises - look for positive feedback + continuation intent
  private detectUserWantsMore(message: string): boolean {
    const lowerMessage = message.toLowerCase();
    const moreKeywords = [
      "another", "more", "again", "one more", "repeat",
      "encore", "más", "otra vez", "مرة أخرى", "المزيد"
    ];
    return moreKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  // 🎯 NEW: Detect if user wants to continue to daily program
  private detectUserWantsToContinue(message: string): boolean {
    const lowerMessage = message.toLowerCase();
    const continueKeywords = [
      "continue", "daily program", "move on", "next", "done", "finished",
      "continuer", "programme", "seguir", "programa", "siguiente", "استمر", "البرنامج"
    ];
    return continueKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  // 🎯 NEW: Generate congratulations message with daily program redirect
  private generateCongratulationsMessage(language: 'en' | 'fr' | 'es' | 'ar'): string {
    const messages = {
      en: "🎉 Amazing work today! You're building incredible momentum. Let's keep that energy going with your daily program! 💪✨",
      fr: "🎉 Excellent travail aujourd'hui ! Vous construisez un élan incroyable. Continuons avec votre programme quotidien ! 💪✨",
      es: "🎉 ¡Increíble trabajo hoy! Estás construyendo un impulso increíble. ¡Sigamos con tu programa diario! 💪✨",
      ar: "🎉 عمل رائع اليوم! أنت تبني زخمًا لا يصدق. دعنا نحافظ على هذه الطاقة مع برنامجك اليومي! 💪✨"
    };
    return messages[language] || messages.en;
  }

  /**
   * TASK DETECTION: Intelligent routing based on message content and context
   */
  private async detectTask(
    message: string,
    memoryContext: MemoryContext
  ): Promise<TaskDetectionResult> {
    const lower = message.toLowerCase();
    const words = lower.split(/\s+/);

    // Check for explicit task keywords with improved patterns
    const taskPatterns: Record<CoachingTask, RegExp[]> = {
      meditation: [
        /\b(meditat|mindful|breath|calm|center|ground|present)\w*\b/i,
        /\b(meditation|meditate|breathing exercise)\b/i,
        /\b(guide me through|lead me|take me through).*\b(meditation|breathing|calming)\b/i
      ],
      affirmation: [
        /\b(affirm|affirmation|mantra|declaration|statement)\w*\b/i,
        /\b(positive thinking|self-talk|belief)\b/i,
        /\b(share|give me|create).*\b(affirmation|mantra)\b/i,
        /\b(powerful|daily) (affirmation|statement)\b/i
      ],
      journaling: [
        /\b(journal|write|reflect|diary|entry|record)\w*\b/i,
        /\b(thoughts|feelings|experience|insights?)\b/i
      ],
      innercise: [
        /\b(innercise|exercise|practice|technique|tool)\w*\b/i,
        /\b(mental training|brain training)\b/i
      ],
      pillar_guidance: [
        /\b(pillar|program|course|curriculum|lesson)\w*\b/i,
        /\b(master\s+your\s+mind|align\s+with\s+opportunity)\b/i
      ],
      wealth_alignment: [
        /\b(wealth|money|abundance|prosperity|financial)\w*\b/i,
        /\b(attract|manifest|align)\b/i
      ],
      visualization: [
        /\b(visualiz|imagine|picture|see yourself|envision)\w*\b/i,
        /\b(mental imagery|vision)\b/i,
        /\b(guide me through|lead me|create).*\b(visualization|vision)\b/i,
        /\b(vivid|clear) (visualization|picture|image)\b/i
      ],
      course_question: [
        /\b(what is|explain|teach|lesson|according to)\b/i,
        /\b(in (the|this) (program|course|curriculum))\b/i
      ],
      practice_recommendation: [
        /\b(recommend|suggest|what should|give me|show me)\b/i,
        /\b(practice|exercise|technique)\b/i
      ],
      breathing_exercise: [
        /\b(breath|breathe|breathing)\w*\b/i,
        /box breathing|4-7-8/i,
        /\b(breathing|breath) (exercise|practice|technique)\b/i
      ],
      general_chat: []
    };

    // Score each task
    const scores: Record<CoachingTask, number> = {
      meditation: 0,
      affirmation: 0,
      journaling: 0,
      innercise: 0,
      pillar_guidance: 0,
      wealth_alignment: 0,
      visualization: 0,
      course_question: 0,
      practice_recommendation: 0,
      breathing_exercise: 0,
      general_chat: 0
    };

    for (const [task, patterns] of Object.entries(taskPatterns)) {
      for (const pattern of patterns) {
        if (pattern.test(lower)) {
          scores[task as CoachingTask] += 1;
        }
      }
    }

    // 🎯 BOOST scores for meditation-related tasks to ensure they activate meditation mode
    if (scores.meditation > 0) scores.meditation += 0.5;
    if (scores.affirmation > 0) scores.affirmation += 0.5;
    if (scores.visualization > 0) scores.visualization += 0.5;
    if (scores.breathing_exercise > 0) scores.breathing_exercise += 0.5;

    // Boost score if pillar context is active
    if (memoryContext.pillarContext) {
      scores.pillar_guidance += 0.5;
      scores.course_question += 0.5;
    }

    // Boost based on recent task history
    const recentTasks = memoryContext.taskHistory.slice(-3);
    for (const historyItem of recentTasks) {
      scores[historyItem.task] += 0.3;
    }

    // Find highest scoring task
    const entries = Object.entries(scores) as [CoachingTask, number][];
    entries.sort((a, b) => b[1] - a[1]);
    const [topTask, topScore] = entries[0];

    // Determine if grounding is needed
    const requiresGrounding = 
      topTask === "course_question" ||
      topTask === "pillar_guidance" ||
      (topScore > 0 && memoryContext.pillarContext !== undefined);

    const reasoning = `Detected "${topTask}" with score ${topScore.toFixed(2)}. ${
      requiresGrounding ? "Course grounding enabled." : "Using general coaching."
    }`;

    console.log(`[AIBrain] Task detection: ${topTask} (score: ${topScore.toFixed(2)}, confidence: ${Math.min(topScore / 2, 1.0).toFixed(2)})`);

    return {
      task: topTask === "general_chat" && topScore === 0 ? "general_chat" : topTask,
      confidence: Math.min(topScore / 2, 1.0),
      pillarSlug: memoryContext.pillarContext?.pillarSlug,
      requiresGrounding,
      reasoning
    };
  }

  /**
   * ROUTING: Direct to specialized handler based on task type
   */
  private async routeToHandler(
    message: string,
    memoryContext: MemoryContext,
    taskDetection: TaskDetectionResult,
    options?: {
      temperature?: number;
      useStreaming?: boolean;
      onChunk?: (chunk: string) => void;
      language?: 'en' | 'fr' | 'es' | 'ar';
    }
  ): Promise<AIBrainResponse> {
    const { task, pillarSlug, requiresGrounding } = taskDetection;

    // Handle practice recommendation directly
    if (task === "practice_recommendation") {
      console.log("[AIBrain] Handling practice recommendation...");
      const { practiceContentService } = await import("./practiceContentService");
      const recommendedPractice = await practiceContentService.getRecommendedPractice(
        memoryContext.userId,
        memoryContext.pillarContext?.pillarId
      );

      if (recommendedPractice) {
        let responseMessage = `Based on your focus, I recommend this practice: **${recommendedPractice.title}**.`;
        if (recommendedPractice.description) {
          responseMessage += `\n\n${recommendedPractice.description}`;
        }
        return {
          message: responseMessage,
          task,
          confidence: 1.0,
          suggestedActions: ["Start this practice", "Tell me more about it", "Suggest something else"],
          nextSteps: ["Try the recommended practice", "Explore other practices in this pillar"],
          metadata: {
            recommendedPracticeId: recommendedPractice.id,
            recommendedPracticeTitle: recommendedPractice.title,
            recommendedPracticeType: recommendedPractice.category
          },
        };
      }
    }

    // 🎯 NEW: Enhanced meditation handling with smart recommendations
    if (task === "meditation") {
      console.log("[AIBrain] 🧘 Handling meditation request...");
      
      // Build recommendation context
      const timeOfDay = meditationRecommenderService.getCurrentTimeOfDay();
      
      const recommendationContext = {
        userId: memoryContext.userId,
        currentMood: memoryContext.userProfile?.recentPractices?.[0], // Latest mood if available
        conversationHistory: memoryContext.conversationHistory.map(m => m.content),
        timeOfDay,
        explicitNeed: this.detectExplicitNeed(message)
      };
      
      console.log("[AIBrain] 🎯 Recommendation context:", {
        timeOfDay,
        explicitNeed: recommendationContext.explicitNeed,
        hasMood: !!recommendationContext.currentMood,
        language: options?.language || 'en'
      });
      
      try {
        // Get smart recommendations
        const recommendations = await meditationRecommenderService.getRecommendations(
          recommendationContext
        );
        
        console.log("[AIBrain] ✅ Recommendations received:", {
          needsMoreInfo: recommendations.needsMoreInfo,
          count: recommendations.recommendedMeditations.length,
          reasoning: recommendations.reasoning,
          useLiveMeditation: recommendations.useLiveMeditation
        });
        
        // Check if we need more info from user
        if (recommendations.needsMoreInfo) {
          console.log("[AIBrain] ❓ Asking user for more information");
          
          // Mark that we're awaiting mood/need response
          memoryContext.awaitingMeditationChoice = {
            availableMeditations: [],
            timestamp: new Date().toISOString(),
            awaitingMoodResponse: true
          };
          
          return {
            message: recommendations.questionToAsk!,
            task: 'meditation',
            confidence: 1.0,
            metadata: {
              action: 'awaiting_mood_info',
              context: recommendationContext
            }
          };
        }
        
        // 🎯 NEW: Handle live meditation fallback
        if (recommendations.useLiveMeditation) {
          console.log("[AIBrain] 🎤 Using live OpenAI-generated meditation");
          
          // Build context-aware meditation prompt
          const need = recommendations.detectedNeed || 'relaxation';
          const languageMap = {
            'en': 'English',
            'fr': 'French',
            'es': 'Spanish',
            'ar': 'Arabic'
          };
          const userLang = languageMap[options?.language || 'en'];
          
          const meditationPrompt = `You are a calming meditation guide. Create a ${timeOfDay} meditation for ${need}.

**Context:**
- Time: ${timeOfDay}
- User need: ${need}
- Language: ${userLang}

**Instructions:**
1. Start with a gentle welcome (20-30 words)
2. Guide breathing (3-5 breath cycles with counts)
3. Progressive body relaxation (head to toes, 60-80 words)
4. Visualization related to ${need} (80-100 words)
5. Affirmations (3-4 positive statements)
6. Gentle closing with gratitude (20-30 words)

**Style:**
- Speak slowly and calmly
- Use soothing, peaceful language
- Include natural pauses (use "..." for 2-3 second pauses)
- Keep total length ~300-400 words (about 3-5 minutes when spoken slowly)
- Write in ${userLang}

Begin now with: "Welcome, let's take a moment together..."`;

          // Generate live meditation using OpenAI
          let meditationScript = '';
          
          if (options?.useStreaming && options?.onChunk) {
            // Stream the meditation for real-time TTS
            console.log("[AIBrain] 🌊 Streaming live meditation...");
            
            await openAiService.sendMessageStream(
              meditationPrompt,
              userContext,
              [], // No history for meditation generation
              (chunk) => {
                meditationScript += chunk;
                if (options?.onChunk) {
                  options.onChunk(chunk);
                }
              },
              {
                temperature: 0.7,
                customPrompt: "You are a professional meditation guide. Speak slowly, calmly, and with intention."
              }
            );
            
            console.log("[AIBrain] ✅ Live meditation streaming complete");
          } else {
            // Non-streaming fallback
            console.log("[AIBrain] 📝 Generating live meditation (non-streaming)...");
            
            const response = await openAiService.sendMessage(
              meditationPrompt,
              userContext,
              [],
              {
                temperature: 0.7,
                customPrompt: "You are a professional meditation guide. Speak slowly, calmly, and with intention."
              }
            );
            
            meditationScript = response.message;
          }
          
          // Save the generated meditation for future reference
          try {
            await supabase.from('generated_meditations').insert({
              user_id: memoryContext.userId,
              need_type: need,
              time_of_day: timeOfDay,
              script: meditationScript,
              language: options?.language || 'en',
              generated_at: new Date().toISOString()
            });
          } catch (saveError) {
            console.warn("[AIBrain] Failed to save generated meditation:", saveError);
            // Don't fail the request if save fails
          }
          
          return {
            message: meditationScript,
            task: 'meditation',
            confidence: 1.0,
            metadata: {
              liveMeditation: true,
              need,
              timeOfDay,
              generatedAt: new Date().toISOString()
            }
          };
        }
        
        // We have recommendations - show picker
        console.log("[AIBrain] 🎨 Showing meditation picker with", recommendations.recommendedMeditations.length, "options");
        
        // Save to context for voice selection
        memoryContext.awaitingMeditationChoice = {
          availableMeditations: recommendations.recommendedMeditations.map(m => ({
            id: m.id,
            title: m.title,
            duration: m.duration,
            category: m.category,
            imageUrl: m.image_url
          })),
          timestamp: new Date().toISOString()
        };
        
        console.log("[AIBrain] 📦 Creating response with uiAction...");
        
        const response = {
          message: `${recommendations.reasoning}\n\nHere are some meditations I've chosen for you. Take a look, or tell me which one you'd like.`,
          task: 'meditation' as const,
          confidence: 1.0,
          uiAction: {
            type: 'show_meditation_picker' as const,
            payload: {
              meditations: recommendations.recommendedMeditations,
              reasoning: recommendations.reasoning,
              detectedNeed: recommendations.detectedNeed
            }
          },
          metadata: {
            action: 'show_meditation_picker',
            detectedNeed: recommendations.detectedNeed,
            timeOfDay
          }
        };
        
        console.log("[AIBrain] ✅ Response created with uiAction:", {
          hasUIAction: !!response.uiAction,
          actionType: response.uiAction?.type,
          meditationCount: response.uiAction?.payload?.meditations?.length
        });
        
        return response;
      } catch (error) {
        console.error("[AIBrain] ❌ Meditation recommendation error:", error);
        
        // 🎯 EMERGENCY FALLBACK: Simple breathing exercise
        const emergencyMeditation = `I'd love to guide you through a simple meditation right now.

Let's begin with your breath...

Close your eyes if you're comfortable... Take a deep breath in through your nose for 4 counts... 1... 2... 3... 4...

Hold for 4... 1... 2... 3... 4...

And breathe out slowly through your mouth for 6... 1... 2... 3... 4... 5... 6...

Let's do that two more times together... 

Breathe in... 2... 3... 4... Hold... 2... 3... 4... Out... 2... 3... 4... 5... 6...

One more time... In... 2... 3... 4... Hold... 2... 3... 4... Out... 2... 3... 4... 5... 6...

Beautiful. Notice how you feel right now. Your breath is always here for you, a calm anchor whenever you need it.

Take your time returning to your day. 🙏`;

        return {
          message: emergencyMeditation,
          task: 'meditation',
          confidence: 0.8,
          metadata: {
            emergencyFallback: true,
            error: error instanceof Error ? error.message : 'Unknown error'
          }
        };
      }
    }

    // Build user context
    const userContext: UserContext = {
      userId: memoryContext.userId,
      userName: memoryContext.userProfile?.name || "there",
      primaryFocus: memoryContext.userProfile?.primaryFocus,
      goals: memoryContext.userProfile?.goals,
      currentStreak: memoryContext.userProfile?.currentStreak,
      coachingTone: (memoryContext.userProfile?.preferences as any)?.coachingTone
    };

    // Get conversation history
    const conversationHistory = memoryContext.conversationHistory;

    let systemPrompt = "";
    let groundingSources: string[] = [];

    // Task-specific prompt construction with optional grounding
    if (requiresGrounding && pillarSlug) {
      // Use pillar-specific agent with course grounding
      const groundingResult = await getCourseContextForPillar(pillarSlug, message, {
        maxLessons: 6,
        enforceGrounding: task === "course_question"
      });

      if (groundingResult.shouldUseGrounding && groundingResult.contextText) {
        const pillarName = memoryContext.pillarContext?.pillarName || "Unknown Pillar";
        systemPrompt = buildGroundingSystemPrompt(
          pillarName,
          groundingResult.contextText,
          groundingResult.sources,
          { allowGeneralCoaching: true }
        );
        groundingSources = groundingResult.sources.map(s => 
          [s.pillar, s.course, s.module, s.lesson].filter(Boolean).join(" → ")
        );
      } else {
        // Fallback to pillar agent without grounding
        const agentConfig = await pillarAgentService.getAgentForPillar(
          memoryContext.pillarContext?.pillarId || pillarSlug
        );
        if (agentConfig) {
          // 🌍 CRITICAL FIX: Pass user's language to generate responses in their language
          systemPrompt = await pillarAgentService.buildGroundedSystemPrompt(
            agentConfig,
            userContext.userName,
            memoryContext.pillarContext?.pillarId || "",
            options?.language || 'en' // ✅ FIXED: Now passing language!
          );
        }
      }
    }

    // Task-specific enhancements
    const taskEnhancements: Record<CoachingTask, string> = {
      meditation: "\n\nFocus on providing a calming, centering meditation practice. Include breathing instructions and guidance for relaxation.",
      affirmation: "\n\nProvide powerful, personalized affirmations. Make them present-tense, positive, and emotionally resonant.",
      journaling: "\n\nOffer thoughtful journaling prompts that encourage deep reflection and self-discovery.",
      innercise: "\n\nGuide them through a specific mental exercise or technique. Be clear and step-by-step.",
      pillar_guidance: "\n\nReference specific pillar concepts and practices. Connect their journey to program principles.",
      wealth_alignment: "\n\nFocus on abundance mindset, financial beliefs, and attracting prosperity. Be empowering and practical.",
      visualization: "\n\nCreate a vivid, immersive visualization experience. Use sensory details and guide them through the process.",
      course_question: "\n\nAnswer based on course content. Cite specific lessons or modules when relevant.",
      practice_recommendation: "\n\nSuggest specific practices from the content library. Match recommendations to their needs and context.",
      breathing_exercise: "\n\nGuide the user through a calming breathing exercise. Be specific about inhale, hold, and exhale counts.",
      general_chat: ""
    };

    if (!systemPrompt) {
      // Use master agent configuration or default
      const masterSections = await masterAgentService.getMasterAgentSections();
      if (masterSections.length > 0) {
        systemPrompt = masterAgentService.buildSystemPrompt(
          masterSections,
          userContext.userName,
          taskEnhancements[task]
        );
      } else {
        systemPrompt = masterAgentService.getDefaultPrompt(
          userContext.userName,
          taskEnhancements[task]
        );
      }
      
      // 🌍 CRITICAL FIX: Add language instruction for ALL languages (not just non-English)
      const languageInstructions = {
        'en': '\n\n**CRITICAL: Respond in English. All your messages must be in English.**',
        'fr': '\n\n**CRITICAL: Réponds en français. Tous tes messages doivent être en français.**',
        'es': '\n\n**CRITICAL: Responde en español. Todos tus mensajes deben estar en español.**',
        'ar': '\n\n**CRITICAL: الرد باللغة العربية. يجب أن تكون جميع رسائلك باللغة العربية.**'
      };
      const userLang = options?.language || 'en';
      systemPrompt += languageInstructions[userLang];
    } else {
      systemPrompt += taskEnhancements[task];
    }

    // Call OpenAI with streaming if requested
    let aiResponse: string;
    
    if (options?.useStreaming && options?.onChunk) {
      console.log("[AIBrain] 🌊 Starting streaming response...");
      console.log("[AIBrain] Stream config:", {
        hasOnChunk: !!options.onChunk,
        temperature: options.temperature,
        systemPromptLength: systemPrompt.length,
        language: options.language || 'en'
      });
      
      aiResponse = "";
      let chunkCount = 0;
      
      try {
        console.log("[AIBrain] Calling openAiService.sendMessageStream...");
        
        await openAiService.sendMessageStream(
          message,
          userContext,
          conversationHistory,
          (chunk) => {
            chunkCount++;
            aiResponse += chunk;
            
            if (chunkCount <= 5 || chunkCount % 10 === 0) {
              console.log(`[AIBrain] 🔊 Received chunk ${chunkCount}: "${chunk.substring(0, 30)}..."`);
            }
            
            if (options?.onChunk) {
              options.onChunk(chunk);
            }
          },
          {
            temperature: options?.temperature,
            customPrompt: systemPrompt
          }
        );
        
        console.log(`[AIBrain] ✅ Streaming complete: ${chunkCount} chunks, ${aiResponse.length} chars total`);
        
        // If no chunks received, this is an error
        if (chunkCount === 0 || !aiResponse.trim()) {
          console.error("[AIBrain] ❌ No chunks received during streaming!");
          throw new Error("No response chunks received from streaming");
        }
        
      } catch (streamError) {
        console.error("[AIBrain] ❌ Streaming failed:", streamError);
        console.log("[AIBrain] 🔄 Falling back to non-streaminging...");
        
        // Fallback to non-streaming
        try {
          const response = await openAiService.sendMessage(
            message,
            userContext,
            conversationHistory,
            {
              temperature: options?.temperature,
              customPrompt: systemPrompt
            }
          );
          aiResponse = response.message;
          
          console.log("[AIBrain] ✅ Non-streaming fallback successful:", aiResponse.length, "chars");
          
          // Send as single chunk to maintain consistency
          if (options?.onChunk && aiResponse) {
            console.log("[AIBrain] Sending fallback response as single chunk");
            options.onChunk(aiResponse);
          }
        } catch (fallbackError) {
          console.error("[AIBrain] ❌ Non-streaming fallback also failed:", fallbackError);
          throw fallbackError;
        }
      }
    } else {
      console.log("[AIBrain] 📝 Using non-streaminging response...");
      const response = await openAiService.sendMessage(
        message,
        userContext,
        conversationHistory,
        {
          temperature: options?.temperature,
          customPrompt: systemPrompt
        }
      );
      aiResponse = response.message;
      console.log("[AIBrain] ✅ Non-streaming response received:", aiResponse.length, "chars");
    }

    // Generate suggested actions based on task
    const suggestedActions = this.generateSuggestedActions(task, memoryContext);
    const nextSteps = this.generateNextSteps(task, memoryContext);

    return {
      message: aiResponse,
      task,
      confidence: taskDetection.confidence,
      sources: groundingSources.length > 0 ? groundingSources : undefined,
      suggestedActions,
      nextSteps,
      metadata: {
        pillarSlug,
        requiresGrounding,
        reasoning: taskDetection.reasoning
      }
    };
  }

  /**
   * Detect explicit need from user message
   */
  private detectExplicitNeed(message: string): UserNeed {
    const lower = message.toLowerCase();
    
    // Check for explicit need keywords
    if (lower.includes('stress') || lower.includes('stressed')) return 'stress-relief';
    if (lower.includes('anxiety') || lower.includes('anxious') || lower.includes('nervous')) return 'anxiety';
    if (lower.includes('confidence') || lower.includes('self-doubt') || lower.includes('insecure')) return 'confidence';
    if (lower.includes('self-love') || lower.includes('love myself') || lower.includes('self-worth')) return 'self-love';
    if (lower.includes('heal') || lower.includes('healing') || lower.includes('pain')) return 'healing';
    if (lower.includes('sleep') || lower.includes('rest') || lower.includes('insomnia')) return 'sleep';
    if (lower.includes('energy') || lower.includes('energize') || lower.includes('tired')) return 'energy';
    if (lower.includes('focus') || lower.includes('concentrate') || lower.includes('distract')) return 'focus';
    if (lower.includes('relax') || lower.includes('calm') || lower.includes('unwind')) return 'relaxation';
    if (lower.includes('grief') || lower.includes('loss') || lower.includes('mourn')) return 'grief';
    if (lower.includes('forgive') || lower.includes('resentment') || lower.includes('grudge')) return 'forgiveness';
    if (lower.includes('grateful') || lower.includes('gratitude') || lower.includes('thankful')) return 'gratitude';
    if (lower.includes('motivate') || lower.includes('motivation') || lower.includes('inspire')) return 'motivation';
    
    return 'general';
  }

  /**
   * MEMORY MANAGEMENT: Load and persist conversation context
   */
  private async getMemoryContext(
    userId: string,
    sessionId?: string,
    pillarSlug?: string
  ): Promise<MemoryContext> {
    const cacheKey = `${userId}-${sessionId || "default"}`;

    // Check cache first
    if (this.memoryCache.has(cacheKey)) {
      const cached = this.memoryCache.get(cacheKey)!;
      // Update pillar context if provided
      if (pillarSlug && (!cached.pillarContext || cached.pillarContext.pillarSlug !== pillarSlug)) {
        cached.pillarContext = await this.loadPillarContext(pillarSlug);
      }
      return cached;
    }

    // Load from database
    const [userProfile, conversationHistory, taskHistory, pillarContext] = await Promise.all([
      this.loadUserProfile(userId),
      this.loadConversationHistory(userId, sessionId),
      this.loadTaskHistory(userId),
      pillarSlug ? this.loadPillarContext(pillarSlug) : Promise.resolve(undefined)
    ]);

    const memoryContext: MemoryContext = {
      userId,
      sessionId: sessionId || `session-${Date.now()}`,
      conversationHistory,
      userProfile,
      pillarContext,
      taskHistory
    };

    // Cache for quick access
    this.memoryCache.set(cacheKey, memoryContext);

    return memoryContext;
  }

  private async loadUserProfile(userId: string) {
    try {
      // Use profileService for consistent profile loading
      const profile = await import("./profileService").then(m => m.profileService.getProfile(userId));
      
      if (!profile) {
        console.log("[AIBrain] No profile found for user:", userId);
        return undefined;
      }

      // Load user goals and preferences
      const { data: goalsData } = await supabase
        .from("user_goals")
        .select("goals, coaching_tone, primary_focus_pillar_id")
        .eq("user_id", userId)
        .maybeSingle();

      // Load progress data
      const { data: progressData } = await supabase
        .from("user_progress")
        .select("streak_count, total_sessions, last_session_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // Get pillar name if primary focus is set
      let primaryFocusPillarName;
      if (goalsData?.primary_focus_pillar_id) {
        const { data: pillar } = await supabase
          .from("pillars")
          .select("name, slug")
          .eq("id", goalsData.primary_focus_pillar_id)
          .maybeSingle();
        primaryFocusPillarName = pillar?.name;
      }

      // Load recent practices for context
      const { data: recentPractices } = await supabase
        .from("ai_coaching_sessions")
        .select("metadata")
        .eq("user_id", userId)
        .order("session_date", { ascending: false })
        .limit(5);

      const recentPracticeTypes = recentPractices
        ?.map(s => (s.metadata as any)?.task)
        .filter(Boolean) || [];

      return {
        name: profile.full_name || "there",
        primaryFocus: primaryFocusPillarName || undefined,
        goals: Array.isArray(goalsData?.goals) ? goalsData.goals : undefined,
        currentStreak: progressData?.streak_count || 0,
        recentPractices: recentPracticeTypes,
        preferences: {
          coachingTone: goalsData?.coaching_tone,
          plan: profile.plan,
          role: profile.role,
          isAdmin: profile.role === "admin" || profile.role === "owner",
          // Safely extract preferences from metadata
          ...(profile.metadata && typeof profile.metadata === "object" 
            ? (profile.metadata as any).preferences || {}
            : {}
          )
        }
      };
    } catch (error) {
      console.error("[AIBrain] Error loading user profile:", error);
      return undefined;
    }
  }

  private async loadConversationHistory(
    userId: string,
    sessionId?: string
  ): Promise<ChatMessage[]> {
    try {
      const query = supabase
        .from("ai_coaching_sessions")
        .select("user_message, ai_response, session_date")
        .eq("user_id", userId)
        .order("session_date", { ascending: false })
        .limit(20);

      if (sessionId) {
        query.eq("metadata->>sessionId", sessionId);
      }

      const { data } = await query;

      const conversations: ChatMessage[] = [];
      data?.reverse().forEach((session) => {
        conversations.push(
          {
            role: "user",
            content: session.user_message || "",
            timestamp: session.session_date || new Date().toISOString()
          },
          {
            role: "assistant",
            content: session.ai_response || "",
            timestamp: session.session_date || new Date().toISOString()
          }
        );
      });

      return conversations.slice(-10);
    } catch (error) {
      console.error("[AIBrain] Error loading conversation history:", error);
      return [];
    }
  }

  private async loadTaskHistory(userId: string) {
    try {
      const { data } = await supabase
        .from("ai_coaching_sessions")
        .select("metadata, session_date")
        .eq("user_id", userId)
        .order("session_date", { ascending: false })
        .limit(10);

      return (data || [])
        .filter(d => (d.metadata as any)?.task)
        .map(d => ({
          task: (d.metadata as any).task as CoachingTask,
          timestamp: d.session_date || new Date().toISOString(),
          success: true
        }));
    } catch (error) {
      console.error("[AIBrain] Error loading task history:", error);
      return [];
    }
  }

  private async loadPillarContext(pillarSlug: string) {
    try {
      const { data: pillar } = await supabase
        .from("pillars")
        .select("id, name, slug")
        .eq("slug", pillarSlug)
        .single();

      if (!pillar) return undefined;

      const agentConfig = await pillarAgentService.getAgentForPillar(pillar.id);

      return {
        pillarId: pillar.id,
        pillarName: pillar.name || pillar.slug,
        pillarSlug: pillar.slug,
        agentConfig
      };
    } catch (error) {
      console.error("[AIBrain] Error loading pillar context:", error);
      return undefined;
    }
  }

  private async updateMemory(
    memoryContext: MemoryContext,
    userMessage: string,
    aiResponse: string,
    task: CoachingTask
  ) {
    // Update conversation history
    memoryContext.conversationHistory.push(
      {
        role: "user",
        content: userMessage,
        timestamp: new Date().toISOString()
      },
      {
        role: "assistant",
        content: aiResponse,
        timestamp: new Date().toISOString()
      }
    );

    // Keep only last 10 exchanges
    if (memoryContext.conversationHistory.length > 20) {
      memoryContext.conversationHistory = memoryContext.conversationHistory.slice(-20);
    }

    // Update task history
    memoryContext.taskHistory.push({
      task,
      timestamp: new Date().toISOString(),
      success: true
    });

    // Keep only last 10 tasks
    if (memoryContext.taskHistory.length > 10) {
      memoryContext.taskHistory = memoryContext.taskHistory.slice(-10);
    }

    // Update cache
    const cacheKey = `${memoryContext.userId}-${memoryContext.sessionId}`;
    this.memoryCache.set(cacheKey, memoryContext);
  }

  private async logInteraction(
    userId: string,
    userMessage: string,
    response: AIBrainResponse,
    taskDetection: TaskDetectionResult
  ) {
    try {
      await supabase.from("ai_coaching_sessions").insert({
        user_id: userId,
        user_message: userMessage,
        ai_response: response.message,
        session_date: new Date().toISOString(),
        metadata: {
          task: taskDetection.task,
          confidence: taskDetection.confidence,
          requiresGrounding: taskDetection.requiresGrounding,
          reasoning: taskDetection.reasoning,
          sources: response.sources,
          pillarSlug: taskDetection.pillarSlug
        }
      });
    } catch (error) {
      console.error("[AIBrain] Error logging interaction:", error);
    }
  }

  private generateSuggestedActions(
    task: CoachingTask,
    memoryContext: MemoryContext
  ): string[] {
    const actionMap: Record<CoachingTask, string[]> = {
      meditation: ["Start a 5-minute meditation", "Try breathing exercise", "Practice mindfulness"],
      affirmation: ["Create daily affirmations", "Record voice affirmation", "Share affirmation"],
      journaling: ["Start journal entry", "Review past entries", "Set journaling goal"],
      innercise: ["Try new innercise", "Review innercise library", "Track progress"],
      pillar_guidance: ["Explore pillar content", "Take next lesson", "Review progress"],
      wealth_alignment: ["Set financial goal", "Practice abundance meditation", "Review wealth beliefs"],
      visualization: ["Start visualization", "Create vision board", "Record visualization"],
      course_question: ["Continue learning", "Take quiz", "Practice lesson"],
      practice_recommendation: ["Start recommended practice", "Save to favorites", "Schedule practice"],
      breathing_exercise: ["Start 2-minute exercise", "Learn box breathing", "Calm my anxiety"],
      general_chat: ["Explore practices", "Set daily goal", "Check progress"]
    };

    return actionMap[task] || actionMap.general_chat;
  }

  private generateNextSteps(
    task: CoachingTask,
    memoryContext: MemoryContext
  ): string[] {
    const steps = [
      "Continue the conversation",
      "Try a related practice",
      "Review your progress"
    ];

    if (memoryContext.pillarContext) {
      steps.push(`Explore ${memoryContext.pillarContext.pillarName} content`);
    }

    if (memoryContext.userProfile?.currentStreak && memoryContext.userProfile.currentStreak > 0) {
      steps.push("Maintain your streak!");
    }

    return steps;
  }

  /**
   * Map AI task to voice mode
   */
  private mapTaskToVoiceMode(task: CoachingTask): string {
    return TASK_TO_VOICE_MODE[task] || 'conversation';
  }

  /**
   * Determine if voice context should switch (with hysteresis to prevent thrashing)
   */
  private shouldSwitchVoiceContext(newContext: string): boolean {
    // Always allow first context switch
    if (this.voiceContextConfirmCount === 0) {
      return true;
    }
    
    // If context is different, require 2 consecutive messages to confirm
    if (newContext !== this.lastVoiceContext) {
      if (this.voiceContextConfirmCount >= 2) {
        this.voiceContextConfirmCount = 0;
        return true;
      }
      return false;
    }
    
    // Same context, no switch needed
    return false;
  }

  /**
   * Get current voice context (for debugging/monitoring)
   */
  getCurrentVoiceContext(): string {
    return this.lastVoiceContext;
  }

  /**
   * Clear memory cache for user (useful after logout or session end)
   */
  clearMemoryCache(userId: string, sessionId?: string) {
    if (sessionId) {
      this.memoryCache.delete(`${userId}-${sessionId}`);
    } else {
      // Clear all sessions for user
      for (const key of this.memoryCache.keys()) {
        if (key.startsWith(userId)) {
          this.memoryCache.delete(key);
        }
      }
    }
  }

  /**
   * Get memory statistics for monitoring
   */
  getMemoryStats() {
    return {
      cachedSessions: this.memoryCache.size,
      cacheKeys: Array.from(this.memoryCache.keys())
    };
  }
}

// Export singleton instance
export const unifiedAIBrain = new UnifiedAIBrain();