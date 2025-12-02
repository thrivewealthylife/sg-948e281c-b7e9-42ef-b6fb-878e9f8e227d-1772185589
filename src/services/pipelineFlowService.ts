import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/database.types";
import { 
  dailyExerciseHandlers, 
  DailyExercisePipeline,
  DailyAlignmentPipeline,
  dailyAlignmentHandlers,
  EmotionalResetPipeline,
  emotionalResetHandlers,
  MentalClarityPipeline,
  mentalClarityHandlers,
  WealthAlignmentPipeline,
  wealthAlignmentHandlers,
  NightResetPipeline,
  nightResetHandlers,
  QuantumAlignmentPipeline,
  quantumAlignmentHandlers,
} from "./dailyExercisePipeline";
import { journalingInsightAgent, loadUserState } from "./dailyExerciseAgents";

type PipelineStepHandler = (
  userId: string,
  userInput?: any
) => Promise<{ message: string; data: any }>;

const PIPELINE_REGISTRY: Record<
  string,
  {
    definition: Omit<Pipeline, "id" | "created_at" | "updated_at">;
    handlers: Record<string, PipelineStepHandler>;
  }
> = {
  DailyExercise: {
    definition: DailyExercisePipeline,
    handlers: dailyExerciseHandlers,
  },
  DailyAlignment: {
    definition: DailyAlignmentPipeline,
    handlers: dailyAlignmentHandlers,
  },
  EmotionalReset: {
    definition: EmotionalResetPipeline,
    handlers: emotionalResetHandlers,
  },
  MentalClarity: {
    definition: MentalClarityPipeline,
    handlers: mentalClarityHandlers,
  },
  WealthAlignment: {
    definition: WealthAlignmentPipeline,
    handlers: wealthAlignmentHandlers,
  },
  NightReset: {
    definition: NightResetPipeline,
    handlers: nightResetHandlers,
  },
  QuantumAlignment: {
    definition: QuantumAlignmentPipeline,
    handlers: quantumAlignmentHandlers,
  },
};

export type PipelineStepType = 
  | "meditation"
  | "affirmation"
  | "visualization"
  | "gratitude"
  | "journaling"
  | "ai_insight"
  | "innercise"
  | "reflection"
  | "goal_setting"
  | "action_planning"
  | "ai_chat"
  | "practice_recommendation"
  | "breathing"
  | "intention_setting"
  | "wealth_alignment"
  | "closing_anchor";

export interface PipelineStep {
  id: string;
  order: number;
  type: PipelineStepType;
  name: string;
  instructions: string;
  duration?: number;
  content?: {
    title?: string;
    description?: string;
    prompt?: string;
    [key: string]: any;
  };
  ai_prompt?: string;
  content_filters?: { pillar_id: string };
  completion_criteria?: {
    type: "timer" | "user_confirm" | "ai_approval" | "content_completed";
    value?: any;
  };
}

export interface Pipeline {
  id: string;
  name: string;
  description: string;
  type: "daily_routine" | "transformation" | "quick_reset" | "meditation";
  steps: PipelineStep[];
  estimated_duration_minutes: number;
  tags?: string[] | null;
  pillar_id?: string | null;
  is_active?: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PipelineSession {
  id: string;
  pipeline_id: string;
  user_id: string;
  current_step_id: string | null;
  current_step_index: number;
  status: "active" | "completed" | "abandoned";
  state: {
    completed_steps?: string[];
    step_data?: Record<string, any>;
    ai_context?: string[];
    reflections?: Record<string, string>;
  };
  started_at: string;
  completed_at?: string | null;
}

export interface PipelineSessionWithPipeline extends PipelineSession {
    pipeline: Pipeline;
}

async function createPipeline(
  pipeline: Omit<Pipeline, "id" | "created_at" | "updated_at">
): Promise<Pipeline> {
  const { data, error } = await supabase
    .from("pipelines")
    .insert({
      name: pipeline.name,
      description: pipeline.description,
      type: pipeline.type,
      pillar_id: pipeline.pillar_id,
      steps: pipeline.steps as unknown as Json,
      estimated_duration_minutes: pipeline.estimated_duration_minutes,
      is_active: pipeline.is_active,
      created_by: pipeline.created_by,
      tags: pipeline.tags,
    })
    .select()
    .single();

  if (error) throw error;
  return data as unknown as Pipeline;
}

async function getPipeline(pipelineId: string): Promise<Pipeline | null> {
  const { data, error } = await supabase
    .from("pipelines")
    .select("*")
    .eq("id", pipelineId)
    .single();
  if (error) {
    console.error("[Pipeline] Error fetching pipeline:", error);
    return null;
  }
  return data as unknown as Pipeline;
}

async function startSession(userId: string, pipelineId: string): Promise<PipelineSession> {
  const pipeline = await getPipeline(pipelineId);
  if (!pipeline || pipeline.steps.length === 0) {
    throw new Error("Invalid pipeline or no steps");
  }
  const firstStep = pipeline.steps.find(s => s.order === 1) || pipeline.steps[0];
  const { data, error } = await supabase
    .from("pipeline_sessions")
    .insert({
      pipeline_id: pipelineId,
      user_id: userId,
      current_step_id: firstStep.id,
      current_step_index: 0,
      state: { completed_steps: [], step_data: {}, ai_context: [] }
    })
    .select()
    .single();
  if (error) {
    console.error("[Pipeline] Error creating session:", error);
    throw error;
  }
  return data as unknown as PipelineSession;
}

async function getSession(sessionId: string): Promise<PipelineSession | null> {
  const { data, error } = await supabase
    .from("pipeline_sessions")
    .select("*")
    .eq("id", sessionId)
    .single();
  if (error) {
    console.error("[Pipeline] Error fetching session:", error);
    return null;
  }
  return data as unknown as PipelineSession;
}

async function runPipeline(
  pipelineName: string,
  userId: string,
): Promise<{ success: boolean; sessionId?: string; error?: string }> {
  try {
    const pipelineConfig = PIPELINE_REGISTRY[pipelineName];
    if (!pipelineConfig) throw new Error(`Pipeline '${pipelineName}' is not registered`);
    
    const { data: existingPipeline } = await supabase
      .from("pipelines")
      .select("id")
      .eq("name", pipelineName)
      .maybeSingle();

    let pipelineId: string;
    if (existingPipeline) {
      pipelineId = existingPipeline.id;
    } else {
      const createdPipeline = await createPipeline(pipelineConfig.definition);
      pipelineId = createdPipeline.id;
    }

    const session = await startSession(userId, pipelineId);
    return { success: true, sessionId: session.id };
  } catch (error) {
    console.error(`[runPipeline] Error running ${pipelineName}:`, error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

async function executeStep(
  sessionId: string,
  stepId: string,
  userInput?: any
): Promise<{ message: string; data: any; nextStepId?: string; currentStepIndex?: number }> {
  try {
    const session = await getSession(sessionId);
    if (!session) throw new Error("Session not found");

    const pipeline = await getPipeline(session.pipeline_id);
    if (!pipeline) throw new Error("Pipeline not found");

    const step = pipeline.steps.find(s => s.id === stepId);
    if (!step) throw new Error("Step not found");

    const pipelineHandlers = PIPELINE_REGISTRY[pipeline.name]?.handlers;
    if (!pipelineHandlers) throw new Error(`No handlers found for pipeline: ${pipeline.name}`);

    const handler = pipelineHandlers[stepId];
    if (!handler) throw new Error(`No handler found for step: ${stepId} in pipeline: ${pipeline.name}`);

    // Execute the step handler
    const result = await handler(session.user_id, userInput);
    
    // Calculate next step index - this is CRITICAL
    const currentStepIndex = session.current_step_index ?? 0;
    const nextStepIndex = currentStepIndex + 1;
    const nextStep = pipeline.steps[nextStepIndex];
    
    console.log(`[executeStep] Current index: ${currentStepIndex}, Next index: ${nextStepIndex}, Has next step: ${!!nextStep}`);

    // Update session state with proper progression
    const updatedState = {
      ...session.state,
      completed_steps: [...(session.state?.completed_steps || []), stepId],
      step_data: {
        ...(session.state?.step_data || {}),
        [stepId]: result.data
      }
    };

    // Update the session in the database
    const { error: updateError } = await supabase
      .from("pipeline_sessions")
      .update({
        current_step_id: nextStep?.id, // Use optional chaining which results in undefined if not present
        current_step_index: nextStepIndex,
        state: updatedState as any,
        updated_at: new Date().toISOString(),
        completed_at: !nextStep ? new Date().toISOString() : null,
        status: !nextStep ? "completed" : "active"
      })
      .eq("id", sessionId);

    if (updateError) {
      console.error("[executeStep] Error updating session:", updateError);
      throw updateError;
    }

    console.log(`[executeStep] Successfully updated session to step index ${nextStepIndex}`);

    return { 
      ...result, 
      nextStepId: nextStep?.id,
      currentStepIndex: nextStepIndex
    };
  } catch (error) {
    console.error("[executeStep] Error:", error);
    throw error;
  }
}

export const pipelineFlowService = {
    createPipeline,
    getPipeline,
    startSession,
    getSession,
    runPipeline,
    executeStep,
    async getActiveSessions(userId: string): Promise<PipelineSessionWithPipeline[]> {
        const { data, error } = await supabase
        .from("pipeline_sessions")
        .select(`
            *,
            pipelines!pipeline_sessions_pipeline_id_fkey (
            id,
            name,
            description,
            type,
            estimated_duration_minutes,
            steps
            )
        `)
        .eq("user_id", userId)
        .is("completed_at", null)
        .order("started_at", { ascending: false });

        if (error) {
        console.error("[Pipeline] Error fetching active sessions:", error);
        return [];
        }

        return (data || []).map(s => {
            const { pipelines, ...rest } = s;
            const p = pipelines as any;
            const mappedSession = {
                ...rest,
                pipeline: {
                    ...p,
                    steps: p.steps || []
                },
                status: rest.completed_at ? 'completed' : 'active',
            };
            return mappedSession;
        }) as unknown as PipelineSessionWithPipeline[];
    },
    async completeStep(
        sessionId: string,
        stepId: string,
        stepData: Record<string, any>
    ): Promise<PipelineSession> {
        const session = await getSession(sessionId);
        if (!session) throw new Error("Session not found");
        
        const pipeline = await getPipeline(session.pipeline_id);
        if (!pipeline) throw new Error("Pipeline not found");
        
        const currentStep = pipeline.steps.find(s => s.id === stepId);
        if (!currentStep) throw new Error("Step not found");

        const newCompletedSteps = [...(session.state?.completed_steps || []), stepId];
        
        const newState: PipelineSession["state"] = {
            ...session.state,
            completed_steps: newCompletedSteps,
            step_data: {
                ...(session.state?.step_data || {}),
                [stepId]: stepData
            },
        };

        if (currentStep.type === "reflection" || currentStep.type === "journaling") {
            newState.reflections = {
                ...(newState.reflections || {}),
                [currentStep.name]: stepData.reflection
            }
        }

        const nextStepIndex = (session.current_step_index ?? -1) + 1;
        const isCompleted = nextStepIndex >= pipeline.steps.length;

        const updates: any = {
            state: newState,
            current_step_index: nextStepIndex,
            current_step_id: isCompleted ? null : pipeline.steps[nextStepIndex]?.id,
        };
        if (isCompleted) {
        updates.completed_at = new Date().toISOString();
        }

        const { data, error } = await supabase
        .from("pipeline_sessions")
        .update(updates)
        .eq("id", sessionId)
        .select()
        .single();

        if (error) throw error;
        
        return data as unknown as PipelineSession;
    },
    async listPipelines(): Promise<Pipeline[]> {
        const { data, error } = await supabase
            .from("pipelines")
            .select("*")
            .eq("is_active", true)
            .order("name", { ascending: true });
        
        if (error) {
            console.error("Error listing pipelines:", error);
            return [];
        }
        return data as unknown as Pipeline[];
    },
    async getCompletionStats(userId: string): Promise<{
        totalTime: number;
        streak: number;
        totalSessions: number;
        achievements: string[];
    }> {
        const { data: sessions, error: sessionsError } = await supabase
            .from('pipeline_sessions')
            .select('id, completed_at, pipelines!pipeline_sessions_pipeline_id_fkey(estimated_duration_minutes)')
            .eq('user_id', userId)
            .not('completed_at', 'is', null);

        if (sessionsError) {
            console.error('Error fetching completion stats:', sessionsError);
            return { totalTime: 0, streak: 0, totalSessions: 0, achievements: [] };
        }

        const totalSessions = sessions.length;
        const totalTime = sessions.reduce((acc, s) => {
            const pipeline = s.pipelines as any;
            return acc + (pipeline?.estimated_duration_minutes || 0);
        }, 0);

        const { data: progress, error: progressError } = await supabase
            .from('user_progress')
            .select('streak_count')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false });

        if (progressError) {
            console.error('Error fetching streak:', progressError);
        }

        const streak = progress?.[0]?.streak_count || 0;

        return { totalTime, streak, totalSessions, achievements: [] };
    },
    async getTodayStats(userId: string): Promise<{
        sessionsCompleted: number;
        minutesInvested: number;
    }> {
        const today = new Date().toISOString().slice(0, 10);
        const { data, error } = await supabase
            .from('pipeline_sessions')
            .select('id, completed_at, pipelines!pipeline_sessions_pipeline_id_fkey(estimated_duration_minutes)')
            .eq('user_id', userId)
            .not('completed_at', 'is', null)
            .gte('completed_at', `${today}T00:00:00.000Z`);

        if (error) {
            console.error('Error fetching today stats:', error);
            return { sessionsCompleted: 0, minutesInvested: 0 };
        }

        const minutesInvested = data.reduce((acc, s) => {
            const pipeline = s.pipelines as any;
            return acc + (pipeline?.estimated_duration_minutes || 0);
        }, 0);

        return { sessionsCompleted: data.length, minutesInvested };
    },
    async getAIInsight(sessionId: string, insightData: { journalEntry: string }): Promise<string> {
        const session = await getSession(sessionId);
        if (!session) throw new Error("Session not found for AI Insight");

        const userState = await loadUserState(session.user_id);
        const response = await journalingInsightAgent.processJournal(userState, insightData.journalEntry);
        
        return response.message;
    }
};
