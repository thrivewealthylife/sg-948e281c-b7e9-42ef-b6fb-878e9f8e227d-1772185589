import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/database.types";
import { dailyExerciseHandlers, DailyExercisePipeline } from "./dailyExercisePipeline";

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
  };
  started_at: string;
  completed_at?: string | null;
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

export async function runPipeline(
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

export async function executeStep(
  sessionId: string,
  stepId: string,
  userInput?: any
): Promise<{ message: string; data: any; nextStepId?: string }> {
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

    return { ...result, nextStepId: nextStep?.id };
  } catch (error) {
    console.error("[executeStep] Error:", error);
    throw error;
  }
}
