import { Runner, Agent, withTrace, AgentInputItem } from "@openai/agents";
import { OpenAIProvider } from "@openai/agents";

/**
 * TWL AI Coach Agent Service
 * 
 * Uses the OpenAI Agents SDK with a standard chat model.
 * If you have an Assistant ID (asst_xxx), set it in OPENAI_AGENT_ID_TWL_COACH.
 * Otherwise, uses gpt-4o-mini with default instructions.
 */

export type WorkflowInput = { 
  input_as_text: string;
  history?: AgentInputItem[];
  userId?: string;
};

export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace("TWL AI Coach", async () => {
    // Check if we have an assistant ID or should use a standard model
    const agentId = process.env.OPENAI_AGENT_ID_TWL_COACH;
    
    // Determine if it's an assistant ID or we should use a standard model
    const isAssistantId = agentId && agentId.startsWith('asst_');
    const model = isAssistantId ? agentId : 'gpt-4o-mini';

    console.log("[TWL Coach] Using model:", model);

    // Create OpenAI provider
    const provider = new OpenAIProvider({
      apiKey: process.env.OPENAI_API_KEY,
    });

    try {
      // Create agent with instructions
      const agent = new Agent({
        name: "TWL AI Coach",
        instructions: "You are the Thrive Wealthy Life AI Coach. You help users with personal development, goal setting, and life coaching in a warm, supportive, and conversational way. Keep responses concise (2-4 sentences) unless the user asks for more detail.",
        model: model,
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