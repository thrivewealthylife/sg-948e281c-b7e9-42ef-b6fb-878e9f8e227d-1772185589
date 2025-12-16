import OpenAI from "openai";
import { withTrace, AgentInputItem } from "@openai/agents";

/**
 * TWL AI Coach Agent Service
 * 
 * Uses the OpenAI Assistants API to run the agent configured in the dashboard.
 * - Model: Defined in Dashboard (Assistant settings)
 * - Instructions: Defined in Dashboard
 * - Tools: Defined in Dashboard
 */

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export type WorkflowInput = { 
  input_as_text: string;
  history?: AgentInputItem[];
  userId?: string;
};

export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace("TWL AI Coach", async () => {
    const assistantId = process.env.OPENAI_AGENT_ID_TWL_COACH;
    
    if (!assistantId) {
      throw new Error("OPENAI_AGENT_ID_TWL_COACH not configured in environment variables");
    }

    try {
      // 1. Prepare messages for the Thread
      // We create a fresh thread with history for each request to ensure statelessness
      // while preserving context.
      const messages: OpenAI.Beta.Threads.ThreadCreateParams.Message[] = [];

      // Convert history
      if (workflow.history) {
        for (const item of workflow.history) {
          // Cast to any to handle the discriminated union type safely
          // (some types like tool calls don't have role/content in the same way)
          const msg = item as any;

          // Only support user and assistant roles for history
          if (msg.role === 'user' || msg.role === 'assistant') {
            let content = '';
            
            // Handle different content formats from AgentInputItem
            if (typeof msg.content === 'string') {
              content = msg.content;
            } else if (Array.isArray(msg.content)) {
              content = msg.content
                .map((c: any) => c.type === 'input_text' || c.type === 'output_text' || c.type === 'text' ? (c.text || '') : '')
                .join('');
            }

            if (content.trim()) {
              messages.push({
                role: msg.role,
                content: content
              });
            }
          }
        }
      }

      // Add the current user input
      messages.push({
        role: "user",
        content: workflow.input_as_text,
      });

      // 2. Create Thread and Run Assistant
      // createAndRunPoll automatically creates a thread, adds messages, runs the assistant,
      // and waits for completion.
      const run = await openai.beta.threads.createAndRunPoll({
        assistant_id: assistantId,
        thread: {
          messages: messages,
        },
        metadata: {
          user_id: workflow.userId || 'anonymous'
        }
      });

      if (run.status === 'completed') {
        // 3. Retrieve the response
        const threadMessages = await openai.beta.threads.messages.list(run.thread_id);
        
        // Get the latest message (first in the list)
        const lastMsg = threadMessages.data[0];
        
        if (lastMsg && lastMsg.role === 'assistant') {
          // Extract text content
          const contentPart = lastMsg.content.find(c => c.type === 'text');
          if (contentPart && contentPart.type === 'text') {
            return { output_text: contentPart.text.value };
          }
        }
        
        return { output_text: "(No text response generated)" };
      } else {
        console.error("[TWL Coach] Run failed:", run.status, run.last_error);
        return { output_text: "I apologize, but I encountered an issue processing your request. Please try again." };
      }

    } catch (error) {
      console.error("[TWL Coach] Error:", error);
      throw error;
    }
  });
}