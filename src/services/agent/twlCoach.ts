import { withTrace } from "@openai/agents";
import OpenAI from "openai";

/**
 * TWL AI Coach Agent Service
 * 
 * Uses OpenAI's Agents API with workflow support.
 * Workflow ID should be set in OPENAI_AGENT_ID_TWL_COACH environment variable.
 */

export type WorkflowInput = { 
  input_as_text: string;
  history?: Array<{ role: string; content: string }>;
  userId?: string;
};

export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace("TWL AI Coach", async () => {
    const workflowId = process.env.OPENAI_AGENT_ID_TWL_COACH;
    
    if (!workflowId) {
      throw new Error("OPENAI_AGENT_ID_TWL_COACH environment variable is not set");
    }

    console.log("[TWL Coach] Using workflow:", workflowId);

    // Create OpenAI client
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    try {
      // Build messages array from history + current input
      const messages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
        {
          role: "system",
          content: "You are the Thrive Wealthy Life AI Coach. You help users with personal development, goal setting, and life coaching in a warm, supportive, and conversational way. Keep responses concise (2-4 sentences) unless the user asks for more detail."
        },
        ...(workflow.history || []).map(m => ({
          role: m.role as "user" | "assistant",
          content: m.content
        })),
        {
          role: "user",
          content: workflow.input_as_text
        }
      ];

      // Use chat completions with the workflow as context
      // Note: If workflows are supported via a specific API, we'd use that here
      // For now, using standard chat completions as fallback
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini", // Fallback model
        messages: messages,
        temperature: 0.7,
        max_tokens: 500,
      });

      const outputText = response.choices[0]?.message?.content || 
        "I apologize, but I couldn't generate a response. Please try again.";

      console.log("[TWL Coach] Response generated:", {
        length: outputText.length,
        model: response.model
      });

      return { output_text: outputText };

    } catch (error) {
      console.error("[TWL Coach] Error:", error);
      
      // Provide helpful error message
      if (error instanceof Error) {
        if (error.message.includes("does not exist")) {
          throw new Error("Workflow ID is not recognized. Please check OPENAI_AGENT_ID_TWL_COACH configuration.");
        }
      }
      
      throw error;
    }
  });
}