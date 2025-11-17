import type { NextApiRequest, NextApiResponse } from "next";

interface NoemChatRequest {
  agent_id?: string;
  message: string;
  session_id?: string;
  context?: Record<string, any>;
}

interface NoemChatResponse {
  response: string;
  session_id: string;
  error?: string;
}

/**
 * API endpoint to communicate with Noem AI agents
 * Uses the Noem API endpoint: https://app.noem.ai/api/bot/chat
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<NoemChatResponse>
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      response: "",
      session_id: "",
      error: "Method not allowed"
    });
  }

  try {
    const { agent_id, message, session_id, context }: NoemChatRequest = req.body;

    // Validate required fields
    if (!message) {
      return res.status(400).json({
        response: "",
        session_id: session_id || "",
        error: "Missing required field: message"
      });
    }

    // Get Noem API key and default agent ID from environment
    const noemApiKey = process.env.NOEM_API_KEY;
    const defaultAgentId = process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID;
    
    if (!noemApiKey) {
      console.error("[Noem Chat] NOEM_API_KEY not configured");
      return res.status(500).json({
        response: "",
        session_id: session_id || "",
        error: "Noem API not configured"
      });
    }

    // Use provided agent_id or fall back to default
    const agentToUse = agent_id || defaultAgentId;
    
    if (!agentToUse) {
      console.error("[Noem Chat] No agent_id provided and no default configured");
      return res.status(400).json({
        response: "",
        session_id: session_id || "",
        error: "No agent ID specified"
      });
    }

    console.log("[Noem Chat] Sending request:", {
      agent_id: agentToUse,
      message_length: message.length,
      has_session: !!session_id
    });

    // Call Noem API with the correct endpoint and format
    const noemResponse = await fetch("https://app.noem.ai/api/bot/chat", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${noemApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        agent_id: agentToUse, // Include agent_id in the request
        message: message,
        wait: true, // Wait for the response
        threadId: session_id || undefined, // Use session_id as threadId for conversation continuity
        // Include context if provided
        ...(context && { context })
      })
    });

    if (!noemResponse.ok) {
      const errorText = await noemResponse.text();
      console.error("[Noem Chat] API error:", {
        status: noemResponse.status,
        statusText: noemResponse.statusText,
        error: errorText
      });
      return res.status(noemResponse.status).json({
        response: "",
        session_id: session_id || "",
        error: `Noem API error (${noemResponse.status}): ${errorText}`
      });
    }

    const noemData = await noemResponse.json();
    console.log("[Noem Chat] Success:", {
      has_response: !!noemData.response,
      has_threadId: !!noemData.threadId
    });

    // Return the response with threadId as session_id
    return res.status(200).json({
      response: noemData.response || noemData.message || noemData.reply || "",
      session_id: noemData.threadId || session_id || ""
    });
  } catch (error) {
    console.error("[Noem Chat] Unexpected error:", error);
    return res.status(500).json({
      response: "",
      session_id: req.body.session_id || "",
      error: error instanceof Error ? error.message : "Internal server error"
    });
  }
}
