import type { NextApiRequest, NextApiResponse } from "next";

// ChatKit session creation endpoint
// This creates a new ChatKit session and returns the client_secret
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const workflowId = process.env.OPENAI_AGENT_ID_TWL_COACH || "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b";

  if (!apiKey) {
    console.error("[ChatKit] OPENAI_API_KEY not configured");
    return res.status(500).json({ error: "OpenAI API key not configured" });
  }

  try {
    const { deviceId } = req.body;

    console.log("[ChatKit] Creating session for workflow:", workflowId);

    // Call OpenAI ChatKit sessions API
    const response = await fetch("https://api.openai.com/v1/chatkit/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "OpenAI-Beta": "chatkit_beta=v1",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        workflow: { id: workflowId },
        user: deviceId || "anonymous",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[ChatKit] Session creation failed:", response.status, errorText);
      throw new Error(`ChatKit API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("[ChatKit] Session created successfully");

    return res.status(200).json({
      client_secret: data.client_secret,
    });
  } catch (error: any) {
    console.error("[ChatKit] Error creating session:", error);
    return res.status(500).json({
      error: "Failed to create ChatKit session",
      details: error.message,
    });
  }
}