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

    // Prepare history and current input for the workflow
    // The last message is the current user input
    const lastMessage = messages[messages.length - 1];
    
    // Convert previous messages to AgentInputItem format for history
    const historyMessages: AgentInputItem[] = messages.slice(0, -1).map(m => {
      if (m.role === "user") {
        return {
          role: "user" as const,
          content: [{ type: "input_text" as const, text: m.content }]
        };
      } else {
        return {
          role: "assistant" as const,
          status: "completed" as const,
          content: [{ type: "output_text" as const, text: m.content }]
        };
      }
    });

    console.log("[agent/chat] 📝 Prepared workflow input:", {
      historyCount: historyMessages.length,
      currentInput: lastMessage.content.substring(0, 50) + "..."
    });

    // Run the workflow
    const result = await runWorkflow({
      input_as_text: lastMessage.content,
      history: historyMessages,
      userId: userId || "anonymous"
    });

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