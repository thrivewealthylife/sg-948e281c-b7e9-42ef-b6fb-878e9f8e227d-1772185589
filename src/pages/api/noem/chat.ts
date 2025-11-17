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
 * - Adds upstream timeout to avoid proxy 502s
 * - Robustly handles JSON and text error responses
 * - Accepts agent_id (top-level or in context) and forwards when available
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
    const { message, session_id, agent_id, context }: NoemChatRequest = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        response: "",
        session_id: session_id || "",
        error: "Missing required field: message"
      });
    }

    const noemApiKey = process.env.NOEM_API_KEY;
    if (!noemApiKey) {
      console.error("[Noem Chat] NOEM_API_KEY not configured");
      return res.status(500).json({
        response: "",
        session_id: session_id || "",
        error: "Noem API not configured"
      });
    }

    const inferredAgentId =
      agent_id ||
      (context && typeof context === "object" ? (context as Record<string, any>).agent_id : undefined);

    const controller = new AbortController();
    const timeoutMs = 13000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const requestBody: Record<string, unknown> = {
      message,
      wait: true,
      threadId: session_id || undefined
    };
    if (inferredAgentId) {
      requestBody.agentId = inferredAgentId;
    }

    let noemResponse: Response;
    try {
      noemResponse = await fetch("https://app.noem.ai/api/bot/chat", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${noemApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    const contentType = noemResponse.headers.get("content-type") || "";

    if (!noemResponse.ok) {
      let upstreamText = "";
      try {
        upstreamText = contentType.includes("application/json")
          ? JSON.stringify(await noemResponse.json())
          : await noemResponse.text();
      } catch {
        upstreamText = "Upstream returned non-readable body";
      }

      console.error("[Noem Chat] API error", {
        status: noemResponse.status,
        statusText: noemResponse.statusText,
        upstreamText
      });

      return res.status(502).json({
        response: "",
        session_id: session_id || "",
        error: `Noem API error (${noemResponse.status} ${noemResponse.statusText}): ${upstreamText}`
      });
    }

    let noemData: any = null;
    try {
      noemData = contentType.includes("application/json")
        ? await noemResponse.json()
        : { response: await noemResponse.text() };
    } catch (e) {
      console.error("[Noem Chat] Failed to parse upstream response", e);
      return res.status(502).json({
        response: "",
        session_id: session_id || "",
        error: "Failed to parse upstream response"
      });
    }

    const responseText =
      noemData.response ||
      noemData.message ||
      noemData.reply ||
      noemData.text ||
      "";

    const threadId =
      noemData.threadId ||
      noemData.thread_id ||
      noemData.session_id ||
      session_id ||
      "";

    return res.status(200).json({
      response: typeof responseText === "string" ? responseText : JSON.stringify(responseText),
      session_id: typeof threadId === "string" ? threadId : String(threadId || "")
    });
  } catch (error: unknown) {
    const isAbort =
      error instanceof Error &&
      (error.name === "AbortError" || error.message.toLowerCase().includes("aborted"));

    if (isAbort) {
      console.error("[Noem Chat] Upstream request aborted due to timeout");
      return res.status(504).json({
        response: "",
        session_id: (req.body && (req.body as NoemChatRequest).session_id) || "",
        error: "Noem request timed out. Please try again."
      });
    }

    console.error("[Noem Chat] Unexpected error:", error);
    return res.status(500).json({
      response: "",
      session_id: (req.body && (req.body as NoemChatRequest).session_id) || "",
      error: error instanceof Error ? error.message : "Internal server error"
    });
  }
}
