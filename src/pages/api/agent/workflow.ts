import type { NextApiRequest, NextApiResponse } from "next";
import { runWorkflow } from "@/services/twlAgentWorkflow";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const result = await runWorkflow({ input_as_text: message });

    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Workflow error:", error);
    return res.status(500).json({ 
      error: "Failed to process workflow",
      details: error.message 
    });
  }
}