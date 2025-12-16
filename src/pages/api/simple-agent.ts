import type { NextApiRequest, NextApiResponse } from "next";
import { Agent, Runner, AgentInputItem } from "@openai/agents";

const twlCoach = new Agent({
  name: "TWL AI Coach",
  instructions: `You are the Thrive Wealthy Life AI Coach. You help users with personal development, goal setting, and life coaching in a warm, supportive, and conversational way.

Be friendly, empathetic, and encouraging. Keep responses concise (2-4 sentences) unless the user asks for more detail.`,
  model: "gpt-4o",
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages } = req.body as {
      messages: Array<{ role: string; content: string }>;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    console.log("[simple-agent] 💬 Request:", {
      messageCount: messages.length,
    });

    // Convert messages to AgentInputItem format
    const agentInput: AgentInputItem[] = messages.map((msg) => {
      if (msg.role === "user") {
        return {
          role: "user",
          content: [{ type: "input_text", text: msg.content }],
        };
      } else {
        return {
          role: "assistant",
          status: "completed",
          content: [{ type: "output_text", text: msg.content }],
        };
      }
    });

    // Run the agent
    const runner = new Runner();
    const result = await runner.run(twlCoach, agentInput);

    // Extract the response
    let responseText = "";
    if (result.finalOutput) {
      responseText = String(result.finalOutput);
    } else {
      // Fallback: get last message
      const lastMessage = result.newItems.findLast(
        (item) => item.type === "message_output_item"
      );
      if (lastMessage && "content" in lastMessage) {
        responseText = String(lastMessage.content);
      }
    }

    console.log("[simple-agent] ✅ Response generated");

    return res.status(200).json({
      message: responseText || "I'm here to help!",
    });
  } catch (error) {
    console.error("[simple-agent] ❌ Error:", error);

    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}