import { openAiService } from "./openAiService";
import { journeySessionService } from "./journeySessionService";
import { profileService } from "./profileService";
import { gratitudeJournalService } from "./gratitudeJournalService";
import { moodService } from "./moodService";

export interface PipelineStep {
  name: string;
  type: "ai_chat" | "user_input" | "reflection" | "guided";
  agent?: string;
  prompt?: string;
  guidance?: string;
  requiresInput?: boolean;
}

export interface PipelineMessage {
  role: "assistant" | "user" | "system";
  content: string;
  step?: string;
}

export interface PipelineContext {
  userId: string;
  userName: string;
  sessionId?: string;
  emotion?: string;
  journalEntries?: any[];
  pillarProgress?: any;
  currentStep?: number;
  stepData?: Record<string, any>;
}

export interface PipelineResult {
  sessionId: string;
  currentStep: number;
  totalSteps: number;
  messages: PipelineMessage[];
  completed: boolean;
  nextAction?: string;
}

/**
 * DailyExercise Pipeline Definition
 * 
 * Steps:
 * 1. Trigger → Welcome and set intention
 * 2. IntentionCheck → User states daily intention
 * 3. MiniMeditation → Guided breathing (MeditationAgent)
 * 4. DailyAffirmation → Personalized affirmation (AffirmationAgent)
 * 5. Innercise → Mental exercise (InnerciseAgent)
 * 6. MicroJournal → Quick journaling prompt (JournalingInsightAgent)
 * 7. Insight → AI-generated insight (JournalingInsightAgent)
 * 8. WealthAlignment → Wealth mindset check (WealthAgent)
 * 9. ClosingAnchor → Summary and closing
 */
const DAILY_EXERCISE_PIPELINE: PipelineStep[] = [
  {
    name: "Trigger",
    type: "ai_chat",
    agent: "system",
    guidance: "Welcome the user warmly and invite them to set their intention for today's practice."
  },
  {
    name: "IntentionCheck",
    type: "user_input",
    prompt: "What is your intention for today? What do you want to focus on or manifest?",
    requiresInput: true
  },
  {
    name: "MiniMeditation",
    type: "guided",
    agent: "MeditationAgent",
    guidance: "Guide a 2-minute breathing meditation to center and ground the user."
  },
  {
    name: "DailyAffirmation",
    type: "ai_chat",
    agent: "AffirmationAgent",
    guidance: "Create a personalized, powerful affirmation based on the user's intention and current emotional state."
  },
  {
    name: "Innercise",
    type: "guided",
    agent: "InnerciseAgent",
    guidance: "Lead a quick mental exercise to reprogram limiting beliefs and align with abundance."
  },
  {
    name: "MicroJournal",
    type: "user_input",
    agent: "JournalingInsightAgent",
    prompt: "Take a moment to reflect: What are you grateful for right now? What's one small win from yesterday?",
    requiresInput: true
  },
  {
    name: "Insight",
    type: "ai_chat",
    agent: "JournalingInsightAgent",
    guidance: "Provide a personalized insight based on the user's journal entry, connecting it to their growth journey."
  },
  {
    name: "WealthAlignment",
    type: "ai_chat",
    agent: "WealthAgent",
    guidance: "Offer a wealth mindset tip or reframe to align the user with financial abundance and prosperity thinking."
  },
  {
    name: "ClosingAnchor",
    type: "ai_chat",
    agent: "system",
    guidance: "Summarize the session, reinforce the user's intention, and provide an empowering closing message."
  }
];

export const dailyExercisePipelineService = {
  /**
   * Start a new DailyExercise pipeline session
   */
  async startPipeline(userId: string, initialMood?: string): Promise<PipelineResult> {
    console.log("[DailyExercise] Starting pipeline for user:", userId);
    
    try {
      // Create session in database
      console.log("[DailyExercise] Creating session...");
      const session = await journeySessionService.createSession({
        userId,
        journeyName: "DailyExercise",
        journeyTitle: "Daily Wealth Exercise",
        totalSteps: DAILY_EXERCISE_PIPELINE.length,
        moodBefore: initialMood
      });
      console.log("[DailyExercise] Session created:", session.id);

      // Get user context
      console.log("[DailyExercise] Loading user context...");
      const context = await this.loadUserContext(userId);
      console.log("[DailyExercise] User context loaded:", { userName: context.userName, emotion: context.emotion });

      // Generate first step (Trigger)
      const firstStep = DAILY_EXERCISE_PIPELINE[0];
      console.log("[DailyExercise] Generating welcome message for step:", firstStep.name);
      
      let welcomeMessageContent: string;
      try {
        welcomeMessageContent = await this.generateStepMessage(firstStep, context);
        console.log("[DailyExercise] Welcome message generated successfully, length:", welcomeMessageContent.length);
      } catch (messageError) {
        console.error("[DailyExercise] Failed to generate welcome message:", messageError);
        // Use fallback if message generation fails
        welcomeMessageContent = this.getFallbackMessage(firstStep);
        console.log("[DailyExercise] Using fallback welcome message");
      }

      // Ensure we have a valid message
      if (!welcomeMessageContent || welcomeMessageContent.trim().length === 0) {
        console.warn("[DailyExercise] Empty welcome message, using default fallback");
        welcomeMessageContent = "✨ Welcome to your Daily Wealth Exercise! Let's align your mind, heart, and energy with abundance today. Take a deep breath and set your intention for this practice.";
      }

      const welcomeMessage: PipelineMessage = {
        role: "assistant",
        content: welcomeMessageContent,
        step: firstStep.name
      };

      console.log("[DailyExercise] Saving welcome message to session...");
      try {
        await journeySessionService.addMessage(session.id, welcomeMessage);
        console.log("[DailyExercise] Welcome message saved successfully");
      } catch (saveError) {
        console.error("[DailyExercise] Failed to save welcome message:", saveError);
        // Continue anyway - the message is in memory
      }

      console.log("[DailyExercise] Pipeline started successfully");
      return {
        sessionId: session.id,
        currentStep: 0,
        totalSteps: DAILY_EXERCISE_PIPELINE.length,
        messages: [welcomeMessage],
        completed: false,
        nextAction: "Please share your intention for today's practice."
      };
    } catch (error) {
      console.error("[DailyExercise] Critical error in startPipeline:", error);
      throw new Error(`Failed to start pipeline: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  },

  /**
   * Process user input and advance to next step
   */
  async processStep(
    sessionId: string,
    userInput?: string
  ): Promise<PipelineResult> {
    // Get current session
    const session = await journeySessionService.getSession(sessionId);
    if (!session) throw new Error("Session not found");

    const currentStepIndex = (session as any).current_step || 0;
    const currentStep = DAILY_EXERCISE_PIPELINE[currentStepIndex];

    // Save user input if provided
    if (userInput && currentStep.requiresInput) {
      await journeySessionService.addStepData(sessionId, currentStep.name, {
        userInput,
        timestamp: new Date().toISOString()
      });
      await journeySessionService.addMessage(sessionId, {
        role: "user",
        content: userInput,
        step: currentStep.name
      });
    }

    // Move to next step
    const nextStepIndex = currentStepIndex + 1;
    
    // Check if pipeline is complete
    if (nextStepIndex >= DAILY_EXERCISE_PIPELINE.length) {
      await journeySessionService.completeSession(sessionId);
      
      const completionMessage: PipelineMessage = {
        role: "assistant",
        content: "🎉 Congratulations! You've completed today's Daily Wealth Exercise. You're one step closer to manifesting your abundant life!",
        step: "Complete"
      };

      await journeySessionService.addMessage(sessionId, completionMessage);
      
      return {
        sessionId,
        currentStep: nextStepIndex,
        totalSteps: DAILY_EXERCISE_PIPELINE.length,
        messages: [completionMessage],
        completed: true
      };
    }

    // Generate next step message
    const nextStep = DAILY_EXERCISE_PIPELINE[nextStepIndex];
    const context = await this.loadUserContext(session.user_id);
    context.sessionId = sessionId;
    context.currentStep = nextStepIndex;
    context.stepData = ((session as any).step_data as Record<string, any>) || {};

    const stepMessageContent = await this.generateStepMessage(nextStep, context);
    
    const stepMessage: PipelineMessage = {
      role: "assistant",
      content: stepMessageContent,
      step: nextStep.name
    };

    await journeySessionService.addMessage(sessionId, stepMessage);

    // Update session progress
    await journeySessionService.updateSession(sessionId, {
      currentStep: nextStepIndex
    });

    return {
      sessionId,
      currentStep: nextStepIndex,
      totalSteps: DAILY_EXERCISE_PIPELINE.length,
      messages: [stepMessage],
      completed: false,
      nextAction: nextStep.requiresInput ? nextStep.prompt : undefined
    };
  },

  /**
   * Load user context (emotion, journal entries, pillar progress)
   */
  async loadUserContext(userId: string): Promise<PipelineContext> {
    try {
      // Get user profile
      const profile = await profileService.getProfile(userId);
      
      // Get recent journal entries
      const journalEntries = await gratitudeJournalService.getUserEntries(userId, { limit: 3 });

      // Get recent mood
      const recentMood = await moodService.getLatestMood(userId);

      return {
        userId,
        userName: profile?.full_name || 'Valued Member',
        emotion: recentMood || "neutral",
        journalEntries,
        pillarProgress: (profile as any)?.pillar_progress || {}
      };
    } catch (error) {
      console.error("Error loading user context:", error);
      return { userId, userName: "Valued Member" };
    }
  },

  /**
   * Generate AI message for a pipeline step
   */
  async generateStepMessage(
    step: PipelineStep,
    context: PipelineContext
  ): Promise<string> {
    console.log("[DailyExercise] Generating message for step:", step.name);
    
    try {
      // Always have a fallback ready
      const fallbackMessage = this.getFallbackMessage(step);
      
      // Build a simple user prompt that the AI will respond to
      const userPrompt = step.guidance || `Continue with the ${step.name} step.`;
      console.log("[DailyExercise] User prompt:", userPrompt.substring(0, 100) + "...");
      
      // Build custom system prompt for this step
      const customPrompt = this.buildSystemPrompt(step, context);
      console.log("[DailyExercise] System prompt built, length:", customPrompt.length);

      // Build complete UserContext object for openAiService
      const userContext = {
        userId: context.userId,
        userName: context.userName,
        primaryFocus: "Daily Transformation",
        coachingTone: "Warm and encouraging"
      };
      console.log("[DailyExercise] Calling OpenAI service...");

      // Set a timeout for the OpenAI call
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("OpenAI request timeout")), 15000);
      });

      const openAiPromise = openAiService.sendMessage(
        userPrompt,
        userContext,
        [], // Empty conversation history for step messages
        {
          model: "gpt-4o-mini",
          temperature: 0.8,
          maxTokens: 300,
          customPrompt
        }
      );

      const response = await Promise.race([openAiPromise, timeoutPromise]);

      if (!response || !response.message || response.message.trim().length === 0) {
        console.warn("[DailyExercise] OpenAI returned empty response, using fallback");
        return fallbackMessage;
      }

      console.log("[DailyExercise] OpenAI response received, length:", response.message.length);
      return response.message;
    } catch (error) {
      console.error("[DailyExercise] Error generating step message:", error);
      // ALWAYS return fallback message
      const fallback = this.getFallbackMessage(step);
      console.log("[DailyExercise] Using fallback message:", fallback.substring(0, 50) + "...");
      return fallback;
    }
  },

  /**
   * Build system prompt for AI agents
   */
  buildSystemPrompt(step: PipelineStep, context: PipelineContext): string {
    const basePrompt = `You are a ${step.agent || "wellness"} coach for Thrive Wealthy Life. 
You guide users through transformational exercises with warmth, wisdom, and encouragement.

Current Step: ${step.name}
User Emotion: ${context.emotion || "neutral"}
Guidance: ${step.guidance}`;

    // Add context-specific information
    if (context.stepData?.IntentionCheck) {
      return `${basePrompt}\n\nUser's Intention: ${(context.stepData.IntentionCheck as any).userInput}`;
    }

    if (context.journalEntries && context.journalEntries.length > 0) {
      const recentEntry = context.journalEntries[0];
      return `${basePrompt}\n\nRecent Journal Entry: ${JSON.stringify(recentEntry)}`;
    }

    return basePrompt;
  },

  /**
   * Get fallback message if AI fails
   */
  getFallbackMessage(step: PipelineStep): string {
    const fallbacks: Record<string, string> = {
      Trigger: "✨ Welcome to your Daily Wealth Exercise! Let's align your mind, heart, and energy with abundance today.",
      IntentionCheck: "What would you like to focus on today? Set a clear intention for this practice.",
      MiniMeditation: "🧘‍♀️ Close your eyes. Take three deep breaths. Inhale abundance, exhale limitation. Feel yourself grounded and present.",
      DailyAffirmation: "💫 I am aligned with infinite abundance. Wealth flows to me easily and effortlessly. I am worthy of all good things.",
      Innercise: "🧠 Visualize your ideal wealthy life. See it, feel it, believe it. Your mind is reprogramming for success right now.",
      MicroJournal: "📝 Take a moment to write: What are you grateful for? What's one win from yesterday?",
      Insight: "🌟 Your gratitude is powerful. Each moment of appreciation raises your vibration and attracts more abundance.",
      WealthAlignment: "💰 Remember: Wealth is your natural state. You are a magnet for prosperity, success, and financial freedom.",
      ClosingAnchor: "🎯 You've completed today's practice! Carry this energy with you. You are becoming wealthier in every way."
    };

    return fallbacks[step.name] || "Continue your journey with confidence and clarity.";
  },

  /**
   * Get pipeline definition
   */
  getPipelineSteps(): PipelineStep[] {
    return DAILY_EXERCISE_PIPELINE;
  }
};
