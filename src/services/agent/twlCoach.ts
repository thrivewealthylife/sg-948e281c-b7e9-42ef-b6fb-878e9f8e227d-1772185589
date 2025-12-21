import { Runner, withTrace } from "@openai/agents";

/**
 * TWL AI COACH - REMOTE AGENT BUILDER WORKFLOW
 * 
 * This service calls your OpenAI Agent Builder workflow EXACTLY as configured.
 * No local model settings, no reasoning configuration, no instructions override.
 * 
 * Everything is managed in Agent Builder:
 * - Workflow ID: wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b
 * - All agents, instructions, models, tools are in Agent Builder
 * - This code only handles the API call and streaming
 */

// Safe logging only
console.log("[TWL Coach Init] 🔧 Remote workflow configuration:", {
  workflowId: process.env.OPENAI_AGENT_ID_TWL_COACH || "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b",
  nodeEnv: process.env.NODE_ENV,
});

export type WorkflowInput = {
  conversationHistory: any[];
};

export type WorkflowEvent =
  | { type: "reasoning"; content: string }
  | { type: "tool_use"; tool: string; content: string }
  | { type: "progress"; content: string };

export type StreamCallback = (event: WorkflowEvent) => void;

/**
 * Run the remote Agent Builder workflow
 * 
 * This calls your workflow EXACTLY as configured in Agent Builder.
 * No local overrides, no model selection, no reasoning config.
 */
export const runWorkflow = async (
  workflow: WorkflowInput,
  onStream?: StreamCallback
) => {
  return await withTrace("TWL AI Coach", async () => {
    const messageCount = workflow.conversationHistory.length;
    const lastMessage = workflow.conversationHistory[messageCount - 1] as any;
    const lastMessageText =
      lastMessage?.content?.[0]?.type === "input_text"
        ? lastMessage.content[0].text
        : lastMessage?.content?.[0]?.text || "";

    console.log("[TWL Coach] 🚀 Starting remote workflow:", {
      totalMessages: messageCount,
      lastMessage: lastMessageText.substring(0, 50) + "...",
    });

    // Runtime API key validation (server-side only)
    if (typeof window === 'undefined') { // Only run on server
      if (!process.env.OPENAI_API_KEY) {
        const errorMsg = "OPENAI_API_KEY is missing. Add it to your .env.local file.";
        console.error("[TWL Coach] ❌", errorMsg);
        if (onStream) {
          onStream({ type: "progress", content: `❌ ${errorMsg}` });
        }
        throw new Error(errorMsg);
      }

      if (!process.env.OPENAI_API_KEY.startsWith("sk-")) {
        const errorMsg = "OPENAI_API_KEY appears invalid (should start with 'sk-').";
        console.error("[TWL Coach] ❌", errorMsg);
        if (onStream) {
          onStream({ type: "progress", content: `❌ ${errorMsg}` });
        }
        throw new Error(errorMsg);
      }
    }

    const workflowId =
      process.env.OPENAI_AGENT_ID_TWL_COACH ||
      "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b";

    console.log("[TWL Coach] 🔧 Runner configuration:", {
      workflowId,
      conversationLength: workflow.conversationHistory.length,
    });

    // Create runner with workflow ID
    // This will call your Agent Builder workflow with NO local overrides
    const runner = new Runner({
      traceMetadata: {
        __trace_source__: "agent-builder",
        workflow_id: workflowId,
      },
    });

    if (onStream) {
      onStream({
        type: "progress",
        content: "🤖 Starting Agent Builder workflow...",
      });
    }

    try {
      console.log("[TWL Coach] 🔄 Calling remote workflow...");

      // Call the remote workflow with conversation history
      // The workflow in Agent Builder handles everything:
      // - Agent selection (classifier)
      // - Model selection (configured in Agent Builder)
      // - Reasoning configuration (configured in Agent Builder)
      // - All instructions and tools (configured in Agent Builder)
      const result = await runner.runWorkflow(
        workflowId,
        {
          input_as_text: lastMessageText,
        }
      );

      console.log("[TWL Coach] ✅ Remote workflow completed:", {
        hasResult: !!result,
        resultType: typeof result,
      });

      if (onStream) {
        onStream({
          type: "progress",
          content: "✅ Agent Builder workflow completed!",
        });
      }

      // Extract the text response from workflow result
      let outputText = "";
      
      if (typeof result === "string") {
        outputText = result;
      } else if (result && typeof result === "object") {
        // Try to extract text from various possible structures
        outputText = (result as any).output_text || 
                     (result as any).text || 
                     (result as any).content ||
                     JSON.stringify(result);
      }

      console.log("[TWL Coach] 📤 Returning result:", outputText.substring(0, 100) + "...");

      return {
        output_text: outputText,
      };
    } catch (error) {
      console.error("[TWL Coach] ❌ Workflow error:", error);
      console.error("[TWL Coach] ❌ Error details:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      });

      // Provide helpful error messages
      if (error instanceof Error) {
        let helpfulMsg = error.message;
        
        if (error.message.includes("API key") || 
            error.message.includes("401") || 
            error.message.includes("authentication")) {
          helpfulMsg = "Authentication failed. Please verify your OpenAI API key.";
        } else if (error.message.includes("workflow") || 
                   error.message.includes("not found")) {
          helpfulMsg = "Workflow not found. Please verify your workflow ID in Agent Builder.";
        } else if (error.message.includes("model") || 
                   error.message.includes("access")) {
          helpfulMsg = "Model access error. The workflow may be using a model your API key doesn't have access to. Please check your Agent Builder workflow configuration.";
        }
        
        if (onStream) {
          onStream({ type: "progress", content: `❌ ${helpfulMsg}` });
        }
        
        throw new Error(helpfulMsg);
      }

      if (onStream) {
        onStream({
          type: "progress",
          content: `❌ Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        });
      }

      throw error;
    }
  });
};