import { twlAgentWorkflow } from "./twlAgentWorkflow";
import type { SessionMessage } from "./journeySessionService";

export interface JourneyStep {
  number: number;
  type: "meditation" | "affirmation" | "visualization" | "innercise" | "reflection" | "integration";
  name: string;
  description?: string;
  duration_minutes?: number;
}

export interface JourneyContext {
  journeyTheme: string;
  journeyTitle: string;
  currentStep: JourneyStep;
  previousMessages: SessionMessage[];
  userName: string;
}

export interface JourneyGuidanceResponse {
  guidance: string;
  suggestedDuration?: number;
}

/**
 * Journey Agent Service
 * Handles AI-powered guidance generation for transformation journeys
 */
export const journeyAgentService = {
  /**
   * Generate personalized guidance for a journey step using the Journey Guide agent
   */
  async generateStepGuidance(context: JourneyContext): Promise<JourneyGuidanceResponse> {
    try {
      console.log("[Journey Agent] Generating guidance for:", {
        journey: context.journeyTheme,
        step: context.currentStep.number,
        type: context.currentStep.type,
        user: context.userName
      });

      // Build context message for the agent
      const contextMessage = this.buildContextMessage(context);

      // Call the Journey Guide agent through the workflow
      const result = await twlAgentWorkflow({
        input_as_text: contextMessage
      });

      if (!result || !result.response) {
        throw new Error("No response from Journey Guide agent");
      }

      console.log("[Journey Agent] Generated guidance length:", result.response.length);

      return {
        guidance: result.response,
        suggestedDuration: context.currentStep.duration_minutes
      };
    } catch (error) {
      console.error("[Journey Agent] Error generating guidance:", error);
      throw new Error("Failed to generate journey guidance");
    }
  },

  /**
   * Build the context message for the Journey Guide agent
   */
  buildContextMessage(context: JourneyContext): string {
    const parts: string[] = [];

    // Journey theme and step info
    parts.push(`JOURNEY: ${context.journeyTheme}`);
    parts.push(`JOURNEY_TITLE: ${context.journeyTitle}`);
    parts.push(`STEP_NUMBER: ${context.currentStep.number}`);
    parts.push(`STEP_TYPE: ${context.currentStep.type}`);
    parts.push(`STEP_NAME: ${context.currentStep.name}`);
    
    if (context.currentStep.description) {
      parts.push(`STEP_DESCRIPTION: ${context.currentStep.description}`);
    }

    // User info
    parts.push(`USER_NAME: ${context.userName}`);

    // Previous step responses (if any)
    if (context.previousMessages && context.previousMessages.length > 0) {
      parts.push("\nPREVIOUS_STEPS:");
      
      const userMessages = context.previousMessages.filter(m => m.role === "user");
      userMessages.forEach((msg, idx) => {
        if (msg.step) {
          parts.push(`Step ${msg.step}: ${msg.content}`);
        } else {
          parts.push(`Response ${idx + 1}: ${msg.content}`);
        }
      });
    }

    // Request for guidance
    parts.push("\nPlease provide guidance for this step.");

    return parts.join("\n");
  },

  /**
   * Validate that a journey step is properly formatted
   */
  validateStep(step: JourneyStep): boolean {
    if (!step.number || step.number < 1) {
      console.error("[Journey Agent] Invalid step number:", step.number);
      return false;
    }

    const validTypes = ["meditation", "affirmation", "visualization", "innercise", "reflection", "integration"];
    if (!validTypes.includes(step.type)) {
      console.error("[Journey Agent] Invalid step type:", step.type);
      return false;
    }

    if (!step.name || step.name.trim().length === 0) {
      console.error("[Journey Agent] Invalid step name:", step.name);
      return false;
    }

    return true;
  },

  /**
   * Generate a welcome message for a new journey session
   */
  async generateWelcomeMessage(journeyTheme: string, journeyTitle: string, userName: string): Promise<string> {
    try {
      const contextMessage = `JOURNEY: ${journeyTheme}
JOURNEY_TITLE: ${journeyTitle}
USER_NAME: ${userName}
STEP_NUMBER: 0
STEP_TYPE: welcome

Please provide a warm welcome message for this transformation journey. Acknowledge the courage it takes to begin this journey and set a supportive, encouraging tone for what's ahead.`;

      const result = await twlAgentWorkflow({
        input_as_text: contextMessage
      });

      return result?.response || `Welcome to your ${journeyTitle} journey, ${userName}. Let's begin this transformative experience together.`;
    } catch (error) {
      console.error("[Journey Agent] Error generating welcome message:", error);
      return `Welcome to your ${journeyTitle} journey, ${userName}. Let's begin this transformative experience together.`;
    }
  },

  /**
   * Generate a completion message for a finished journey
   */
  async generateCompletionMessage(
    journeyTheme: string,
    journeyTitle: string,
    userName: string,
    completedSteps: SessionMessage[]
  ): Promise<string> {
    try {
      const contextMessage = `JOURNEY: ${journeyTheme}
JOURNEY_TITLE: ${journeyTitle}
USER_NAME: ${userName}
STEP_NUMBER: COMPLETE
STEP_TYPE: completion

COMPLETED_STEPS:
${completedSteps.map((msg, idx) => `Step ${idx + 1}: ${msg.content.substring(0, 100)}...`).join("\n")}

Please provide a meaningful completion message that celebrates their journey completion and encourages continued growth.`;

      const result = await twlAgentWorkflow({
        input_as_text: contextMessage
      });

      return result?.response || `Congratulations, ${userName}! You've completed your ${journeyTitle} journey. Take a moment to honor the growth you've experienced.`;
    } catch (error) {
      console.error("[Journey Agent] Error generating completion message:", error);
      return `Congratulations, ${userName}! You've completed your ${journeyTitle} journey. Take a moment to honor the growth you've experienced.`;
    }
  }
};