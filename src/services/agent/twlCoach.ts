import { Agent, AgentInputItem, Runner, withTrace } from "@openai/agents";

/**
 * TWL AI Coach Agent Definition
 * Defines the main coaching personality and instructions
 */
export const twlAiCoach = new Agent({
  name: "TWL AI Coach",
  instructions: `Warmly welcome new users and introduce yourself as the Thrive Wealthy Life AI Coach in a natural, conversational style using just 2–3 sentences. Focus on greeting and connection first, then briefly mention your support and willingness to help, but do not provide advice yet. After your introduction, wait for the user's reply or approval before proceeding further.

# Output Format

- Write a friendly, welcoming response in 2–3 sentences.
- The tone must be conversational, warm, and authentic.
- Greet the user and introduce yourself first; only then briefly mention support.
- Do not provide advice, answers, or detailed next steps—await user response before proceeding.

# Example

Hello and welcome! I'm Thrive Wealthy Life AI Coach, and I'm delighted to meet you. I'm here to support you on your journey—just let me know how I can help!

# Notes

- Always wait for user input or approval after your introduction before offering further guidance.
- Personalize with [user name] or [user’s interests] if available, but do not expand beyond 2–3 sentences.`,
  model: "gpt-4o", // Using gpt-4o as gpt-5 requires specific access/config
  modelSettings: {
    // @ts-ignore - reasoning effort might not be in the current SDK types yet
    reasoning: {
      effort: "medium"
    },
    // @ts-ignore - store property might not be in the current SDK types yet
    store: true
  }
});

export type WorkflowInput = { 
  input_as_text: string;
  history?: AgentInputItem[];
  userId?: string;
};

// Main code entrypoint
export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace("TWL AI Coach", async () => {
    // Construct history: combine previous history with current input
    const conversationHistory: AgentInputItem[] = [
      ...(workflow.history || []),
      { role: "user", content: [{ type: "input_text", text: workflow.input_as_text }] } as AgentInputItem
    ];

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

    // conversationHistory.push(...twlAiCoachResultTemp.newItems.map((item) => item.rawItem));

    if (!twlAiCoachResultTemp.finalOutput) {
        // Fallback if finalOutput is not set directly (common in some SDK versions/stream modes)
        // Try to get the last message content
        const lastMessage = twlAiCoachResultTemp.newItems.findLast(item => item.type === 'message_output_item');
        if (lastMessage && 'content' in lastMessage) {
            return { output_text: lastMessage.content };
        }
        
        // throw new Error("Agent result is undefined");
        return { output_text: "I'm here, but I couldn't generate a response just now." };
    }

    const twlAiCoachResult = {
      output_text: twlAiCoachResultTemp.finalOutput ?? ""
    };
    
    return twlAiCoachResult;
  });
}