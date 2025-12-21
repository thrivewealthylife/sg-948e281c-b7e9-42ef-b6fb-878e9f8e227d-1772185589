import { Agent, AgentInputItem, Runner, withTrace } from "@openai/agents";

/**
 * TWL AI Coach Agent Service
 * 
 * Uses OpenAI Agent Builder workflow
 * Workflow ID: wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b
 * 
 * All agent configuration (instructions, model, tools, etc.) is managed
 * in OpenAI Agent Builder. This code only handles the workflow execution.
 */

// Safe logging only - absolutely no throws at module load time
console.log("[TWL Coach Init] 🔧 Configuration:", {
  apiKeyPresent: !!process.env.OPENAI_API_KEY,
  apiKeyPrefix: process.env.OPENAI_API_KEY
    ? process.env.OPENAI_API_KEY.substring(0, 10) + "..."
    : "missing",
  workflowId:
    process.env.OPENAI_AGENT_ID_TWL_COACH ||
    "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b",
  nodeEnv: process.env.NODE_ENV,
});

// Empty agent - all configuration is in Agent Builder
const twlAiCoach = new Agent({
  name: "TWL AI Coach",
});

export type WorkflowInput = {
  conversationHistory: AgentInputItem[];
};

export type WorkflowEvent =
  | { type: "reasoning"; content: string }
  | { type: "tool_use"; tool: string; content: string }
  | { type: "progress"; content: string };

export type StreamCallback = (event: WorkflowEvent) => void;

/**
 * Run the TWL AI Coach workflow with streaming support
 * 
 * Agent Builder maintains conversation state via workflow_id.
 * We pass the FULL conversation history so the agent has complete context.
 * 
 * All validation (including API key) happens INSIDE this function so that
 * importing this module never throws at module evaluation time.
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
        : "";

    console.log("[TWL Coach] 🚀 Starting workflow with conversation:", {
      totalMessages: messageCount,
      lastMessage: lastMessageText.substring(0, 50),
    });

    // Validate API key at runtime (server-side only, inside function)
    if (!process.env.OPENAI_API_KEY) {
      const errorMsg =
        "OpenAI API key is missing. Please check your environment variables.";
      console.error("[TWL Coach] ❌", errorMsg);
      if (onStream) {
        onStream({ type: "progress", content: `❌ ${errorMsg}` });
      }
      throw new Error(errorMsg);
    }

    if (!process.env.OPENAI_API_KEY.startsWith("sk-")) {
      const errorMsg =
        "OpenAI API key appears to be invalid (should start with 'sk-').";
      console.error("[TWL Coach] ❌", errorMsg);
      if (onStream) {
        onStream({ type: "progress", content: `❌ ${errorMsg}` });
      }
      throw new Error(errorMsg);
    }

    const workflowId =
      process.env.OPENAI_AGENT_ID_TWL_COACH ||
      "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b";

    console.log("[TWL Coach] 🔧 Runner configuration:", {
      workflowId,
      conversationLength: workflow.conversationHistory.length,
      apiKeyValid: process.env.OPENAI_API_KEY.startsWith("sk-"),
    });

    const runner = new Runner({
      traceMetadata: {
        __trace_source__: "agent-builder",
        workflow_id: workflowId,
      },
    });

    // Notify start of workflow
    if (onStream) {
      onStream({
        type: "progress",
        content: "🤖 Starting TWL AI Coach workflow...",
      });
    }

    try {
      console.log(
        "[TWL Coach] 🔄 Running agent with full conversation history..."
      );
      console.log(
        "[TWL Coach] 📝 History length:",
        workflow.conversationHistory.length
      );

      // Run agent with FULL conversation history
      const twlAiCoachResultTemp = await runner.run(
        twlAiCoach,
        workflow.conversationHistory
      );

      console.log("[TWL Coach] ✅ Agent run completed");
      console.log("[TWL Coach] 📊 Result structure:", {
        hasFinalOutput: !!twlAiCoachResultTemp.finalOutput,
        outputType: typeof twlAiCoachResultTemp.finalOutput,
        outputLength: (twlAiCoachResultTemp.finalOutput as any)?.length || 0,
      });

      // Stream intermediate progress
      if (onStream) {
        onStream({
          type: "reasoning",
          content: "Agent processed your request successfully",
        });
      }

      if (!twlAiCoachResultTemp.finalOutput) {
        const errorMsg =
          "Agent returned no output. This may indicate an API key or workflow configuration issue.";
        console.error("[TWL Coach] ❌", errorMsg);
        console.error(
          "[TWL Coach] ❌ Full result:",
          JSON.stringify(twlAiCoachResultTemp, null, 2)
        );

        if (onStream) {
          onStream({ type: "progress", content: `❌ ${errorMsg}` });
        }

        throw new Error(errorMsg);
      }

      const twlAiCoachResult = {
        output_text: twlAiCoachResultTemp.finalOutput ?? "",
      };

      console.log(
        "[TWL Coach] 📤 Returning result:",
        twlAiCoachResult.output_text.substring(0, 100)
      );

      if (onStream) {
        onStream({
          type: "progress",
          content: "✅ Workflow completed!",
        });
      }

      return twlAiCoachResult;
    } catch (error) {
      console.error("[TWL Coach] ❌ Workflow error:", error);
      console.error("[TWL Coach] ❌ Error details:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
        name: error instanceof Error ? error.name : "Unknown",
        cause: error instanceof Error ? (error as any).cause : undefined,
      });

      // Check for common error types
      if (error instanceof Error) {
        if (
          error.message.includes("API key") ||
          error.message.includes("401") ||
          error.message.includes("authentication")
        ) {
          const helpfulMsg =
            "Authentication failed. Please verify your OpenAI API key is correct and has sufficient credits.";
          console.error("[TWL Coach] 🔑 API Key Error:", helpfulMsg);
          if (onStream) {
            onStream({ type: "progress", content: `❌ ${helpfulMsg}` });
          }
          throw new Error(helpfulMsg);
        } else if (
          error.message.includes("workflow") ||
          error.message.includes("not found")
        ) {
          const helpfulMsg =
            "Workflow not found. Please verify your workflow ID in OpenAI Agent Builder.";
          console.error("[TWL Coach] 🔄 Workflow Error:", helpfulMsg);
          if (onStream) {
            onStream({ type: "progress", content: `❌ ${helpfulMsg}` });
          }
          throw new Error(helpfulMsg);
        } else if (
          error.message.includes("network") ||
          error.message.includes("fetch") ||
          error.message.includes("ECONNREFUSED")
        ) {
          const helpfulMsg =
            "Network error. Please check your internet connection and try again.";
          console.error("[TWL Coach] 🌐 Network Error:", helpfulMsg);
          if (onStream) {
            onStream({ type: "progress", content: `❌ ${helpfulMsg}` });
          }
          throw new Error(helpfulMsg);
        }
      }

      // Generic error handling
      if (onStream) {
        onStream({
          type: "progress",
          content: `❌ Error: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
        });
      }

      throw error;
    }
  });
};