import { Pipeline, PipelineStep } from "./pipelineFlowService";
import { 
  meditationAgent, 
  affirmationAgent, 
  innerciseAgent, 
  journalingInsightAgent, 
  wealthAgent,
  loadUserState,
  UserState,
  AgentResponse
} from "./dailyExerciseAgents";

/**
 * DAILY EXERCISE PIPELINE DEFINITION
 * 
 * Complete guided daily practice flow using specialized AI agents.
 * Steps: Trigger → IntentionCheck → MiniMeditation → DailyAffirmation → 
 *        Innercise → MicroJournal → Insight → WealthAlignment → ClosingAnchor
 */

export interface DailyExerciseContext {
  userState: UserState;
  sessionData: {
    intention?: string;
    meditation?: AgentResponse;
    affirmation?: AgentResponse;
    innercise?: AgentResponse;
    journalEntry?: string;
    journalInsight?: AgentResponse;
    wealthGuidance?: AgentResponse;
  };
}

/**
 * Step 1: Intention Check
 * Quick check-in to understand user's current state and intention
 */
async function executeIntentionCheck(
  userId: string,
  userInput?: string
): Promise<{ message: string; data: any }> {
  const userState = await loadUserState(userId);
  
  const intentionPrompt = userInput || "What would you like to focus on in today's practice?";
  
  const message = `Welcome to your DailyExercise! 🌟

Let's begin by setting your intention for today.

**Quick Check-in:**
- How are you feeling right now?
- What area of your life would you like to strengthen today?
- What's your primary focus? (mindset, wealth, relationships, health, etc.)

Share briefly, and we'll create a personalized practice for you.`;

  return {
    message,
    data: {
      userState,
      intention: userInput,
      step: "intention_check"
    }
  };
}

/**
 * Step 2: Mini Meditation
 * Brief centering meditation guided by MeditationAgent
 */
async function executeMiniMeditation(
  userId: string,
  context?: string
): Promise<{ message: string; data: any }> {
  const userState = await loadUserState(userId);
  const response = await meditationAgent.guide(userState, context);

  return {
    message: `**🧘 Mini Meditation**\n\n${response.message}`,
    data: {
      ...response.data,
      step: "mini_meditation",
      completed: true
    }
  };
}

/**
 * Step 3: Daily Affirmation
 * Personalized affirmations from AffirmationAgent
 */
async function executeDailyAffirmation(
  userId: string,
  context?: string
): Promise<{ message: string; data: any }> {
  const userState = await loadUserState(userId);
  const response = await affirmationAgent.create(userState, context);

  return {
    message: `**💫 Your Daily Affirmations**\n\n${response.message}`,
    data: {
      ...response.data,
      step: "daily_affirmation",
      completed: true
    }
  };
}

/**
 * Step 4: Innercise
 * Mental exercise guided by InnerciseAgent
 */
async function executeInnercise(
  userId: string,
  context?: string
): Promise<{ message: string; data: any }> {
  const userState = await loadUserState(userId);
  const response = await innerciseAgent.guide(userState, context);

  return {
    message: `**🧠 Today's Innercise**\n\n${response.message}`,
    data: {
      ...response.data,
      step: "innercise",
      completed: true
    }
  };
}

/**
 * Step 5: Micro Journal
 * Brief journaling prompt
 */
async function executeMicroJournal(
  userId: string,
  userInput?: string
): Promise<{ message: string; data: any }> {
  if (!userInput) {
    return {
      message: `**📝 Micro-Journal Moment**\n\nTake a moment to reflect:\n\n• What insight came up during your practice today?\n• What are you grateful for right now?\n• What's one positive shift you're noticing?\n\nWrite 2-3 sentences.`,
      data: {
        step: "micro_journal",
        awaitingInput: true
      }
    };
  }

  return {
    message: "Thank you for journaling! Processing your reflection...",
    data: {
      journalEntry: userInput,
      step: "micro_journal",
      completed: true
    }
  };
}

/**
 * Step 6: Insight Generation
 * AI-powered insight from JournalingInsightAgent
 */
async function executeInsight(
  userId: string,
  journalEntry: string
): Promise<{ message: string; data: any }> {
  const userState = await loadUserState(userId);
  const response = await journalingInsightAgent.processJournal(userState, journalEntry);

  return {
    message: `**💡 Your Insight**\n\n${response.message}`,
    data: {
      ...response.data,
      step: "insight",
      completed: true,
      progressUpdate: response.progressUpdate
    }
  };
}

/**
 * Step 7: Wealth Alignment
 * Abundance mindset guidance from WealthAgent
 */
async function executeWealthAlignment(
  userId: string,
  context?: string
): Promise<{ message: string; data: any }> {
  const userState = await loadUserState(userId);
  const response = await wealthAgent.align(userState, context);

  return {
    message: `**💰 Wealth Alignment**\n\n${response.message}`,
    data: {
      ...response.data,
      step: "wealth_alignment",
      completed: true
    }
  };
}

/**
 * Step 8: Closing Anchor
 * Final integration and commitment
 */
async function executeClosingAnchor(
  userId: string,
  sessionData: any
): Promise<{ message: string; data: any }> {
  const message = `**🎯 Closing & Commitment**\n\nAmazing work today! You've completed your DailyExercise. 🌟\n\n**Today's Practice Summary:**\n✓ Centered through meditation\n✓ Empowered with affirmations\n✓ Strengthened your mind with innercise\n✓ Reflected through journaling\n✓ Aligned with abundance\n\n**Your Action Step:**\nCarry one insight from today's practice into your next hour. What will it be?\n\n**Remember:** Consistency creates transformation. See you tomorrow! 💪`;

  // Update user progress
  await updateDailyProgress(userId, sessionData);

  return {
    message,
    data: {
      step: "closing_anchor",
      completed: true,
      sessionComplete: true
    }
  };
}

/**
 * Update user progress after completing DailyExercise
 */
async function updateDailyProgress(userId: string, sessionData: any): Promise<void> {
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    const { pillarsService } = await import("./pillarsService");
    const { type Pillar } = await import("./pillarsService");
    
    // For DailyExercise, we need a general pillar to associate progress with.
    // Let's try to find a "General" or "Mindset" pillar, or fallback to the first one.
    const pillars = await pillarsService.getAllPillars();
    const dailyPillar = pillars.find((p: Pillar) => p.name.toLowerCase() === 'master your mind') || pillars[0];
    
    if (!dailyPillar) {
      console.error("[DailyExercise] No pillars found. Cannot update progress.");
      return;
    }
    const pillarId = dailyPillar.id;

    // Update user progress for the specific pillar
    const today = new Date().toISOString().split('T')[0];
    
    const { data: existingProgress } = await supabase
      .from("user_progress")
      .select("*")
      .eq("user_id", userId)
      .eq("pillar_id", pillarId)
      .maybeSingle();

    if (existingProgress) {
      const lastPracticeDate = existingProgress.last_practice_date;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      const isNewDay = lastPracticeDate !== today;
      const isConsecutive = lastPracticeDate === yesterdayStr;

      const newStreak = isNewDay ? (isConsecutive ? (existingProgress.streak_count || 0) + 1 : 1) : (existingProgress.streak_count || 0);

      await supabase
        .from("user_progress")
        .update({
          total_sessions: (existingProgress.total_sessions || 0) + 1,
          streak_count: newStreak,
          last_practice_date: today,
          updated_at: new Date().toISOString()
        })
        .eq("id", existingProgress.id);
    } else {
      await supabase
        .from("user_progress")
        .insert({
          user_id: userId,
          pillar_id: pillarId,
          total_sessions: 1,
          streak_count: 1,
          last_practice_date: today
        });
    }
  } catch (error) {
    console.error("[DailyExercise] Error updating progress:", error);
  }
}

/**
 * PIPELINE DEFINITION
 */
export const DailyExercisePipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "DailyExercise",
  description: "Complete guided daily practice combining meditation, affirmation, innercise, journaling, and wealth alignment",
  type: "daily_routine",
  estimated_duration_minutes: 15,
  is_active: true,
  tags: ["daily", "comprehensive", "ai-guided", "transformation"],
  steps: [
    {
      id: "intention_check",
      order: 1,
      type: "ai_chat",
      name: "Intention Check",
      instructions: "Set your intention for today's practice",
      duration: 1,
      content: {
        title: "Set Your Intention",
        prompt: "What would you like to focus on today?"
      },
      completion_criteria: {
        type: "user_confirm"
      }
    },
    {
      id: "mini_meditation",
      order: 2,
      type: "meditation",
      name: "Mini Meditation",
      instructions: "Centering meditation practice",
      duration: 3,
      content: {
        title: "Center Yourself",
        description: "Brief guided meditation to ground and center"
      },
      completion_criteria: {
        type: "timer",
        value: 180
      }
    },
    {
      id: "daily_affirmation",
      order: 3,
      type: "affirmation",
      name: "Daily Affirmation",
      instructions: "Receive and embody personalized affirmations",
      duration: 2,
      content: {
        title: "Empower Yourself",
        description: "Personalized affirmations for today"
      },
      completion_criteria: {
        type: "user_confirm"
      }
    },
    {
      id: "innercise",
      order: 4,
      type: "innercise",
      name: "Innercise Practice",
      instructions: "Mental exercise to strengthen your mindset",
      duration: 3,
      content: {
        title: "Strengthen Your Mind",
        description: "Guided mental exercise"
      },
      completion_criteria: {
        type: "user_confirm"
      }
    },
    {
      id: "micro_journal",
      order: 5,
      type: "journaling",
      name: "Micro Journal",
      instructions: "Brief reflection on your practice",
      duration: 2,
      content: {
        title: "Capture Your Insights",
        prompt: "What insight came up? What are you grateful for?"
      },
      completion_criteria: {
        type: "content_completed"
      }
    },
    {
      id: "insight",
      order: 6,
      type: "ai_insight",
      name: "AI Insight",
      instructions: "Receive personalized insight on your reflection",
      duration: 1,
      content: {
        title: "Your Insight",
        description: "AI-powered wisdom based on your journal entry"
      },
      completion_criteria: {
        type: "ai_approval"
      }
    },
    {
      id: "wealth_alignment",
      order: 7,
      type: "ai_chat",
      name: "Wealth Alignment",
      instructions: "Align with abundance consciousness",
      duration: 2,
      content: {
        title: "Abundance Mindset",
        description: "Wealth consciousness guidance"
      },
      completion_criteria: {
        type: "user_confirm"
      }
    },
    {
      id: "closing_anchor",
      order: 8,
      type: "reflection",
      name: "Closing Anchor",
      instructions: "Integrate and commit to action",
      duration: 1,
      content: {
        title: "Lock It In",
        description: "Final integration and commitment"
      },
      completion_criteria: {
        type: "user_confirm"
      }
    }
  ]
};

/**
 * PIPELINE EXECUTION HANDLERS
 * 
 * These handlers are called by pipelineFlowService.executeStep()
 * based on the step type and ID
 */
export const dailyExerciseHandlers = {
  intention_check: executeIntentionCheck,
  mini_meditation: executeMiniMeditation,
  daily_affirmation: executeDailyAffirmation,
  innercise: executeInnercise,
  micro_journal: executeMicroJournal,
  insight: executeInsight,
  wealth_alignment: executeWealthAlignment,
  closing_anchor: executeClosingAnchor
};

/**
 * Main pipeline runner - orchestrates the entire DailyExercise flow
 */
export async function runDailyExercise(
  userId: string,
  options?: {
    onStepComplete?: (step: string, result: any) => void;
    onProgress?: (progress: number) => void;
  }
): Promise<{ success: boolean; sessionId?: string; error?: string }> {
  try {
    const { pipelineFlowService } = await import("./pipelineFlowService");
    const { supabase } = await import("@/integrations/supabase/client");

    // Check if pipeline exists, create if not
    const { data: existingPipeline } = await supabase
      .from("pipelines")
      .select("id")
      .eq("name", "DailyExercise")
      .maybeSingle();

    let pipelineId: string;

    if (existingPipeline) {
      pipelineId = existingPipeline.id;
    } else {
      const createdPipeline = await pipelineFlowService.createPipeline(DailyExercisePipeline);
      pipelineId = createdPipeline.id;
    }

    // Start session
    const session = await pipelineFlowService.startSession(userId, pipelineId);

    return {
      success: true,
      sessionId: session.id
    };
  } catch (error) {
    console.error("[runDailyExercise] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

/**
 * Helper: Get next step in DailyExercise pipeline
 */
export async function getNextDailyExerciseStep(sessionId: string): Promise<{
  step: PipelineStep | null;
  progress: number;
  isComplete: boolean;
}> {
  try {
    const { pipelineFlowService } = await import("./pipelineFlowService");
    
    const session = await pipelineFlowService.getSession(sessionId);
    if (!session) {
      return { step: null, progress: 0, isComplete: false };
    }

    const pipeline = await pipelineFlowService.getPipeline(session.pipeline_id);
    if (!pipeline) {
      return { step: null, progress: 0, isComplete: false };
    }

    const isComplete = session.completed_at !== null;
    const progress = Math.round((session.current_step_index / pipeline.steps.length) * 100);
    
    const currentStep = session.current_step_id 
      ? pipeline.steps.find(s => s.id === session.current_step_id)
      : null;

    return {
      step: currentStep || null,
      progress,
      isComplete
    };
  } catch (error) {
    console.error("[getNextDailyExerciseStep] Error:", error);
    return { step: null, progress: 0, isComplete: false };
  }
}
