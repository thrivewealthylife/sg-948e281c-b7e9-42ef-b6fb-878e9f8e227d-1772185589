import type { NextApiRequest, NextApiResponse } from "next";
import { runWorkflow, type WorkflowInput } from "@/services/agent/twlCoach";
import type { AgentInputItem } from "@openai/agents";

/**
 * OPENAI AGENTS SDK ENDPOINT
 * 
 * Uses the TWL Coach Agent defined in services/agent/twlCoach.ts
 * Implements proper conversation history management for the Agents SDK
 */

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      messages,
      userId,
    } = req.body as {
      messages: Array<{ role: string; content: string }>;
      userId?: string;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    console.log("[agent/chat] 🤖 Request:", {
      messageCount: messages.length,
      userId: userId ? userId.substring(0, 8) : "anonymous"
    });

    // Convert messages to AgentInputItem format for history
    const history: AgentInputItem[] = messages.slice(0, -1).map((msg) => {
      if (msg.role === "user") {
        return {
          role: "user" as const,
          content: [{ type: "input_text" as const, text: msg.content }]
        };
      } else {
        return {
          role: "assistant" as const,
          status: "completed" as const,
          content: [{ type: "output_text" as const, text: msg.content }]
        };
      }
    });

    // Get the last message as current input
    const lastMessage = messages[messages.length - 1];

    console.log("[agent/chat] 📝 Prepared input:", {
      historyCount: history.length,
      currentInput: lastMessage.content.substring(0, 50) + "..."
    });

    // Prepare workflow input
    const workflowInput: WorkflowInput = {
      input_as_text: lastMessage.content,
      history: history.length > 0 ? history : undefined
    };

    // Run the workflow
    const result = await runWorkflow(workflowInput);

    console.log("[agent/chat] ✅ Workflow completed:", {
      responseLength: result.output_text.length
    });

    return res.status(200).json({ 
      message: result.output_text,
      agentType: "coach",
      agentName: "TWL AI Coach"
    });

  } catch (error) {
    console.error("[agent/chat] ❌ Error:", error);
    console.error("[agent/chat] ❌ Stack:", error instanceof Error ? error.stack : "No stack");
    
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}