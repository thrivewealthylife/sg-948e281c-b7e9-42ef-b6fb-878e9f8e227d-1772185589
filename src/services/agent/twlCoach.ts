import { Agent, AgentInputItem, Runner, withTrace } from "@openai/agents";

/**
 * TWL AI Coach Agent Service
 * 
 * Uses OpenAI's Agents SDK with workflow configured in Agent Builder.
 * All instructions, reasoning, and behavior are defined in the agent flow.
 */

// Get workflow ID from environment
const WORKFLOW_ID = process.env.OPENAI_AGENT_ID_TWL_COACH;

if (!WORKFLOW_ID) {
  throw new Error("OPENAI_AGENT_ID_TWL_COACH environment variable is required");
}

console.log("[TWL Coach] Using workflow ID:", WORKFLOW_ID);

// Minimal agent configuration - workflow handles everything
const twlAiCoach = new Agent({
  name: "TWL AI Coach"
});

export type WorkflowInput = { 
  input_as_text: string;
  history?: AgentInputItem[];
};

/**
 * Run the TWL AI Coach workflow
 * 
 * @param workflow - Input containing the user message and optional conversation history
 * @returns The agent's response
 */
export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace("TWL AI Coach", async () => {
    // Build conversation history
    const conversationHistory: AgentInputItem[] = [
      // Include previous history if provided
      ...(workflow.history || []),
      // Add current user input
      { 
        role: "user", 
        content: [{ type: "input_text", text: workflow.input_as_text }] 
      }
    ];

    // Create runner with workflow trace metadata
    const runner = new Runner({
      traceMetadata: {
        __trace_source__: "agent-builder",
        workflow_id: WORKFLOW_ID
      }
    });

    console.log("[TWL Coach] Running workflow", WORKFLOW_ID, "with", conversationHistory.length, "history items");

    // Run the agent
    const twlAiCoachResultTemp = await runner.run(
      twlAiCoach,
      conversationHistory
    );

    // Extract final output
    if (!twlAiCoachResultTemp.finalOutput) {
      console.error("[TWL Coach] No final output from agent");
      throw new Error("Agent result is undefined");
    }

    console.log("[TWL Coach] ✅ Workflow completed successfully");

    // Return the response
    return {
      output_text: String(twlAiCoachResultTemp.finalOutput),
      newItems: twlAiCoachResultTemp.newItems
    };
  });
};