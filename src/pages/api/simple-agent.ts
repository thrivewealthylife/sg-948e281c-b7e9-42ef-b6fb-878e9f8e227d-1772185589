import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    console.log("[simple-agent] 📥 Request received");
    
    const { messages } = req.body as {
      messages: Array<{ role: string; content: string }>;
    };

    console.log("[simple-agent] 📝 Messages:", JSON.stringify(messages, null, 2));

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    // Import the Agents SDK
    console.log("[simple-agent] 📦 Importing Agents SDK...");
    const { Agent, Runner } = await import("@openai/agents");
    console.log("[simple-agent] ✅ Agents SDK imported");

    // Create a simple agent
    console.log("[simple-agent] 🤖 Creating agent...");
    const twlCoach = new Agent({
      name: "TWL AI Coach",
      instructions: `You are the Thrive Wealthy Life AI Coach. You help users with personal development, goal setting, and life coaching in a warm, supportive, and conversational way.

Be friendly, empathetic, and encouraging. Keep responses concise (2-4 sentences) unless the user asks for more detail.`,
      model: "gpt-4o",
    });
    console.log("[simple-agent] ✅ Agent created");

    // Convert messages to AgentInputItem format
    console.log("[simple-agent] 🔄 Converting messages...");
    const agentInput = messages.map((msg) => {
      if (msg.role === "user") {
        return {
          role: "user" as const,
          content: [{ type: "input_text" as const, text: msg.content }],
        };
      } else {
        return {
          role: "assistant" as const,
          status: "completed" as const,
          content: [{ type: "output_text" as const, text: msg.content }],
        };
      }
    });
    console.log("[simple-agent] ✅ Messages converted:", JSON.stringify(agentInput, null, 2));

    // Run the agent
    console.log("[simple-agent] 🚀 Running agent...");
    const runner = new Runner();
    const result = await runner.run(twlCoach, agentInput);
    console.log("[simple-agent] ✅ Agent completed");
    console.log("[simple-agent] 📊 Result:", JSON.stringify(result, null, 2));

    // Extract the response
    let responseText = "";
    if (result.finalOutput) {
      responseText = String(result.finalOutput);
      console.log("[simple-agent] ✅ Got finalOutput:", responseText);
    } else {
      // Fallback: get last message
      console.log("[simple-agent] ⚠️ No finalOutput, checking newItems...");
      const lastMessage = result.newItems.findLast(
        (item) => item.type === "message_output_item"
      );
      if (lastMessage && "content" in lastMessage) {
        responseText = String(lastMessage.content);
        console.log("[simple-agent] ✅ Got content from newItems:", responseText);
      }
    }

    if (!responseText) {
      console.error("[simple-agent] ❌ No response text found!");
      return res.status(500).json({
        error: "No response generated",
        debug: {
          finalOutput: result.finalOutput,
          newItems: result.newItems.map(item => ({ type: item.type }))
        }
      });
    }

    console.log("[simple-agent] ✅ Success! Sending response...");

    return res.status(200).json({
      message: responseText,
    });
  } catch (error) {
    console.error("[simple-agent] ❌ ERROR CAUGHT:", error);
    console.error("[simple-agent] ❌ Error stack:", error instanceof Error ? error.stack : "No stack");
    console.error("[simple-agent] ❌ Error message:", error instanceof Error ? error.message : String(error));

    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });
  }
}