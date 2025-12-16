import { OpenAI } from "openai";
import type { AgentInputItem } from "@openai/agents";

/**
 * TWL AI Coach Agent Service
 * 
 * Uses Agent Builder workflow via OpenAI Assistants API.
 * The workflow is configured in Agent Builder, not in code.
 */

// Get workflow/assistant ID from environment
const WORKFLOW_ID = process.env.OPENAI_AGENT_ID_TWL_COACH;

if (!WORKFLOW_ID) {
  throw new Error("OPENAI_AGENT_ID_TWL_COACH environment variable is required");
}

console.log("[TWL Coach] Using workflow ID:", WORKFLOW_ID);

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export type WorkflowInput = { 
  input_as_text: string;
  history?: AgentInputItem[];
};

/**
 * Run the TWL AI Coach workflow using OpenAI Assistants API
 * 
 * @param workflow - Input containing the user message and optional conversation history
 * @returns The agent's response
 */
export const runWorkflow = async (workflow: WorkflowInput) => {
  try {
    console.log("[TWL Coach] Running workflow", WORKFLOW_ID);

    // Create a thread for the conversation
    const thread = await openai.beta.threads.create();

    // Add the user message to the thread
    await openai.beta.threads.messages.create(thread.id, {
      role: "user",
      content: workflow.input_as_text,
    });

    // Run the assistant
    const run = await openai.beta.threads.runs.createAndPoll(thread.id, {
      assistant_id: WORKFLOW_ID,
    });

    if (run.status === 'completed') {
      // Retrieve the assistant's response
      const messages = await openai.beta.threads.messages.list(thread.id);
      const lastMessage = messages.data[0];
      
      if (lastMessage.role === 'assistant' && lastMessage.content[0].type === 'text') {
        const responseText = lastMessage.content[0].text.value;
        
        console.log("[TWL Coach] ✅ Workflow completed successfully");
        
        return {
          output_text: responseText,
          newItems: []
        };
      }
    }

    throw new Error(`Workflow run failed with status: ${run.status}`);

  } catch (error) {
    console.error("[TWL Coach] ❌ Error:", error);
    throw error;
  }
};