import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

interface NoemChatRequest {
  agent_id: string;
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
 * This endpoint acts as a proxy between your frontend and Noem's API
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
    if (!agent_id || !message) {
      return res.status(400).json({
        response: "",
        session_id: session_id || "",
        error: "Missing required fields: agent_id and message"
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

    // Call Noem API
    const noemResponse = await fetch("https://api.noem.ai/v1/chat", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${noemApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        agent_id,
        message,
        session_id,
        context: {
          ...context,
          timestamp: new Date().toISOString(),
          platform: "thrive-wealthy-life"
        }
      })
    });

    if (!noemResponse.ok) {
      const errorText = await noemResponse.text();
      console.error("[Noem Chat] API error:", errorText);
      return res.status(noemResponse.status).json({
        response: "",
        session_id: session_id || "",
        error: `Noem API error: ${errorText}`
      });
    }

    const noemData = await noemResponse.json();

    // Return the response
    return res.status(200).json({
      response: noemData.response || noemData.message || "",
      session_id: noemData.session_id || session_id || ""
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
