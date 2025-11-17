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
 * Simplified to match common Noem API format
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

    // Get Noem API key from environment
    const noemApiKey = process.env.NOEM_API_KEY;
    
    if (!noemApiKey) {
      console.error("[Noem Chat] NOEM_API_KEY not configured");
      return res.status(500).json({
        response: "",
        session_id: session_id || "",
        error: "Noem API not configured"
      });
    }

    // Use provided agent_id or fall back to default
    const agentToUse = agent_id || process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "TWL AI Coach";

    console.log("[Noem Chat] Sending request:", {
      agent_id: agentToUse,
      message_preview: message.substring(0, 100),
      has_session: !!session_id
    });

    // Try the simplest possible Noem API format first
    // Most Noem APIs expect: bot_id (not agent_id), message, and optionally thread_id
    const noemResponse = await fetch("https://app.noem.ai/api/bot/chat", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${noemApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        bot_id: agentToUse, // Noem typically uses "bot_id" not "agent_id"
        message: message,
        thread_id: session_id || undefined, // Use thread_id for conversation continuity
      })
    });

    if (!noemResponse.ok) {
      const errorText = await noemResponse.text();
      console.error("[Noem Chat] API error:", {
        status: noemResponse.status,
        statusText: noemResponse.statusText,
        error: errorText
      });
      return res.status(500).json({
        response: "",
        session_id: session_id || "",
        error: `Noem API error (${noemResponse.status}): ${errorText}`
      });
    }

    const noemData = await noemResponse.json();
    console.log("[Noem Chat] Success:", {
      has_response: !!noemData.response,
      response_keys: Object.keys(noemData)
    });

    // Extract response - try multiple possible field names
    const responseText = noemData.response || noemData.message || noemData.reply || noemData.text || "";
    const threadId = noemData.thread_id || noemData.threadId || noemData.session_id || session_id || "";

    // Return the response
    return res.status(200).json({
      response: responseText,
      session_id: threadId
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
