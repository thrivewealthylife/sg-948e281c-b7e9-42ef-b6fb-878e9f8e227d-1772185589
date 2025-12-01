import { supabase } from "@/integrations/supabase/client";
import { unifiedAIBrain } from "./unifiedAIBrain";
import { practiceContentService } from "./practiceContentService";
import type { Json } from "@/integrations/supabase/database.types";

/**
 * AI PIPELINE FLOW SERVICE
 * 
 * Creates sequential, AI-powered coaching experiences that guide users
 * through multi-step transformational journeys.
 * 
 * Features:
 * - Pipeline creation and management
 * - State machine for step progression
 * - AI-powered content recommendations at each step
 * - Conditional branching based on user responses
 * - Progress tracking and completion analytics
 */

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
  | "practice_recommendation";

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
  description: string | null;
  type: string;
  pillar_id?: string | null;
  steps: PipelineStep[];
  estimated_duration_minutes: number | null;
  is_active: boolean | null;
  tags?: string[];
  created_at: string;
  updated_at?: string | null;
  created_by?: string | null;
}

export interface PipelineSession {
  id: string;
  pipeline_id: string;
  user_id: string;
  current_step_id: string;
  status: "active" | "completed" | "abandoned";
  completed_steps: string[];
  state: {
    step_data?: Record<string, any>;
    reflections?: Record<string, string>;
    total_duration?: number;
  };
  started_at: string;
  completed_at?: string;
}

export interface StepExecutionResult {
  success: boolean;
  next_step_id?: string;
  data?: any;
  ai_response?: string;
  error?: string;
}

export const pipelineFlowService = {
  /**
   * PIPELINE MANAGEMENT
   */

  async createPipeline(pipeline: Omit<Pipeline, "id" | "created_at">): Promise<Pipeline> {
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
      })
      .select()
      .single();

    if (error) throw error;
    return data as unknown as Pipeline;
  },

  async getPipeline(pipelineId: string): Promise<Pipeline | null> {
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
  },

  async getAllPipelines(filters?: {
    type?: Pipeline["type"];
    pillar_id?: string;
    is_active?: boolean;
  }): Promise<Pipeline[]> {
    let query = supabase
      .from("pipelines")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters?.type) query = query.eq("type", filters.type);
    if (filters?.pillar_id) query = query.eq("pillar_id", filters.pillar_id);
    if (filters?.is_active !== undefined) query = query.eq("is_active", filters.is_active);

    const { data, error } = await query;

    if (error) {
      console.error("[Pipeline] Error fetching pipelines:", error);
      return [];
    }

    return (data || []) as unknown as Pipeline[];
  },

  async updatePipeline(pipelineId: string, updates: Partial<Pipeline>): Promise<Pipeline | null> {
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

  async deletePipeline(pipelineId: string): Promise<boolean> {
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

  /**
   * PIPELINE SESSION MANAGEMENT
   */

  async startPipelineSession(userId: string, pipelineId: string): Promise<PipelineSession | null> {
    const pipeline = await this.getPipeline(pipelineId);
    if (!pipeline || pipeline.steps.length === 0) {
      console.error("[Pipeline] Invalid pipeline or no steps");
      return null;
    }

    const firstStep = pipeline.steps[0];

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
      return null;
    }

    return data as PipelineSession;
  },

  async getPipelineSession(sessionId: string): Promise<PipelineSession | null> {
    const { data, error } = await supabase
      .from("pipeline_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (error) {
      console.error("[Pipeline] Error fetching session:", error);
      return null;
    }

    return data as PipelineSession;
  },

  async getUserActiveSessions(userId: string): Promise<PipelineSession[]> {
    const { data, error } = await supabase
      .from("pipeline_sessions")
      .select(`
        *,
        pipelines (
          name,
          description,
          type,
          estimated_duration_minutes
        )
      `)
      .eq("user_id", userId)
      .is("completed_at", null)
      .order("started_at", { ascending: false });

    if (error) {
      console.error("[Pipeline] Error fetching active sessions:", error);
      return [];
    }

    return (data || []) as unknown as PipelineSession[];
  },

  /**
   * STEP EXECUTION ENGINE
   */

  async executeStep(
    sessionId: string,
    stepInput?: any
  ): Promise<StepExecutionResult> {
    try {
      const session = await this.getPipelineSession(sessionId);
      if (!session) {
        return { success: false, error: "Session not found" };
      }

      const pipeline = await this.getPipeline(session.pipeline_id);
      if (!pipeline) {
        return { success: false, error: "Pipeline not found" };
      }

      const currentStep = pipeline.steps.find(s => s.id === session.current_step_id);
      if (!currentStep) {
        return { success: false, error: "Current step not found" };
      }

      console.log(`[Pipeline] Executing step: ${currentStep.title} (${currentStep.type})`);

      // Execute step based on type
      let result: StepExecutionResult;

      switch (currentStep.type) {
        case "ai_chat":
        case "ai_insight":
          result = await this.executeAIStep(session, currentStep, stepInput);
          break;
        
        case "practice_recommendation":
          result = await this.executePracticeRecommendation(session, currentStep);
          break;
        
        case "meditation":
        case "affirmation":
        case "visualization":
        case "gratitude":
          result = await this.executePracticeStep(session, currentStep, stepInput);
          break;
        
        case "journaling":
        case "reflection":
        case "goal_setting":
        case "action_planning":
          result = await this.executeReflectionStep(session, currentStep, stepInput);
          break;
        
        default:
          result = { success: true, data: stepInput };
      }

      // Update session with step results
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

  private async executeAIStep(
    session: PipelineSession,
    step: PipelineStep,
    userInput?: string
  ): Promise<StepExecutionResult> {
    const prompt = step.ai_prompt || userInput || "Continue the conversation";

    const aiResponse = await unifiedAIBrain.processMessage(
      prompt,
      session.user_id,
      {
        sessionId: session.id,
        pillarSlug: step.content_filters?.pillar_id,
        forceTask: this.mapStepTypeToTask(step.type)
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
  },

  private async executePracticeRecommendation(
    session: PipelineSession,
    step: PipelineStep
  ): Promise<StepExecutionResult> {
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
  },

  private async executePracticeStep(
    session: PipelineSession,
    step: PipelineStep,
    completionData?: any
  ): Promise<StepExecutionResult> {
    // Practice steps are typically completed in the UI
    // We just record that they were completed
    return {
      success: true,
      data: {
        step_type: step.type,
        completed: true,
        completion_data: completionData
      }
    };
  },

  private async executeReflectionStep(
    session: PipelineSession,
    step: PipelineStep,
    userResponse?: string
  ): Promise<StepExecutionResult> {
    if (!userResponse) {
      return {
        success: false,
        error: "User response required for reflection step"
      };
    }

    // Use AI to analyze the reflection
    const aiResponse = await unifiedAIBrain.processMessage(
      `User reflection on "${step.title}": ${userResponse}`,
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
  },

  private async progressToNextStep(
    session: PipelineSession,
    completedStep: PipelineStep,
    result: StepExecutionResult
  ): Promise<void> {
    const pipeline = await this.getPipeline(session.pipeline_id);
    if (!pipeline) return;

    // Update session state
    const newState = {
      ...session.state,
      completed_steps: [...session.state.completed_steps, completedStep.id],
      step_data: {
        ...session.state.step_data,
        [completedStep.id]: result.data
      },
      ai_context: result.ai_response 
        ? [...session.state.ai_context, result.ai_response].slice(-5)
        : session.state.ai_context
    };

    // Determine next step
    let nextStepIndex = session.current_step_index + 1;
    let nextStepId: string | undefined;

    // Check for conditional branching
    if (completedStep.next_step_conditions && completedStep.next_step_conditions.length > 0) {
      for (const condition of completedStep.next_step_conditions) {
        if (this.evaluateCondition(condition.condition, result, session)) {
          nextStepId = condition.next_step_id;
          nextStepIndex = pipeline.steps.findIndex(s => s.id === nextStepId);
          break;
        }
      }
    }

    // If no conditional match, use sequential progression
    if (!nextStepId && nextStepIndex < pipeline.steps.length) {
      nextStepId = pipeline.steps[nextStepIndex].id;
    }

    // Update session
    const updates: Partial<PipelineSession> = {
      state: newState,
      current_step_index: nextStepIndex,
      current_step_id: nextStepId
    };

    // If no more steps, mark as completed
    if (!nextStepId || nextStepIndex >= pipeline.steps.length) {
      updates.completed_at = new Date().toISOString();
    }

    await supabase
      .from("pipeline_sessions")
      .update(updates)
      .eq("id", session.id);
  },

  private evaluateCondition(
    condition: string,
    result: StepExecutionResult,
    session: PipelineSession
  ): boolean {
    // Simple condition evaluation
    // Can be expanded with more complex logic
    try {
      // Example conditions:
      // - "ai_confidence > 0.8"
      // - "data.completed === true"
      // - "step_data.previous_step.score > 5"
      
      const context = {
        ai_confidence: result.data?.ai_confidence || 0,
        data: result.data || {},
        step_data: session.state.step_data,
        completed_steps: session.state.completed_steps
      };

       
      return new Function('context', `with(context) { return ${condition}; }`)(context);
    } catch (error) {
      console.error("[Pipeline] Condition evaluation error:", error);
      return false;
    }
  },

  private mapStepTypeToTask(stepType: PipelineStepType): CoachingTask {
    const mapping: Record<PipelineStepType, CoachingTask> = {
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
      practice_recommendation: "practice_recommendation"
    };

    return mapping[stepType] || "general_chat";
  },

  /**
   * ANALYTICS AND REPORTING
   */

  async getPipelineAnalytics(pipelineId: string): Promise<{
    total_sessions: number;
    completed_sessions: number;
    completion_rate: number;
    average_duration_minutes: number;
    drop_off_points: { step_id: string; count: number }[];
  }> {
    const { data: sessions, error } = await supabase
      .from("pipeline_sessions")
      .select("*")
      .eq("pipeline_id", pipelineId);

    if (error || !sessions) {
      return {
        total_sessions: 0,
        completed_sessions: 0,
        completion_rate: 0,
        average_duration_minutes: 0,
        drop_off_points: []
      };
    }

    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.completed_at).length;
    const completionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;

    // Calculate average duration for completed sessions using reduce for type safety
    const completedDurations = sessions.reduce((acc: number[], session) => {
      if (session.completed_at && session.started_at) {
        const start = new Date(session.started_at).getTime();
        const end = new Date(session.completed_at).getTime();
        
        // Ensure dates are valid before calculating duration
        if (!isNaN(start) && !isNaN(end)) {
          const duration = (end - start) / (1000 * 60); // duration in minutes
          if (duration > 0) {
            acc.push(duration);
          }
        }
      }
      return acc;
    }, []);

    const averageDuration = completedDurations.length > 0
      ? completedDurations.reduce((a, b) => a + b, 0) / completedDurations.length
      : 0;

    // Find drop-off points
    const dropOffMap = new Map<string, number>();
    sessions
      .filter(s => !s.completed_at && s.current_step_id)
      .forEach(s => {
        const currentCount = dropOffMap.get(s.current_step_id) || 0;
        dropOffMap.set(s.current_step_id, currentCount + 1);
      });

    const dropOffPoints = Array.from(dropOffMap.entries())
      .map(([step_id, count]) => ({ step_id, count }))
      .sort((a, b) => b.count - a.count);

    return {
      total_sessions: totalSessions,
      completed_sessions: completedSessions,
      completion_rate: Math.round(completionRate * 10) / 10,
      average_duration_minutes: Math.round(averageDuration * 10) / 10,
      drop_off_points: dropOffPoints
    };
  },

  /**
   * PRESET PIPELINES (Quick Start Templates)
   */

  getDailyRoutinePipeline(): Omit<Pipeline, "id" | "created_at" | "created_by"> {
    return {
      name: "Daily Transformation Routine",
      description: "Start your day with a powerful sequence of practices to align your mind, emotions, and energy.",
      type: "daily_routine",
      estimated_duration_minutes: 25,
      is_active: true,
      steps: [
        {
          id: "step-1",
          order: 1,
          type: "meditation",
          title: "Morning Centering Meditation",
          description: "Ground yourself and set intentions for the day",
          duration_minutes: 10,
          completion_criteria: { type: "content_completed" }
        },
        {
          id: "step-2",
          order: 2,
          type: "affirmation",
          title: "Power Affirmations",
          description: "Declare your truth and align with your highest self",
          duration_minutes: 5,
          completion_criteria: { type: "user_confirm" }
        },
        {
          id: "step-3",
          order: 3,
          type: "visualization",
          title: "Vision Manifestation",
          description: "See your goals as already achieved",
          duration_minutes: 5,
          completion_criteria: { type: "content_completed" }
        },
        {
          id: "step-4",
          order: 4,
          type: "reflection",
          title: "Daily Intention",
          description: "What is your ONE priority for today?",
          duration_minutes: 5,
          ai_prompt: "Help the user clarify their top priority for today and create an actionable plan.",
          completion_criteria: { type: "user_confirm" }
        }
      ]
    };
  },

  getTransformationPipeline(): Omit<Pipeline, "id" | "created_at" | "created_by"> {
    return {
      name: "Deep Transformation Journey",
      description: "A comprehensive journey to identify blocks, gain insights, and create lasting change.",
      type: "transformation",
      estimated_duration_minutes: 45,
      is_active: true,
      steps: [
        {
          id: "step-1",
          order: 1,
          type: "journaling",
          title: "Current State Assessment",
          description: "Where are you right now? What's working and what's not?",
          duration_minutes: 10,
          ai_prompt: "Help the user honestly assess their current situation without judgment.",
          completion_criteria: { type: "user_confirm" }
        },
        {
          id: "step-2",
          order: 2,
          type: "ai_insight",
          title: "AI Insight Analysis",
          description: "Let's analyze patterns and identify opportunities",
          duration_minutes: 5,
          ai_prompt: "Based on what the user shared, provide deep insights about patterns, limiting beliefs, and opportunities for growth.",
          completion_criteria: { type: "ai_approval" }
        },
        {
          id: "step-3",
          order: 3,
          type: "practice_recommendation",
          title: "Recommended Practice",
          description: "Here's a practice to help you shift",
          duration_minutes: 15,
          completion_criteria: { type: "content_completed" }
        },
        {
          id: "step-4",
          order: 4,
          type: "goal_setting",
          title: "Action Commitments",
          description: "What specific actions will you take?",
          duration_minutes: 10,
          ai_prompt: "Help the user create 3 specific, measurable action commitments based on their insights.",
          completion_criteria: { type: "user_confirm" }
        },
        {
          id: "step-5",
          order: 5,
          type: "reflection",
          title: "Integration & Next Steps",
          description: "What did you learn? How will you stay accountable?",
          duration_minutes: 5,
          ai_prompt: "Help the user integrate their insights and create an accountability plan.",
          completion_criteria: { type: "user_confirm" }
        }
      ]
    };
  },

  async getTodayStats(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: sessions } = await supabase
      .from("pipeline_sessions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "completed")
      .gte("completed_at", today.toISOString());

    const completedSessions = sessions?.length || 0;
    
    const totalMinutes = sessions?.reduce((sum, session) => {
      return sum + (session.state?.total_duration || 0);
    }, 0) || 0;

    const { data: allSessions } = await supabase
      .from("pipeline_sessions")
      .select("completed_at")
      .eq("user_id", userId)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(30);

    let streak = 0;
    if (allSessions && allSessions.length > 0) {
      const dates = allSessions.map(s => new Date(s.completed_at!).toDateString());
      const uniqueDates = [...new Set(dates)];
      
      for (let i = 0; i < uniqueDates.length; i++) {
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

    const { data: weekSessions } = await supabase
      .from("pipeline_sessions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "completed")
      .gte("completed_at", weekStart.toISOString());

    const weekProgress = Math.min(((weekSessions?.length || 0) / 7) * 100, 100);

    return {
      completedSessions,
      totalMinutes: Math.round(totalMinutes),
      streak,
      weekProgress: Math.round(weekProgress)
    };
  },

  async getCompletionStats(userId: string) {
    const { data: allSessions } = await supabase
      .from("pipeline_sessions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "completed");

    const totalSessions = allSessions?.length || 0;
    
    const totalTime = allSessions?.reduce((sum, session) => {
      return sum + (session.state?.total_duration || 0);
    }, 0) || 0;

    const { data: recentSessions } = await supabase
      .from("pipeline_sessions")
      .select("completed_at")
      .eq("user_id", userId)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(30);

    let streak = 0;
    if (recentSessions && recentSessions.length > 0) {
      const dates = recentSessions.map(s => new Date(s.completed_at!).toDateString());
      const uniqueDates = [...new Set(dates)];
      
      for (let i = 0; i < uniqueDates.length; i++) {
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

    const achievements: string[] = [];
    
    if (totalSessions === 1) achievements.push("First Steps - Completed your first program");
    if (totalSessions === 10) achievements.push("Dedicated Practitioner - 10 programs completed");
    if (totalSessions === 50) achievements.push("Transformation Master - 50 programs completed");
    if (streak === 7) achievements.push("Week Warrior - 7 day streak");
    if (streak === 30) achievements.push("Monthly Maven - 30 day streak");
    if (totalTime >= 60) achievements.push("Hour of Power - 60+ minutes practiced");
    if (totalTime >= 300) achievements.push("Time Traveler - 5+ hours invested");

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
  ): Promise<string> {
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

      const response = await unifiedAIBrain.chat(userId, context, sessionId);
      return response;
    } catch (error) {
      console.error("Error getting AI insight:", error);
      return "Thank you for sharing. Your reflection shows genuine engagement with this practice.";
    }
  },

  async listPipelines(): Promise<Pipeline[]> {
    return this.getAllPipelines({ is_active: true });
  },

  async startSession(userId: string, pipelineId: string): Promise<PipelineSession> {
    const session = await this.startPipelineSession(userId, pipelineId);
    if (!session) {
      throw new Error("Failed to start pipeline session");
    }
    return session;
  },

  async getSession(sessionId: string): Promise<PipelineSession | null> {
    return this.getPipelineSession(sessionId);
  },

  async getActiveSessions(userId: string): Promise<PipelineSession[]> {
    const sessions = await this.getUserActiveSessions(userId);
    return sessions.map(s => ({
      ...s,
      status: s.completed_at ? "completed" : "active",
      completed_steps: Array.isArray(s.state?.completed_steps) ? s.state.completed_steps : []
    } as PipelineSession));
  },

  async completeStep(
    sessionId: string,
    stepId: string,
    stepData: Record<string, any>
  ): Promise<PipelineSession> {
    const session = await this.getPipelineSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    const pipeline = await this.getPipeline(session.pipeline_id);
    if (!pipeline) {
      throw new Error("Pipeline not found");
    }

    const currentStepIndex = pipeline.steps.findIndex(s => s.id === stepId);
    if (currentStepIndex === -1) {
      throw new Error("Step not found");
    }

    const newCompletedSteps = [...(session.state?.completed_steps || []), stepId];
    const nextStepIndex = currentStepIndex + 1;
    const isCompleted = nextStepIndex >= pipeline.steps.length;

    const updates: any = {
      state: {
        ...session.state,
        completed_steps: newCompletedSteps,
        step_data: {
          ...(session.state?.step_data || {}),
          [stepId]: stepData
        },
        total_duration: (session.state?.total_duration || 0) + (pipeline.steps[currentStepIndex].duration || 0)
      },
      current_step_index: nextStepIndex,
      current_step_id: isCompleted ? null : pipeline.steps[nextStepIndex]?.id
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

    return {
      ...data,
      status: data.completed_at ? "completed" : "active",
      completed_steps: newCompletedSteps
    } as PipelineSession;
  }
};
