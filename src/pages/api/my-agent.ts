import type { NextApiRequest, NextApiResponse } from "next";
import { runWorkflow } from "@/services/agent/myTWLAgent";

/**
 * YOUR AGENT ENDPOINT - Direct call to your OpenAI Agent Builder workflow
 * No modifications, just clean plumbing
 */

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body as { message: string };

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    console.log("[My Agent] 📩 Received message:", message.substring(0, 50) + "...");

    // Call your agent directly
    const result = await runWorkflow({ 
      input_as_text: message 
    });

    console.log("[My Agent] ✅ Agent responded:", result.output_text.substring(0, 50) + "...");

    return res.status(200).json({ 
      response: result.output_text 
    });

  } catch (error) {
    console.error("[My Agent] ❌ Error:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    return res.status(500).json({ 
      error: "Agent failed",
      details: errorMessage 
    });
  }
}