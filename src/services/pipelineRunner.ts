
import { dailyExercisePipelineService, PipelineResult } from "./dailyExercisePipelineService";

/**
 * Available pipeline types
 */
export type PipelineType = "DailyExercise";

/**
 * Pipeline runner - unified interface for all pipelines
 */
export const pipelineRunner = {
  /**
   * Start a pipeline by name
   */
  async startPipeline(
    pipelineName: PipelineType,
    userId: string,
    initialContext?: Record<string, any>
  ): Promise<PipelineResult> {
    switch (pipelineName) {
      case "DailyExercise":
        return dailyExercisePipelineService.startPipeline(
          userId,
          initialContext?.mood
        );
      default:
        throw new Error(`Unknown pipeline: ${pipelineName}`);
    }
  },

  /**
   * Process a step in an active pipeline
   */
  async processStep(
    pipelineName: PipelineType,
    sessionId: string,
    userInput?: string
  ): Promise<PipelineResult> {
    switch (pipelineName) {
      case "DailyExercise":
        return dailyExercisePipelineService.processStep(sessionId, userInput);
      default:
        throw new Error(`Unknown pipeline: ${pipelineName}`);
    }
  },

  /**
   * Get pipeline information
   */
  getPipelineInfo(pipelineName: PipelineType) {
    switch (pipelineName) {
      case "DailyExercise":
        return {
          name: "DailyExercise",
          title: "Daily Wealth Exercise",
          description: "A comprehensive daily practice combining meditation, affirmations, mental exercises, journaling, and wealth alignment.",
          steps: dailyExercisePipelineService.getPipelineSteps(),
          duration: "10-15 minutes"
        };
      default:
        throw new Error(`Unknown pipeline: ${pipelineName}`);
    }
  }
};

/**
 * Convenience function for running DailyExercise pipeline
 */
export async function runPipeline(
  pipelineName: PipelineType,
  userId: string,
  initialContext?: Record<string, any>
): Promise<PipelineResult> {
  return pipelineRunner.startPipeline(pipelineName, userId, initialContext);
}
