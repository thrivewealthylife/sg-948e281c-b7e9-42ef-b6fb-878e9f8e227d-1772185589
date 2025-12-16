import { Runner, Agent, withTrace, AgentInputItem } from "@openai/agents";
import { OpenAIProvider } from "@openai/agents";

/**
 * TWL AI Coach Agent Service
 * 
 * Uses the OpenAI Agents SDK with a Workflow configured in the dashboard.
 * - Workflow ID: From OPENAI_AGENT_ID_TWL_COACH environment variable
 * - Model: Defined in Dashboard (Workflow settings)
 * - Instructions: Defined in Dashboard
 * - Tools: Defined in Dashboard
 */

export type WorkflowInput = { 
  input_as_text: string;
  history?: AgentInputItem[];
  userId?: string;
};

export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace("TWL AI Coach", async () => {
    const workflowId = process.env.OPENAI_AGENT_ID_TWL_COACH;
    
    if (!workflowId) {
      throw new Error("OPENAI_AGENT_ID_TWL_COACH not configured in environment variables");
    }

    // Create OpenAI provider
    const provider = new OpenAIProvider({
      apiKey: process.env.OPENAI_API_KEY,
    });

    try {
      // Create a simple agent that uses the workflow settings
      // The workflow ID is passed as model since workflows are model configurations
      const agent = new Agent({
        name: "TWL AI Coach",
        instructions: "You are the Thrive Wealthy Life AI Coach. You help users with personal development, goal setting, and life coaching in a warm, supportive, and conversational way.",
        model: workflowId, // Use workflow ID as model identifier
      });

      // Prepare input - combine history with current message
      const input: AgentInputItem[] = [
        ...(workflow.history || []),
        {
          role: "user" as const,
          content: [{ type: "input_text" as const, text: workflow.input_as_text }]
        }
      ];

      // Create runner and execute
      const runner = new Runner({
        modelProvider: provider,
      });

      const result = await runner.run(agent, input);

      // Extract text output
      let outputText = "";
      
      if (result.finalOutput) {
        outputText = String(result.finalOutput);
      } else {
        // Fallback: get last message
        const lastMessage = result.newItems.findLast(
          (item) => item.type === "message_output_item"
        );
        if (lastMessage && "content" in lastMessage) {
          outputText = String(lastMessage.content);
        }
      }

      if (!outputText) {
        outputText = "I apologize, but I couldn't generate a response. Please try again.";
      }

      return { output_text: outputText };

    } catch (error) {
      console.error("[TWL Coach] Error:", error);
      throw error;
    }
  });
}