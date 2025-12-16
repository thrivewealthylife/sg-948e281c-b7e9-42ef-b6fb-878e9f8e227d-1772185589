import type { NextApiRequest, NextApiResponse } from "next";
import { runWorkflow } from "@/services/agent/twlCoach";
import { AgentInputItem } from "@openai/agents";

/**
 * OPENAI AGENTS SDK ENDPOINT
 * 
 * Uses the TWL Coach Workflow defined in services/agent/twlCoach.ts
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
      stream = false // Default to false for now as runWorkflow returns a promise
    } = req.body as {
      messages: Array<{ role: string; content: string }>;
      userId?: string;
      stream?: boolean;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    console.log("[agent/chat] 🤖 Request:", {
      messageCount: messages.length,
      userId: userId ? userId.substring(0, 8) : "anonymous"
    });

    // Prepare history and current input
    // The last message is the current input
    const lastMessage = messages[messages.length - 1];
    const historyMessages = messages.slice(0, -1).map(m => ({
      role: m.role as "user" | "assistant",
      content: [{ type: m.role === "user" ? "input_text" : "output_text", text: m.content }]
    })) as AgentInputItem[];

    // Run the workflow
    // Note: The current runWorkflow implementation is non-streaming.
    // To support streaming, we would need to adapt the runner to use stream: true
    const result = await runWorkflow({
      input_as_text: lastMessage.content,
      history: historyMessages,
      userId
    });

    return res.status(200).json({ 
      message: result.output_text,
      agentType: "coach",
      agentName: "TWL AI Coach"
    });

  } catch (error) {
    console.error("[agent/chat] ❌ Unexpected error:", error);
    
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}