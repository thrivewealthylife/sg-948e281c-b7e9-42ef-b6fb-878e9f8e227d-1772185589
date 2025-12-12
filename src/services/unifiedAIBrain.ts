import { supabase } from "@/integrations/supabase/client";
import { openAiService, ChatMessage, UserContext } from "./openAiService";
import { tokenLimitService, estimateTokenCount, calculateMessageTokens } from "./tokenLimitService";
import { meditationRecommenderService, type UserNeed } from "./meditationRecommenderService";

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
  requiresConfirmation?: boolean; // 🎯 NEW: Flag when we should ask before acting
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
    agentConfig?: unknown;
  };
  taskHistory: {
    task: CoachingTask;
    timestamp: string;
    success: boolean;
  }[];
  currentExercise?: {
    type: CoachingTask;
    startedAt: string;
    isComplete: boolean;
    awaitingFollowUp: boolean;
  };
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
  // 🎯 NEW: Track when we've asked for practice confirmation
  awaitingPracticeConfirmation?: {
    suggestedTask: CoachingTask;
    timestamp: string;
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
  uiAction?: {
    type: "show_meditation_picker" | "play_meditation" | "close_picker";
    payload?: unknown;
  };
}

const TASK_TO_VOICE_MODE: Record<CoachingTask, string> = {
  general_chat: "conversation",
  course_question: "conversation",
  pillar_guidance: "conversation",
  practice_recommendation: "conversation",
  affirmation: "coaching",
  innercise: "coaching",
  wealth_alignment: "coaching",
  journaling: "coaching",
  meditation: "meditation",
  breathing_exercise: "meditation",
  visualization: "meditation",
};

class UnifiedAIBrain {
  private memoryCache: Map<string, MemoryContext> = new Map();
  private lastVoiceContext = "conversation";
  private voiceContextConfirmCount = 0;

  private exerciseCompletionKeywords: string[] = [
    "that's it",
    "we're done",
    "exercise complete",
    "practice complete",
    "well done",
    "great job",
    "you did it",
    "completed",
    "finished",
    "take a moment",
    "how do you feel",
    "how was that",
  ];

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
      onExerciseComplete?: (exerciseType: CoachingTask) => void;
      onVoiceContextChange?: (context: string) => void;
      language?: "en" | "fr" | "es" | "ar";
    }
  ): Promise<AIBrainResponse> {
    try {
      const memoryContext = await this.getMemoryContext(
        userId,
        options?.sessionId,
        options?.pillarSlug
      );

      const userProfile = memoryContext.userProfile;
      const userPlan =
        (userProfile?.preferences as Record<string, unknown> | undefined)?.["plan"] ?? "free";
      const userRole =
        (userProfile?.preferences as Record<string, unknown> | undefined)?.["role"] ?? "";

      const inputTokens = estimateTokenCount(message);
      const conversationTokens = calculateMessageTokens(memoryContext.conversationHistory);
      const estimatedResponseTokens = 2000;
      const totalEstimatedTokens = inputTokens + conversationTokens + estimatedResponseTokens;

      console.log(
        `[AIBrain] Token check: ${totalEstimatedTokens} tokens estimated for user plan: ${String(
          userPlan
        )}`
      );

      const tokenCheck = await tokenLimitService.canUseTokens(
        userId,
        totalEstimatedTokens,
        String(userPlan),
        String(userRole)
      );
      if (!tokenCheck.allowed) {
        console.warn(
          `[AIBrain] Token limit exceeded for user ${userId}: ${tokenCheck.reason}`
        );
        const limitMessages: Record<"en" | "fr" | "es" | "ar", string> = {
          en: `⚠️ ${tokenCheck.reason}\n\nUpgrade to Premium for 5x more tokens and unlimited access to all features!`,
          fr: `⚠️ ${tokenCheck.reason}\n\nPassez à Premium pour 5x plus de jetons et un accès illimité à toutes les fonctionnalités !`,
          es: `⚠️ ${tokenCheck.reason}\n\n¡Actualiza a Premium para 5x más tokens y acceso ilimitado a todas las funciones!`,
          ar: `⚠️ ${tokenCheck.reason}\n\nقم بالترقية إلى Premium للحصول على 5 أضعاف الرموز والوصول غير المحدود إلى جميع الميزات!`,
        };
        const lang = options?.language ?? "en";
        return {
          message: limitMessages[lang] ?? limitMessages.en,
          task: "general_chat",
          confidence: 1,
          metadata: {
            tokenLimitExceeded: true,
            usage: tokenCheck.usage,
            reason: tokenCheck.reason,
          },
        };
      }

      // 🎯 NEW: Check if we're waiting for practice confirmation
      if (memoryContext.awaitingPracticeConfirmation) {
        const confirmation = this.detectUserConfirmation(message);
        
        if (confirmation === 'yes') {
          console.log('[AIBrain] ✅ User confirmed practice - routing to handler');
          const confirmedTask = memoryContext.awaitingPracticeConfirmation.suggestedTask;
          memoryContext.awaitingPracticeConfirmation = undefined;
          
          // Force route to confirmed task
          // We create a new options object to avoid mutating the parameter directly if it was readonly
          // and to ensure forceTask is applied.
          const newOptions = { ...options, forceTask: confirmedTask };
          return this.executeTask(message, memoryContext, newOptions, userId, inputTokens, tokenCheck);
        } else if (confirmation === 'no') {
          console.log('[AIBrain] ❌ User declined practice - staying conversational');
          memoryContext.awaitingPracticeConfirmation = undefined;
          
          // Stay in general chat
          const response = await this.routeToHandler(message, memoryContext, {
            task: 'general_chat',
            confidence: 1,
            requiresGrounding: false,
            reasoning: 'User declined practice suggestion'
          }, options);
          
          await this.updateMemory(memoryContext, message, response.message, 'general_chat');
          await this.logInteraction(userId, message, response, { 
            task: 'general_chat', 
            confidence: 1, 
            requiresGrounding: false, 
            reasoning: 'User declined practice' 
          });
          
          return response;
        }
        // If unclear response, let it continue to normal flow (detectTask will likely classify as general_chat or verify again)
      }

      return this.executeTask(message, memoryContext, options, userId, inputTokens, tokenCheck);

    } catch (error: unknown) {
      console.error("[AIBrain] Error processing message:", error);
      return {
        message: "I'm experiencing technical difficulties. Please try again in a moment.",
        task: "general_chat",
        confidence: 0,
        metadata: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      };
    }
  }

  // Refactored execution logic to be reused by the confirmation flow
  private async executeTask(
    message: string,
    memoryContext: MemoryContext,
    options: {
      sessionId?: string;
      pillarSlug?: string;
      forceTask?: CoachingTask;
      temperature?: number;
      useStreaming?: boolean;
      onChunk?: (chunk: string) => void;
      onTaskDetected?: (task: CoachingTask, confidence: number) => void;
      onExerciseComplete?: (exerciseType: CoachingTask) => void;
      onVoiceContextChange?: (context: string) => void;
      language?: "en" | "fr" | "es" | "ar";
    } | undefined,
    userId: string,
    inputTokens: number,
    tokenCheck: any // Token check result
  ): Promise<AIBrainResponse> {

    let taskDetection: TaskDetectionResult;

    // Check if task is forced (e.g., after confirmation)
    if (options?.forceTask) {
      taskDetection = {
        task: options.forceTask,
        confidence: 1,
        requiresGrounding: false,
        reasoning: "Forced task",
        requiresConfirmation: false
      };
    } else {
      // Otherwise detect normally
      taskDetection = await this.detectTask(message, memoryContext);
    }

    console.log(
      `[AIBrain] Task detected: ${taskDetection.task} (confidence: ${taskDetection.confidence})`
    );

    // 🎯 NEW: If interest detected but not confirmed, ask for confirmation
    if (taskDetection.requiresConfirmation && !memoryContext.awaitingPracticeConfirmation) {
      console.log('[AIBrain] 🤔 Interest detected - asking for confirmation');
      
      memoryContext.awaitingPracticeConfirmation = {
        suggestedTask: taskDetection.task,
        timestamp: new Date().toISOString()
      };
      
      const confirmationMessage = this.generateConfirmationQuestion(
        taskDetection.task,
        options?.language ?? 'en'
      );
      
      await this.updateMemory(memoryContext, message, confirmationMessage, 'general_chat');
      await this.logInteraction(userId, message, { 
        message: confirmationMessage, 
        task: 'general_chat', 
        confidence: 1 
      }, taskDetection);
      
      return {
        message: confirmationMessage,
        task: 'general_chat',
        confidence: 1,
        metadata: {
          awaitingConfirmation: true,
          suggestedTask: taskDetection.task
        }
      };
    }

    const voiceContext = this.mapTaskToVoiceMode(taskDetection.task);
    const shouldSwitch = this.shouldSwitchVoiceContext(voiceContext);

    if (shouldSwitch && options && options.onVoiceContextChange) {
      console.log(
        `[AIBrain] Switching voice context: ${this.lastVoiceContext} → ${voiceContext}`
      );
      options.onVoiceContextChange(voiceContext);
      this.lastVoiceContext = voiceContext;
      this.voiceContextConfirmCount = 1;
    } else if (voiceContext === this.lastVoiceContext) {
      this.voiceContextConfirmCount += 1;
    }

    const isExerciseTask = this.isExerciseTask(taskDetection.task);
    if (isExerciseTask && !memoryContext.currentExercise) {
      memoryContext.currentExercise = {
        type: taskDetection.task,
        startedAt: new Date().toISOString(),
        isComplete: false,
        awaitingFollowUp: false,
      };
      console.log(`[AIBrain] Started exercise: ${taskDetection.task}`);
    }

    if (options?.onTaskDetected) {
      options.onTaskDetected(taskDetection.task, taskDetection.confidence);
    }

    const response = await this.routeToHandler(message, memoryContext, taskDetection, {
      temperature: options?.temperature,
      useStreaming: options?.useStreaming,
      onChunk: options?.onChunk,
      language: options?.language,
    });

    if (memoryContext.currentExercise && !memoryContext.currentExercise.isComplete) {
      const isComplete = this.detectExerciseCompletion(response.message);
      if (isComplete) {
        memoryContext.currentExercise.isComplete = true;
        memoryContext.currentExercise.awaitingFollowUp = true;
        console.log(
          `[AIBrain] Exercise complete: ${memoryContext.currentExercise.type}`
        );

        // Capture callback to satisfy TypeScript strict checks in closure
        const onExerciseComplete = options?.onExerciseComplete;
        if (onExerciseComplete) {
          setTimeout(() => {
            onExerciseComplete(memoryContext.currentExercise!.type);
          }, 1000);
        }

        const followUpPrompt = this.generateFollowUpPrompt(
          memoryContext.currentExercise.type,
          options?.language ?? "en"
        );
        response.message = `${response.message}\n\n${followUpPrompt}`;
        response.suggestedActions = [
          "Another exercise",
          "Continue daily program",
          "Explore more practices",
        ];
      }
    }

    if (memoryContext.currentExercise?.awaitingFollowUp) {
      const userWantsMore = this.detectUserWantsMore(message);
      const userWantsToContinue = this.detectUserWantsToContinue(message);

      if (userWantsToContinue) {
        memoryContext.currentExercise = undefined;
        response.message = this.generateCongratulationsMessage(options?.language ?? "en");
        response.suggestedActions = [
          "Go to daily program",
          "Check my progress",
          "Set new goal",
        ];
        response.metadata = {
          ...response.metadata,
          redirectToDailyProgram: true,
        };
      } else if (userWantsMore) {
        memoryContext.currentExercise = undefined;
      }
    }

    await this.updateMemory(memoryContext, message, response.message, taskDetection.task);

    const actualTokensUsed = inputTokens + estimateTokenCount(response.message);
    console.log(`[AIBrain] Tracking token usage: ${actualTokensUsed} tokens`);

    tokenLimitService.incrementUsage(userId, actualTokensUsed).catch((err: unknown) => {
      console.error("[AIBrain] Failed to track token usage:", err);
    });

    await this.logInteraction(userId, message, response, taskDetection);

    return response;
  }

  private isExerciseTask(task: CoachingTask): boolean {
    return ["meditation", "affirmation", "visualization", "breathing_exercise", "innercise"].includes(
      task
    );
  }

  private detectExerciseCompletion(aiResponse: string): boolean {
    const lowerResponse = aiResponse.toLowerCase();
    return this.exerciseCompletionKeywords.some((keyword) => lowerResponse.includes(keyword));
  }

  private generateFollowUpPrompt(
    exerciseType: CoachingTask,
    language: "en" | "fr" | "es" | "ar"
  ): string {
    const prompts: Record<
      "en" | "fr" | "es" | "ar",
      Record<string, string>
    > = {
      en: {
        meditation: "How do you feel after that meditation? 🧘‍♀️",
        affirmation: "How did that affirmation resonate with you? ✨",
        visualization: "How was that visualization experience? 🌟",
        breathing_exercise: "How do you feel after the breathing exercise? 🌬️",
        innercise: "How was that innercise for you? 💪",
        default: "How did that feel? 💫",
      },
      fr: {
        meditation: "Comment vous sentez-vous après cette méditation ? 🧘‍♀️",
        affirmation: "Cette affirmation a-t-elle résonné en vous ? ✨",
        visualization: "Comment s'est passée cette visualisation ? 🌟",
        breathing_exercise:
          "Comment vous sentez-vous après cet exercice de respiration ? 🌬️",
        innercise: "Comment s'est passé cet innercise pour vous ? 💪",
        default: "Comment vous sentez-vous ? 💫",
      },
      es: {
        meditation: "¿Cómo te sientes después de esa meditación? 🧘‍♀️",
        affirmation: "¿Cómo resonó esa afirmación contigo? ✨",
        visualization: "¿Cómo fue esa experiencia de visualización? 🌟",
        breathing_exercise:
          "¿Cómo te sientes después del ejercicio de respiración? 🌬️",
        innercise: "¿Cómo fue ese innercise para ti? 💪",
        default: "¿Cómo te sentiste? 💫",
      },
      ar: {
        meditation: "كيف تشعر بعد هذا التأمل؟ 🧘‍♀️",
        affirmation: "كيف كان صدى هذا التأكيد معك؟ ✨",
        visualization: "كيف كانت تجربة التصور هذه؟ 🌟",
        breathing_exercise: "كيف تشعر بعد تمرين التنفس؟ 🌬️",
        innercise: "كيف كان هذا الـ innercise بالنسبة لك؟ 💪",
        default: "كيف كان شعورك؟ 💫",
      },
    };

    const langPrompts = prompts[language] ?? prompts.en;
    return langPrompts[exerciseType] ?? langPrompts.default;
  }

  private detectUserWantsMore(message: string): boolean {
    const lowerMessage = message.toLowerCase();
    const moreKeywords = [
      "another",
      "more",
      "again",
      "one more",
      "repeat",
      "encore",
      "más",
      "otra vez",
      "مرة أخرى",
      "المزيد",
    ];
    return moreKeywords.some((keyword) => lowerMessage.includes(keyword));
  }

  private detectUserWantsToContinue(message: string): boolean {
    const lowerMessage = message.toLowerCase();
    const continueKeywords = [
      "continue",
      "daily program",
      "move on",
      "next",
      "done",
      "finished",
      "continuer",
      "programme",
      "seguir",
      "programa",
      "siguiente",
      "استمر",
      "البرنامج",
    ];
    return continueKeywords.some((keyword) => lowerMessage.includes(keyword));
  }

  private generateCongratulationsMessage(language: "en" | "fr" | "es" | "ar"): string {
    const messages: Record<"en" | "fr" | "es" | "ar", string> = {
      en: "🎉 Amazing work today! You're building incredible momentum. Let's keep that energy going with your daily program! 💪✨",
      fr: "🎉 Travail incroyable aujourd'hui ! Vous construisez un élan incroyable. Continuons avec votre programme quotidien ! 💪✨",
      es: "🎉 ¡Increíble trabajo hoy! Estás construyendo un impulso increíble. ¡Sigamos con tu programa diario! 💪✨",
      ar: "🎉 عمل رائع اليوم! أنت تبني زخمًا لا يصدق. دعنا نحافظ على هذه الطاقة مع برنامجك اليومي! 💪✨",
    };
    return messages[language] ?? messages.en;
  }

  private async detectTask(
    message: string,
    memoryContext: MemoryContext
  ): Promise<TaskDetectionResult> {
    const lower = message.toLowerCase();

    // ✅ STEP 1: Detect greetings and casual conversation FIRST
    const greetingPatterns = [
      /^(hi|hey|hello|good morning|good afternoon|good evening|sup|yo)\s*[!.]?$/i,
      /^(hi|hey|hello)\s+(there|coach|ai|assistant)/i,
      /^(how are you|what's up|how's it going)/i
    ];
    
    const isGreeting = greetingPatterns.some(pattern => pattern.test(message.trim()));
    if (isGreeting) {
      console.log('[AIBrain] 👋 Greeting detected - keeping conversation natural');
      return {
        task: 'general_chat',
        confidence: 1,
        requiresGrounding: false,
        reasoning: 'Greeting detected - starting natural conversation',
        requiresConfirmation: false
      };
    }

    // ✅ STEP 2: Detect INFORMATIONAL questions (should stay conversational)
    const informationalPatterns = [
      /\b(what is|tell me about|explain|describe|how does)\s+.*\b(meditation|affirmation|visualization|practice)/i,
      /\b(benefits of|why should|is it good|does it help)\s+.*\b(meditation|affirmation|visualization)/i,
      /\b(interested in|curious about|learning about|want to know)\s+.*\b(meditation|affirmation)/i,
    ];
    
    const isInformational = informationalPatterns.some(pattern => pattern.test(message));
    if (isInformational) {
      console.log('[AIBrain] 📚 Informational question - staying conversational');
      return {
        task: 'general_chat',
        confidence: 1,
        requiresGrounding: false,
        reasoning: 'Informational question about practices - discuss without pushing action',
        requiresConfirmation: false
      };
    }

    // ✅ STEP 3: Detect EXPLICIT action requests (clear intent to practice)
    const explicitActionPatterns: Record<CoachingTask, RegExp[]> = {
      meditation: [
        /\b(guide me through|lead me in|start|begin|do)\s+(a|an|some)?\s*(meditation|meditat)/i,
        /\bi (want|need|would like)\s+(a|an|some)?\s*(meditation|to meditate)/i,
        /\b(show me|give me|recommend)\s+.*\bmeditation/i,
        /\bmeditation\s+(for|about|to help with)/i,
        /\b(let's|can we|could you)\s+(do|start|begin)\s+.*\bmeditation/i,
      ],
      affirmation: [
        /\b(give me|share|create|generate|show me)\s+.*\b(affirmation|mantra)/i,
        /\bi (want|need)\s+(an|some)?\s*affirmation/i,
        /\baffirmation\s+(for|about|to help with)/i,
        /\b(powerful|daily|positive)\s+affirmation/i,
      ],
      journaling: [
        /\b(help me|guide me|let's)\s+(journal|write|reflect)/i,
        /\bi (want|need)\s+to\s+(journal|write|reflect)/i,
        /\bjournaling\s+(prompt|exercise|practice)/i,
      ],
      innercise: [
        /\b(guide me through|teach me|show me)\s+.*\binnercise/i,
        /\bi (want|need)\s+(an|some)?\s*innercise/i,
        /\binnercise\s+(for|about|to help with)/i,
      ],
      pillar_guidance: [
        /\btell me about\s+(the|this)?\s*pillar/i,
        /\bwhat is\s+(the|this)?\s*pillar/i,
        /\bexplain\s+(the|this)?\s*pillar/i,
        /\bpillar\s+(guidance|help|information)/i,
      ],
      wealth_alignment: [
        /\b(help me|guide me|teach me)\s+.*\b(wealth|money|abundance|prosperity)/i,
        /\bhow (do i|can i)\s+.*\b(attract|manifest|align)\s+.*\b(wealth|money|abundance)/i,
      ],
      visualization: [
        /\b(guide me through|lead me in|create)\s+.*\bvisualization/i,
        /\bi (want|need)\s+(a|an)?\s*visualization/i,
        /\bvisualization\s+(exercise|practice|for)/i,
      ],
      course_question: [
        /\bwhat (is|does|means?)\s+.*\b(according to|in)\s+(the|this)?\s*(program|course)/i,
        /\bexplain.*\b(from|in)\s+(the|this)?\s*(program|course)/i,
      ],
      practice_recommendation: [
        /\b(what|which)\s+(practice|exercise|technique)\s+(should|would|do you recommend)/i,
        /\b(recommend|suggest)\s+(a|an|some)?\s*(practice|exercise)/i,
        /\bgive me\s+(a|an|some)?\s*(practice|exercise)\s+recommendation/i,
      ],
      breathing_exercise: [
        /\b(guide me through|teach me|show me)\s+.*\b(breathing|breath)/i,
        /\bi (want|need)\s+(a|an)?\s*breathing\s+exercise/i,
        /\bbreathing\s+(exercise|practice|technique)/i,
        /\b(box breathing|4-7-8)/i,
      ],
      general_chat: [],
    };

    // ✅ STEP 4: Detect INTEREST patterns (mentions topic but no clear action)
    const interestPatterns: Record<CoachingTask, RegExp[]> = {
      meditation: [
        /\b(meditation|meditate)\b/i,
        /\b(mindfulness|being present)\b/i,
      ],
      affirmation: [
        /\b(affirmation|positive thinking)\b/i,
      ],
      visualization: [
        /\b(visualization|visualize|imagine)\b/i,
      ],
      journaling: [
        /\b(journal|journaling|write|writing)\b/i,
      ],
      innercise: [
        /\b(innercise\b/i,
      ],
      breathing_exercise: [
        /\b(breathing|breath work|breathe)\b/i,
      ],
      pillar_guidance: [],
      wealth_alignment: [],
      course_question: [],
      practice_recommendation: [],
      breathing_exercise: [],
      general_chat: [],
    };

    // Score explicit actions
    const explicitScores: Record<CoachingTask, number> = {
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
      general_chat: 0,
    };

    // Score interest mentions
    const interestScores: Record<CoachingTask, number> = {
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
      general_chat: 0,
    };

    // Check explicit action patterns
    for (const [task, patterns] of Object.entries(explicitActionPatterns)) {
      for (const pattern of patterns) {
        if (pattern.test(lower)) {
          explicitScores[task as CoachingTask] += 2; // High weight for explicit actions
        }
      }
    }

    // Check interest patterns (only if no explicit action found)
    const hasExplicitAction = Object.values(explicitScores).some(score => score > 0);
    if (!hasExplicitAction) {
      for (const [task, patterns] of Object.entries(interestPatterns)) {
        for (const pattern of patterns) {
          if (pattern.test(lower)) {
            interestScores[task as CoachingTask] += 1; // Lower weight for interest
          }
        }
      }
    }

    // Boost based on context
    if (memoryContext.pillarContext) {
      explicitScores.pillar_guidance += 0.5;
      explicitScores.course_question += 0.5;
    }

    // Boost based on recent task history
    const recentTasks = memoryContext.taskHistory.slice(-3);
    for (const historyItem of recentTasks) {
      explicitScores[historyItem.task] += 0.3;
      interestScores[historyItem.task] += 0.3;
    }

    // Determine result based on explicit actions first
    const explicitEntries = Object.entries(explicitScores) as [CoachingTask, number][];
    explicitEntries.sort((a, b) => b[1] - a[1]);
    const [topExplicitTask, topExplicitScore] = explicitEntries[0];

    // If strong explicit action detected → Route directly
    if (topExplicitScore >= 2.0) {
      const requiresGrounding =
        topExplicitTask === "course_question" ||
        topExplicitTask === "pillar_guidance" ||
        (topExplicitScore > 0 && memoryContext.pillarContext !== undefined);

      const confidence = Math.min(topExplicitScore / 3, 1);

      console.log(
        `[AIBrain] ✅ Explicit action detected: ${topExplicitTask} (score: ${topExplicitScore.toFixed(2)})`
      );

      return {
        task: topExplicitTask,
        confidence,
        pillarSlug: memoryContext.pillarContext?.pillarSlug,
        requiresGrounding,
        reasoning: `Explicit action request for ${topExplicitTask}`,
        requiresConfirmation: false // 🎯 No confirmation needed - clear intent
      };
    }

    // Check interest scores
    const interestEntries = Object.entries(interestScores) as [CoachingTask, number][];
    interestEntries.sort((a, b) => b[1] - a[1]);
    const [topInterestTask, topInterestScore] = interestEntries[0];

    // If interest detected → Ask for confirmation
    if (topInterestScore >= 1.0 && topInterestTask !== 'general_chat') {
      console.log(
        `[AIBrain] 🤔 Interest detected: ${topInterestTask} (score: ${topInterestScore.toFixed(2)}) - will ask for confirmation`
      );

      return {
        task: topInterestTask,
        confidence: topInterestScore / 2,
        requiresGrounding: false,
        reasoning: `Interest in ${topInterestTask} detected - asking for confirmation`,
        requiresConfirmation: true // 🎯 Ask user if they want to practice
      };
    }

    // Default to general chat
    console.log('[AIBrain] 💬 No clear task detected - staying in general chat');
    return {
      task: 'general_chat',
      confidence: 1,
      requiresGrounding: false,
      reasoning: 'No specific task detected - continuing conversation',
      requiresConfirmation: false
    };
  }

  private mapTaskToVoiceMode(task: CoachingTask): string {
    return TASK_TO_VOICE_MODE[task] ?? "conversation";
  }

  private shouldSwitchVoiceContext(newContext: string): boolean {
    if (newContext === this.lastVoiceContext) return false;
    if (this.voiceContextConfirmCount < 2) return false;
    return true;
  }

  private detectExplicitNeed(message: string): UserNeed | undefined {
    const lowerMessage = message.toLowerCase();

    const needPatterns: Record<UserNeed, RegExp[]> = {
      "stress-relief": [/\b(stress|stressed|tension|overwhelmed|pressure)\b/i],
      anxiety: [/\b(anxiety|anxious|worried|panic|nervous)\b/i],
      confidence: [/\b(confident|confidence|courage|bold|self-assured|strength)\b/i],
      "self-love": [/\b(self-love|love myself|accept myself|self worth|self-worth)\b/i],
      healing: [/\b(heal|healing|recover|recovery|trauma|hurt|pain)\b/i],
      sleep: [/\b(sleep|insomnia|bedtime|rest|tired|exhausted)\b/i],
      energy: [/\b(energy|energize|energised|wake up|vitality|boost)\b/i],
      focus: [/\b(focus|concentrate|attention|clarity|distracted)\b/i],
      relaxation: [/\b(relax|calm|unwind|peace|ease|slow down)\b/i],
      grief: [/\b(grief|mourning|loss|lost someone|passed away)\b/i],
      forgiveness: [/\b(forgive|forgiveness|let go|letting go|resentment|grudge)\b/i],
      gratitude: [/\b(grateful|gratitude|thankful|appreciate|blessing|blessings)\b/i],
      motivation: [/\b(motivation|motivated|inspire|inspiration|driven|drive)\b/i],
      general: [/\b(meditation|mindfulness|practice|guided)\b/i],
    };

    for (const [need, patterns] of Object.entries(needPatterns)) {
      for (const pattern of patterns) {
        if (pattern.test(lowerMessage)) {
          return need as UserNeed;
        }
      }
    }

    return undefined;
  }

  private async routeToHandler(
    message: string,
    memoryContext: MemoryContext,
    taskDetection: TaskDetectionResult,
    options?: {
      temperature?: number;
      useStreaming?: boolean;
      onChunk?: (chunk: string) => void;
      language?: "en" | "fr" | "es" | "ar";
    }
  ): Promise<AIBrainResponse> {
    const { task } = taskDetection;

    if (task === "practice_recommendation") {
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
          confidence: 1,
          suggestedActions: ["Start this practice", "Tell me more about it", "Suggest something else"],
          nextSteps: ["Try the recommended practice", "Explore other practices in this pillar"],
          metadata: {
            recommendedPracticeId: recommendedPractice.id,
            recommendedPracticeTitle: recommendedPractice.title,
            recommendedPracticeType: recommendedPractice.category,
          },
        };
      }
    }

    if (task === "meditation") {
      return this.handleMeditation(message, memoryContext, options);
    }

    const userContext: UserContext = {
      userId: memoryContext.userId,
      userName: memoryContext.userProfile?.name ?? "there",
      primaryFocus: memoryContext.userProfile?.primaryFocus,
      goals: memoryContext.userProfile?.goals,
      currentStreak: memoryContext.userProfile?.currentStreak,
      coachingTone: (memoryContext.userProfile?.preferences as Record<string, unknown> | undefined)?.[
        "coachingTone"
      ] as string | undefined,
    };

    const history = memoryContext.conversationHistory;

    const response = await openAiService.sendMessage(
      message,
      userContext,
      history,
      {
        temperature: options?.temperature ?? 0.7,
      }
    );

    return {
      message: response.message,
      task,
      confidence: taskDetection.confidence,
      metadata: {
        raw: response.metadata,
      },
    };
  }

  /**
   * 🎯 NEW: Detect user confirmation (yes/no)
   */
  private detectUserConfirmation(message: string): 'yes' | 'no' | 'unclear' {
    const lower = message.toLowerCase().trim();
    
    // Strong yes patterns
    const yesPatterns = [
      /^(yes|yeah|yep|sure|okay|ok|absolutely|definitely|of course|please|let's do it|sounds good|i'd like that)/i,
      /^(y|ya|yea|oui|si|sí)/i,
    ];
    
    // Strong no patterns  
    const noPatterns = [
      /^(no|nope|nah|not now|maybe later|not really|i'm good|no thanks)/i,
      /^(n|non)/i,
    ];
    
    if (yesPatterns.some(p => p.test(lower))) {
      return 'yes';
    }
    
    if (noPatterns.some(p => p.test(lower))) {
      return 'no';
    }
    
    return 'unclear';
  }

  /**
   * 🎯 NEW: Generate confirmation question for practice
   */
  private generateConfirmationQuestion(
    task: CoachingTask,
    language: 'en' | 'fr' | 'es' | 'ar'
  ): string {
    const questions: Record<'en' | 'fr' | 'es' | 'ar', Record<CoachingTask, string>> = {
      en: {
        meditation: "I see you're interested in meditation! Would you like me to guide you through one now? 🧘‍♀️",
        affirmation: "I'd love to create a powerful affirmation for you! Should we do that now? ✨",
        visualization: "Visualization is a powerful practice! Would you like to try one together? 🌟",
        journaling: "Journaling can bring amazing insights! Would you like a guided journaling session? 📝",
        innercise: "Great idea to practice an innercise! Should I guide you through one? 💪",
        breathing_exercise: "Breathing exercises are so centering! Want to do one together? 🌬️",
        pillar_guidance: "I can share guidance about this pillar. What would you like to know?",
        wealth_alignment: "Wealth alignment is powerful! Should we work on this together?",
        course_question: "I'm here to help! What would you like to know?",
        practice_recommendation: "I can recommend a great practice for you! Should I?",
        general_chat: "How can I support you today?",
      },
      fr: {
        meditation: "Je vois que vous êtes intéressé par la méditation ! Voulez-vous que je vous guide maintenant ? 🧘‍♀️",
        affirmation: "J'aimerais créer une affirmation puissante pour vous ! On le fait maintenant ? ✨",
        visualization: "La visualisation est une pratique puissante ! Voulez-vous essayer une juntos ? 🌟",
        journaling: "Le journaling apporte des insights incroyables ! Voulez-vous une session guidée ? 📝",
        innercise: "Idée excellente de pratiquer un innercise ! Je vous guide ? 💪",
        breathing_exercise: "Les exercices de respiration sont si centrants ! On en fait un ensemble ? 🌬️",
        pillar_guidance: "Je peux partager des conseils sur ce pilier. Que voulez-vous savoir ?",
        wealth_alignment: "L'alignement de richesse est puissant ! Travaillons-nous ensemble ?",
        course_question: "Je suis là pour vous aider ! Que voulez-vous savoir ?",
        practice_recommendation: "Je peux recommander une excellente pratique ! Dois-je ?",
        general_chat: "Comment puis-je apporter du soutien aujourd'hui ?",
      },
      es: {
        meditation: "¡Veo que te interesa la meditación! ¿Quieres que me guíes ahora? 🧘‍♀️",
        affirmation: "¡Me encantaría crear una afirmación poderosa para ti! ¿Lo hacemos ahora? ✨",
        visualization: "¡La visualización es una práctica poderosa! ¿Quieres probar una juntos? 🌟",
        journaling: "¡El journaling trae insights increíbles! ¿Quieres una sesión guiada? 📝",
        innercise: "¡Gran idea practicar un innercise! ¿Me guías? 💪",
        breathing_exercise: "¡Los ejercicios de respiración son tan centrantes! ¿Hacemos uno juntos? 🌬️",
        pillar_guidance: "Puedo compartir orientación sobre este pilar. ¿Qué te gustaría saber?",
        wealth_alignment: "¡La alineación de riqueza es poderosa! ¿Trabajamos juntos?",
        course_question: "¡Estoy aquí para ayudar! ¿Qué te gustaría saber?",
        practice_recommendation: "¡Puedo recomendar una excelente práctica! ¿Debería?",
        general_chat: "¿Cómo puedo apoyarte hoy?",
      },
      ar: {
        meditation: "أرى أنك مهتم بالتأمل! هل تريد أن أرشدك الآن؟ 🧘‍♀️",
        affirmation: "أود أن أنشئ تأكيدًا قويًا لك! هل نفعل ذلك الآن؟ ✨",
        visualization: "التصور ممارسة قوية! هل تريد تجربة واحدة معًا؟ 🌟",
        journaling: "الكتابة تجلب رؤى مذهلة! هل تريد جلسة موجهة؟ 📝",
        innercise: "فكرة رائعة لممارسة innercise! هل أرشدك؟ 💪",
        breathing_exercise: "تمارين التنفس مركزة جدًا! هل نفعل واحدة معًا؟ 🌬️",
        pillar_guidance: "يمكنني مشاركة التوجيه حول هذا الركن. ماذا تريد أن تعرف؟",
        wealth_alignment: "محاذاة الثروة قوية! هل نعمل معًا؟",
        course_question: "أنا هنا للمساعدة! ماذا تريد أن تعرف؟",
        practice_recommendation: "يمكنني التوصية بممارسة رائعة! هل يجب أن أفعل؟",
        general_chat: "كيف يمكنني دعمك اليوم؟",
      },
    };
    
    const langQuestions = questions[language] ?? questions.en;
    return langQuestions[task] ?? langQuestions.general_chat;
  }

  private async handleMeditation(
    message: string,
    memoryContext: MemoryContext,
    options?: {
      temperature?: number;
      useStreaming?: boolean;
      onChunk?: (chunk: string) => void;
      language?: "en" | "fr" | "es" | "ar";
    }
  ): Promise<AIBrainResponse> {
    console.log("[AIBrain] ========== HANDLING MEDITATION REQUEST ==========");
    console.log("[AIBrain] User message:", message);

    const timeOfDay = meditationRecommenderService.getCurrentTimeOfDay();
    const recommendationContext = {
      userId: memoryContext.userId,
      currentMood: memoryContext.userProfile?.recentPractices?.[0],
      conversationHistory: memoryContext.conversationHistory.map((m) => m.content),
      timeOfDay,
      explicitNeed: this.detectExplicitNeed(message),
    };

    console.log("[AIBrain] Recommendation context:", {
      timeOfDay,
      explicitNeed: recommendationContext.explicitNeed,
      hasMood: Boolean(recommendationContext.currentMood),
      language: options?.language ?? "en",
    });

    const userContext: UserContext = {
      userId: memoryContext.userId,
      userName: memoryContext.userProfile?.name ?? "there",
      primaryFocus: memoryContext.userProfile?.primaryFocus,
      goals: memoryContext.userProfile?.goals,
      currentStreak: memoryContext.userProfile?.currentStreak,
      coachingTone: (memoryContext.userProfile?.preferences as Record<string, unknown> | undefined)?.[
        "coachingTone"
      ] as string | undefined,
    };

    try {
      const recommendations = await meditationRecommenderService.getRecommendations(
        recommendationContext
      );

      console.log("[AIBrain] Recommendations received:", {
        needsMoreInfo: recommendations.needsMoreInfo,
        count: recommendations.recommendedMeditations.length,
        reasoning: recommendations.reasoning,
        useLiveMeditation: recommendations.useLiveMeditation,
      });

      // 🎯 FIX: If asking for more info, provide conversational response
      if (recommendations.needsMoreInfo && recommendations.questionToAsk) {
        console.log("[AIBrain] ℹ️ Needs more info from user");
        
        memoryContext.awaitingMeditationChoice = {
          availableMeditations: [],
          timestamp: new Date().toISOString(),
          awaitingMoodResponse: true,
        };

        return {
          message: recommendations.questionToAsk,
          task: "meditation",
          confidence: 1,
          metadata: {
            action: "awaiting_mood_info",
            context: recommendationContext,
          },
        };
      }

      // 🎯 FIX: ALWAYS prefer pre-recorded meditations when available
      const hasPreRecordedOptions = recommendations.recommendedMeditations.length > 0;
      
      if (hasPreRecordedOptions) {
        console.log(
          "[AIBrain] 📋 ✅ SHOWING MEDITATION PICKER with",
          recommendations.recommendedMeditations.length,
          "pre-recorded options"
        );

        // 🎯 CRITICAL: Store meditation choice state
        memoryContext.awaitingMeditationChoice = {
          availableMeditations: recommendations.recommendedMeditations.map((m) => ({
            id: m.id,
            title: m.title,
            duration: m.duration,
            category: m.category,
            imageUrl: m.image_url,
          })),
          timestamp: new Date().toISOString(),
        };

        // 🎯 FIX: Provide clear, conversational reasoning
        let reasoning = recommendations.reasoning || 
          `Perfect! I've found ${recommendations.recommendedMeditations.length} meditation${
            recommendations.recommendedMeditations.length > 1 ? 's' : ''
          } that would be ideal for you right now.`;

        // Add context about why these were chosen
        if (recommendations.detectedNeed) {
          reasoning += ` These are specifically chosen to help with ${recommendations.detectedNeed.replace('-', ' ')}.`;
        }

        console.log("[AIBrain] 📝 Using reasoning:", reasoning);
        console.log("[AIBrain] 🎨 Meditations to show:", recommendations.recommendedMeditations.map(m => m.title));

        const messageText = `${reasoning}\n\nHere are your meditation options:`;

        console.log("[AIBrain] ✅ ========== EMITTING MEDITATION PICKER ==========");
        console.log("[AIBrain] ✅ Message:", messageText);
        console.log("[AIBrain] ✅ Meditation count:", recommendations.recommendedMeditations.length);

        return {
          message: messageText,
          task: "meditation",
          confidence: 1,
          uiAction: {
            type: "show_meditation_picker",
            payload: {
              meditations: recommendations.recommendedMeditations,
              reasoning,
              detectedNeed: recommendations.detectedNeed,
            },
          },
          metadata: {
            action: "show_meditation_picker",
            detectedNeed: recommendations.detectedNeed,
            timeOfDay,
            recommendationCount: recommendations.recommendedMeditations.length,
            meditationTitles: recommendations.recommendedMeditations.map(m => m.title),
          },
        };
      }

      // 🎯 ONLY use live meditation if NO pre-recorded options available
      if (recommendations.useLiveMeditation && !hasPreRecordedOptions) {
        console.log("[AIBrain] 🎤 Using live OpenAI-generated meditation (no pre-recorded available)");
        const need = recommendations.detectedNeed ?? ("relaxation" as UserNeed);
        const languageMap: Record<"en" | "fr" | "es" | "ar", string> = {
          en: "English",
          fr: "French",
          es: "Spanish",
          ar: "Arabic",
        };
        const langKey = options?.language ?? "en";
        const userLang = languageMap[langKey];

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

        let meditationScript = "";

        if (options?.useStreaming && options.onChunk) {
          await openAiService.sendMessageStream(
            meditationPrompt,
            userContext,
            [],
            (chunk) => {
              meditationScript += chunk;
              options.onChunk?.(chunk);
            },
            {
              temperature: 0.7,
              customPrompt:
                "You are a professional meditation guide. Speak slowly, calmly, and with intention.",
            }
          );
        } else {
          const response = await openAiService.sendMessage(meditationPrompt, userContext, [], {
            temperature: 0.7,
            customPrompt:
              "You are a professional meditation guide. Speak slowly, calmly, and with intention.",
          });
          meditationScript = response.message;
        }

        try {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore generated_meditations table type might not be in generated types yet
          await supabase.from("generated_meditations").insert({
            user_id: memoryContext.userId,
            need_type: need,
            time_of_day: timeOfDay,
            script: meditationScript,
            language: langKey,
            generated_at: new Date().toISOString(),
          });
        } catch (saveError: unknown) {
          console.warn("[AIBrain] Failed to save generated meditation:", saveError);
        }

        return {
          message: meditationScript,
          task: "meditation",
          confidence: 1,
          metadata: {
            liveMeditation: true,
            need,
            timeOfDay,
            generatedAt: new Date().toISOString(),
          },
        };
      }

      // 🎯 EMERGENCY FALLBACK: If nothing worked, provide simple breathing exercise
      console.warn("[AIBrain] ⚠️ No recommendations available, using emergency fallback");

      const emergencyMeditation =
        "I'd love to guide you through a simple breathing meditation right now.\n\n" +
        "Let's begin... Find a comfortable position and close your eyes if you'd like.\n\n" +
        "Take a deep breath in through your nose for 4 counts... 1... 2... 3... 4...\n\n" +
        "Hold for 4... 1... 2... 3... 4...\n\n" +
        "And breathe out slowly through your mouth for 6... 1... 2... 3... 4... 5... 6...\n\n" +
        "Let's do that two more times together...\n\n" +
        "Breathe in... 2... 3... 4... Hold... 2... 3... 4... Out... 2... 3... 4... 5... 6...\n\n" +
        "One more time... In... 2... 3... 4... Hold... 2... 3... 4... Out... 2... 3... 4... 5... 6...\n\n" +
        "Beautiful. Notice how you feel right now. Your breath is always here for you, a calm anchor whenever you need it.\n\n" +
        "Take your time. 🙏";

      return {
        message: emergencyMeditation,
        task: "meditation",
        confidence: 0.8,
        metadata: {
          emergencyFallback: true,
        },
      };

    } catch (error: unknown) {
      console.error("[AIBrain] ❌ Meditation recommendation error:", error);

      // Emergency fallback on error
      const emergencyMeditation =
        "I'd love to guide you through a simple breathing meditation right now.\n\n" +
        "Let's begin... Find a comfortable position and close your eyes if you'd like.\n\n" +
        "Take a deep breath in through your nose for 4 counts... 1... 2... 3... 4...\n\n" +
        "Hold for 4... 1... 2... 3... 4...\n\n" +
        "And breathe out slowly through your mouth for 6... 1... 2... 3... 4... 5... 6...\n\n" +
        "Let's do that two more times together...\n\n" +
        "Breathe in... 2... 3... 4... Hold... 2... 3... 4... Out... 2... 3... 4... 5... 6...\n\n" +
        "One more time... In... 2... 3... 4... Hold... 2... 3... 4... Out... 2... 3... 4... 5... 6...\n\n" +
        "Beautiful. Notice how you feel right now. Your breath is always here for you, a calm anchor whenever you need it.\n\n" +
        "Take your time. 🙏";

      return {
        message: emergencyMeditation,
        task: "meditation",
        confidence: 0.8,
        metadata: {
          emergencyFallback: true,
          error: error instanceof Error ? error.message : "Unknown error",
        },
      };
    }
  }

  private async getMemoryContext(
    userId: string,
    sessionId?: string,
    pillarSlug?: string
  ): Promise<MemoryContext> {
    const key = `${userId}:${sessionId ?? "default"}`;
    const existing = this.memoryCache.get(key);
    if (existing) {
      return existing;
    }

    const context: MemoryContext = {
      userId,
      sessionId: sessionId ?? "default",
      conversationHistory: [],
      taskHistory: [],
    };

    this.memoryCache.set(key, context);
    return context;
  }

  private async updateMemory(
    memoryContext: MemoryContext,
    userMessage: string,
    aiMessage: string,
    task: CoachingTask
  ): Promise<void> {
    const userChat: ChatMessage = { role: "user", content: userMessage };
    const assistantChat: ChatMessage = { role: "assistant", content: aiMessage };

    memoryContext.conversationHistory.push(userChat, assistantChat);
    memoryContext.taskHistory.push({
      task,
      timestamp: new Date().toISOString(),
      success: true,
    });
  }

  private async logInteraction(
    userId: string,
    message: string,
    response: AIBrainResponse,
    taskDetection: TaskDetectionResult
  ): Promise<void> {
    try {
      await (supabase as any).from("ai_interactions").insert({
        user_id: userId,
        input: message,
        output: response.message,
        task: taskDetection.task,
        confidence: taskDetection.confidence,
        metadata: response.metadata ?? {},
        created_at: new Date().toISOString(),
      });
    } catch (error: unknown) {
      console.warn("[AIBrain] Failed to log interaction:", error);
    }
  }

  clearMemoryCache(): void {
    this.memoryCache.clear();
    this.lastVoiceContext = "conversation";
    this.voiceContextConfirmCount = 0;
    console.log("[AIBrain] Memory cache cleared.");
  }
}

export const unifiedAIBrain = new UnifiedAIBrain();