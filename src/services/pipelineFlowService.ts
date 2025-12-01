import { supabase } from "@/integrations/supabase/client";
import { unifiedAIBrain, CoachingTask } from "./unifiedAIBrain";
import { practiceContentService } from "./practiceContentService";
import type { Json } from "@/integrations/supabase/database.types";
import type { Database } from "@/integrations/supabase/types";
import { dailyExerciseHandlers, DailyExercisePipeline } from "./dailyExercisePipeline";

type PipelineStepHandler = (
  userId: string,
  userInput?: any
) => Promise&lt;{ message: string; data: any }>;

// Add DailyExercise to the pipeline registry
const PIPELINE_REGISTRY: Record&lt;
  string,
  {
    definition: Omit&lt;Pipeline, "id" | "created_at" | "updated_at"&gt;;
    handlers: Record&lt;string, PipelineStepHandler&gt;;
  }
&gt; = {
  DailyExercise: {
    definition: DailyExercisePipeline,
    handlers: dailyExerciseHandlers,
  },
  // Add other pipelines here as they are created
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
  | "breathing";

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
    question?: string;
    text?: string;
    script?: string;
    technique?: string;
    audio_url?: string;
    image_url?: string;
    [key: string]: any;
  };
  ai_prompt?: string;
  content_filters?: { pillar_id: string };
  completion_criteria?: {
    type: "timer" | "user_confirm" | "ai_approval" | "content_completed";
    value?: any;
  };
  next_step_conditions?: {
    condition: string;
    next_step_id?: string;
  }[];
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
    step_data?: Record&lt;string, any&gt;;
    reflections?: Record&lt;string, string&gt;;
    total_duration?: number;
    ai_context?: string[];
  };
  started_at: string;
  completed_at?: string;
}

export interface PipelineSessionWithPipeline extends PipelineSession {
    pipeline: Pipeline;
}

export interface StepExecutionResult {
  success: boolean;
  next_step_id?: string;
  data?: any;
  ai_response?: string;
  error?: string;
}

const mapStepTypeToTask = (stepType: PipelineStepType): CoachingTask => {
    const mapping: Record&lt;PipelineStepType, CoachingTask&gt; = {
      meditation: "meditation",
      affirmation: "affirmation",
      visualization: "visualization",
      gratitude: "journaling",
      journaling: "journaling",
      ai_insight: "general_chat",
      innercise: "innercise",
      reflection: "journaling",
      goal_setting: "general_chat",
      action_planning: "general_chat",
      ai_chat: "general_chat",
      practice_recommendation: "practice_recommendation",
      breathing: "breathing_exercise"
    };
    return mapping[stepType] || "general_chat";
};


const executeAIStep = async (
    session: PipelineSession,
    step: PipelineStep,
    userInput?: string
  ): Promise&lt;StepExecutionResult&gt; => {
    const prompt = step.ai_prompt || userInput || "Continue the conversation";

    const aiResponse = await unifiedAIBrain.processMessage(
      prompt,
      session.user_id,
      {
        sessionId: session.id,
        pillarSlug: step.content_filters?.pillar_id,
        forceTask: mapStepTypeToTask(step.type)
      }
    );

    return {
      success: true,
      ai_response: aiResponse.message,
      data: {
        ai_task: aiResponse.task,
        ai_confidence: aiResponse.confidence,
        suggested_actions: aiResponse.suggestedActions
      }
    };
};

const executePracticeRecommendation = async (
    session: PipelineSession,
    step: PipelineStep
  ): Promise&lt;StepExecutionResult&gt; => {
    const recommendedPractice = await practiceContentService.getRecommendedPractice(
      session.user_id,
      step.content_filters?.pillar_id
    );

    if (!recommendedPractice) {
      return {
        success: false,
        error: "No practice recommendations available"
      };
    }

    return {
      success: true,
      data: {
        practice: recommendedPractice
      },
      ai_response: `I recommend this practice: **${recommendedPractice.title}**${
        recommendedPractice.description ? `\n\n${recommendedPractice.description}` : ""
      }`
    };
};

const executePracticeStep = async (
    session: PipelineSession,
    step: PipelineStep,
    completionData?: any
  ): Promise&lt;StepExecutionResult&gt; => {
    return {
      success: true,
      data: {
        step_type: step.type,
        completed: true,
        completion_data: completionData
      }
    };
};

const executeReflectionStep = async (
    session: PipelineSession,
    step: PipelineStep,
    userResponse?: string
  ): Promise&lt;StepExecutionResult&gt; => {
    if (!userResponse) {
      return {
        success: false,
        error: "User response required for reflection step"
      };
    }

    const aiResponse = await unifiedAIBrain.processMessage(
      `User reflection on "${step.name}": ${userResponse}`,
      session.user_id,
      {
        sessionId: session.id,
        forceTask: "journaling"
      }
    );

    return {
      success: true,
      ai_response: aiResponse.message,
      data: {
        user_response: userResponse,
        ai_insights: aiResponse.message
      }
    };
};

const evaluateCondition = (
    condition: string,
    result: StepExecutionResult,
    session: PipelineSession
): boolean => {
    try {
      const state = session.state as { completed_steps?: string[]; step_data?: Record&lt;string, any&gt;; };
      const context = {
        ai_confidence: result.data?.ai_confidence || 0,
        data: result.data || {},
        step_data: state.step_data,
        completed_steps: state.completed_steps
      };
      return new Function('context', `with(context) { return ${condition}; }`)(context);
    } catch (error) {
      console.error("[Pipeline] Condition evaluation error:", error);
      return false;
    }
};

async function createPipeline(
  pipeline: Omit&lt;Pipeline, "id" | "created_at" | "updated_at"&gt;
): Promise&lt;Pipeline&gt; {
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

async function getPipeline(pipelineId: string): Promise&lt;Pipeline | null&gt; {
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

async function startSession(
  userId: string,
  pipelineId: string
): Promise&lt;PipelineSession&gt; {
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
      state: {
        completed_steps: [],
        step_data: {},
        ai_context: []
      }
    })
    .select()
    .single();

  if (error) {
    console.error("[Pipeline] Error creating session:", error);
    throw error;
  }
  
  return data as unknown as PipelineSession;
}

async function getSession(sessionId: string): Promise&lt;PipelineSession | null&gt; {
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

export async function runPipeline(
  pipelineName: string,
  userId: string,
  options?: {
    onStepComplete?: (step: string, result: any) => void;
    onProgress?: (progress: number) => void;
  }
): Promise&lt;{ success: boolean; sessionId?: string; error?: string }&gt; {
  try {
    const pipelineConfig = PIPELINE_REGISTRY[pipelineName];
    if (!pipelineConfig) {
      throw new Error(`Pipeline '${pipelineName}' is not registered`);
    }
    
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

    return {
      success: true,
      sessionId: session.id,
    };
  } catch (error) {
    console.error(`[runPipeline] Error running ${pipelineName}:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function executeStep(
  sessionId: string,
  stepId: string,
  userInput?: any
): Promise&lt;{ message: string; data: any; nextStepId?: string }&gt; {
  try {
    const session = await getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    const pipeline = await getPipeline(session.pipeline_id);
    if (!pipeline) {
      throw new Error("Pipeline not found");
    }

    const step = pipeline.steps.find(s => s.id === stepId);
    if (!step) {
      throw new Error("Step not found");
    }

    const pipelineHandlers = PIPELINE_REGISTRY[pipeline.name]?.handlers;
    if (!pipelineHandlers) {
      throw new Error(`No handlers found for pipeline: ${pipeline.name}`);
    }

    const handler = pipelineHandlers[stepId];
    if (!handler) {
      throw new Error(
        `No handler found for step: ${stepId} in pipeline: ${pipeline.name}`
      );
    }

    const result = await handler(session.user_id, userInput);

    const currentIndex = pipeline.steps.findIndex((s) => s.id === stepId);
    const nextStep = pipeline.steps[currentIndex + 1];

    await supabase
      .from("pipeline_sessions")
      .update({
        current_step_id: nextStep?.id || undefined,
        current_step_index: currentIndex + 1,
        updated_at: new Date().toISOString(),
        completed_at: !nextStep ? new Date().toISOString() : null,
      })
      .eq("id", sessionId);

    return {
      ...result,
      nextStepId: nextStep?.id,
    };
  } catch (error) {
    console.error("[executeStep] Error:", error);
    throw error;
  }
}


export const pipelineFlowService = {
  createPipeline,
  getPipeline,
  async listPipelines(): Promise&lt;Pipeline[]&gt; {
     const query = supabase
      .from("pipelines")
      .select("*")
      .order("created_at", { ascending: false });

    const { data, error } = await query;
    if (error) {
      console.error("[Pipeline] Error fetching pipelines:", error);
      return [];
    }
    return (data || []) as unknown as Pipeline[];
  },

  async updatePipeline(pipelineId: string, updates: Partial&lt;Pipeline&gt;): Promise&lt;Pipeline | null&gt; {
    const { data, error } = await supabase
      .from("pipelines")
      .update(updates as any)
      .eq("id", pipelineId)
      .select()
      .single();

    if (error) {
      console.error("[Pipeline] Error updating pipeline:", error);
      return null;
    }
    return data as unknown as Pipeline;
  },

  async deletePipeline(pipelineId: string): Promise&lt;boolean&gt; {
    const { error } = await supabase
      .from("pipelines")
      .delete()
      .eq("id", pipelineId);

    if (error) {
      console.error("[Pipeline] Error deleting pipeline:", error);
      return false;
    }
    return true;
  },

  startSession,
  getSession,

  async getActiveSessions(userId: string): Promise&lt;PipelineSessionWithPipeline[]&gt; {
    const { data, error } = await supabase
      .from("pipeline_sessions")
      .select(`
        *,
        pipelines (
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

  async executeStep(
    sessionId: string,
    stepInput?: any
  ): Promise&lt;StepExecutionResult&gt; {
    try {
      const session = await getSession(sessionId);
      if (!session) {
        return { success: false, error: "Session not found" };
      }
      const pipeline = await getPipeline(session.pipeline_id);
      if (!pipeline) {
        return { success: false, error: "Pipeline not found" };
      }
      const currentStep = pipeline.steps.find(s => s.id === session.current_step_id);
      if (!currentStep) {
        return { success: false, error: "Current step not found" };
      }

      console.log(`[Pipeline] Executing step: ${currentStep.name} (${currentStep.type})`);

      let result: StepExecutionResult;
      switch (currentStep.type) {
        case "ai_chat":
        case "ai_insight":
          result = await executeAIStep(session, currentStep, stepInput);
          break;
        case "practice_recommendation":
          result = await executePracticeRecommendation(session, currentStep);
          break;
        case "meditation":
        case "affirmation":
        case "visualization":
        case "gratitude":
          result = await executePracticeStep(session, currentStep, stepInput);
          break;
        case "journaling":
        case "reflection":
        case "goal_setting":
        case "action_planning":
          result = await executeReflectionStep(session, currentStep, stepInput);
          break;
        default:
          result = { success: true, data: stepInput };
      }

      if (result.success) {
        await this.progressToNextStep(session, currentStep, result);
      }
      return result;
    } catch (error) {
      console.error("[Pipeline] Step execution error:", error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      };
    }
  },

  async progressToNextStep(
    session: PipelineSession,
    completedStep: PipelineStep,
    result: StepExecutionResult
  ): Promise&lt;void&gt; {
    const pipeline = await getPipeline(session.pipeline_id);
    if (!pipeline) return;

    const newState: PipelineSession["state"] = {
      ...session.state,
      completed_steps: [...(session.state.completed_steps || []), completedStep.id],
      step_data: {
        ...(session.state.step_data || {}),
        [completedStep.id]: result.data
      },
      ai_context: result.ai_response 
        ? [...(session.state.ai_context || []) , result.ai_response].slice(-5)
        : session.state.ai_context
    };

    let nextStepIndex = (session.current_step_index ?? -1) + 1;
    let nextStepId: string | undefined;

    if (completedStep.next_step_conditions && completedStep.next_step_conditions.length > 0) {
      for (const condition of completedStep.next_step_conditions) {
        if (evaluateCondition(condition.condition, result, session)) {
          nextStepId = condition.next_step_id;
          const foundIndex = pipeline.steps.findIndex(s => s.id === nextStepId);
          if(foundIndex > -1) {
            nextStepIndex = foundIndex;
          }
          break;
        }
      }
    }

    if (!nextStepId && nextStepIndex &lt; pipeline.steps.length) {
      nextStepId = pipeline.steps[nextStepIndex].id;
    }

    const updates: Partial&lt;any&gt; = {
      state: newState,
      current_step_index: nextStepIndex,
      current_step_id: nextStepId
    };

    if (!nextStepId || nextStepIndex &gt;= pipeline.steps.length) {
      updates.completed_at = new Date().toISOString();
      updates.current_step_id = null;
    }

    await supabase
      .from("pipeline_sessions")
      .update(updates)
      .eq("id", session.id);
  },
  
  async getTodayStats(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: sessions, error: sessionsError } = await supabase
      .from("pipeline_sessions")
      .select("state, completed_at")
      .eq("user_id", userId)
      .gte("completed_at", today.toISOString());

    if(sessionsError) {
      console.error(sessionsError)
      return { completedSessions: 0, totalMinutes: 0, streak: 0, weekProgress: 0 };
    }

    const completedSessions = sessions?.length || 0;
    const totalMinutes = sessions?.reduce((sum, session) => {
      const state = session.state as { total_duration?: number };
      return sum + (state?.total_duration || 0);
    }, 0) || 0;

    const { data: allSessions, error: allSessionsError } = await supabase
      .from("pipeline_sessions")
      .select("completed_at")
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(30);

    if (allSessionsError) console.error(allSessionsError);
    
    let streak = 0;
    if (allSessions && allSessions.length > 0) {
      const dates = allSessions.map(s => new Date(s.completed_at!).toDateString());
      const uniqueDates = [...new Set(dates)];
      
      for (let i = 0; i &lt; uniqueDates.length; i++) {
        const date = new Date(uniqueDates[i]);
        const expectedDate = new Date();
        expectedDate.setDate(expectedDate.getDate() - i);
        if (date.toDateString() === expectedDate.toDateString()) {
          streak++;
        } else {
          break;
        }
      }
    }

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const { count: weekCount, error: weekError } = await supabase
      .from("pipeline_sessions")
      .select('*', { count: 'exact', head: true })
      .eq("user_id", userId)
      .gte("completed_at", weekStart.toISOString());
    if (weekError) console.error(weekError);
    const weekProgress = Math.min(((weekCount || 0) / 7) * 100, 100);

    return {
      completedSessions,
      totalMinutes: Math.round(totalMinutes),
      streak,
      weekProgress: Math.round(weekProgress)
    };
  },

  async getCompletionStats(userId: string) {
    const { data: allSessions, error: allSessionsError } = await supabase
      .from("pipeline_sessions")
      .select("state, completed_at")
      .eq("user_id", userId);
    
    if (allSessionsError) {
      console.error(allSessionsError);
      return { totalTime: 0, streak: 0, totalSessions: 0, achievements: [] };
    }

    const totalSessions = allSessions?.length || 0;
    const totalTime = allSessions?.reduce((sum, session) => {
      const state = session.state as { total_duration?: number };
      return sum + (state?.total_duration || 0);
    }, 0) || 0;

    let streak = 0;
    if (allSessions && allSessions.length > 0) {
        const dates = allSessions.filter(s=>s.completed_at).map(s => new Date(s.completed_at!).toDateString());
        const uniqueDates = [...new Set(dates)];
        uniqueDates.sort((a,b) => new Date(b).getTime() - new Date(a).getTime());
        
        const currentDate = new Date(uniqueDates[0]);
        if (currentDate.toDateString() === new Date().toDateString() || currentDate.toDateString() === new Date(Date.now() - 86400000).toDateString()) {
            streak = 1;
            for (let i = 1; i &lt; uniqueDates.length; i++) {
                const prevDate = new Date(uniqueDates[i-1]);
                const currDate = new Date(uniqueDates[i]);
                const diff = prevDate.getTime() - currDate.getTime();
                if(diff &lt;= 86400000) { // 1 day
                    streak++;
                } else {
                    break;
                }
            }
        }
    }
    
    const achievements: string[] = [];
    if (totalSessions &gt;= 1) achievements.push("First Steps - Completed your first program");
    if (totalSessions &gt;= 10) achievements.push("Dedicated Practitioner - 10 programs completed");
    if (totalSessions &gt;= 50) achievements.push("Transformation Master - 50 programs completed");
    if (streak &gt;= 7) achievements.push("Week Warrior - 7 day streak");
    if (streak &gt;= 30) achievements.push("Monthly Maven - 30 day streak");
    if (totalTime &gt;= 60) achievements.push("Hour of Power - 60+ minutes practiced");
    if (totalTime &gt;= 300) achievements.push("Time Traveler - 5+ hours invested");

    return {
      totalTime: Math.round(totalTime),
      streak,
      totalSessions,
      achievements: achievements.slice(0, 3)
    };
  },

  async getAIInsight(
    userId: string,
    sessionId: string,
    step: PipelineStep,
    userInput: string
  ): Promise&lt;string&gt; {
    try {
      const context = `
User is in step "${step.name}" of a transformation pipeline.
Step instructions: ${step.instructions}
User's response: ${userInput}

Provide a personalized, encouraging insight that:
1. Acknowledges their reflection
2. Offers deeper perspective
3. Suggests next actions or mindset shifts
4. Keeps it concise (2-3 sentences)
`;
      const response = await unifiedAIBrain.processMessage(context, userId, { sessionId });
      return response.message;
    } catch (error) {
      console.error("Error getting AI insight:", error);
      return "Thank you for sharing. Your reflection shows genuine engagement with this practice.";
    }
  },

  async completeStep(
    sessionId: string,
    stepId: string,
    stepData: Record&lt;string, any&gt;
  ): Promise&lt;PipelineSession&gt; {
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
        total_duration: (session.state?.total_duration || 0) + (currentStep.duration || 0)
    };

    if (currentStep.type === "reflection" || currentStep.type === "journaling") {
        newState.reflections = {
            ...(newState.reflections || {}),
            [currentStep.name]: stepData.reflection
        }
    }

    const nextStepIndex = (session.current_step_index ?? -1) + 1;
    const isCompleted = nextStepIndex &gt;= pipeline.steps.length;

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
  }
};
