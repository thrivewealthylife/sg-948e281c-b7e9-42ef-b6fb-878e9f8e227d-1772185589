import { Runner, withTrace, AgentInputItem } from "@openai/agents";
import { OpenAIProvider } from "@openai/agents";

/**
 * TWL AI Coach Agent - Uses OpenAI Agent from Dashboard
 * Agent ID is configured in environment variables
 */

export type WorkflowInput = { 
  input_as_text: string;
  history?: AgentInputItem[];
  userId?: string;
};

// Main code entrypoint
export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace("TWL AI Coach", async () => {
    // Get the agent ID from environment variables
    const agentId = process.env.OPENAI_AGENT_ID_TWL_COACH;
    
    if (!agentId) {
      throw new Error("OPENAI_AGENT_ID_TWL_COACH not configured in environment variables");
    }

    // Construct history: combine previous history with current input
    const conversationHistory: AgentInputItem[] = [
      ...(workflow.history || []),
      { role: "user", content: [{ type: "input_text", text: workflow.input_as_text }] } as AgentInputItem
    ];

    // Create OpenAI provider and get the agent from OpenAI
    const provider = new OpenAIProvider({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Get the agent from OpenAI using the agent ID
    const twlAiCoach = await provider.agent(agentId);

    const runner = new Runner({
      traceMetadata: {
        __trace_source__: "agent-builder",
        workflow_id: "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b",
        user_id: workflow.userId || "anonymous"
      }
    });

    const twlAiCoachResultTemp = await runner.run(
      twlAiCoach,
      [...conversationHistory]
    );

    if (!twlAiCoachResultTemp.finalOutput) {
        // Fallback if finalOutput is not set directly
        const lastMessage = twlAiCoachResultTemp.newItems.findLast(item => item.type === 'message_output_item');
        if (lastMessage && 'content' in lastMessage) {
            return { output_text: lastMessage.content };
        }
        
        return { output_text: "I'm here, but I couldn't generate a response just now." };
    }

    const twlAiCoachResult = {
      output_text: twlAiCoachResultTemp.finalOutput ?? ""
    };
    
    return twlAiCoachResult;
  });
}