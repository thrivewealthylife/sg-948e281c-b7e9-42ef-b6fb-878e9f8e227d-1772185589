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
 * - Extended timeout to 25s to accommodate Noem processing time
 * - Retry logic with exponential backoff for transient failures
 * - Robust error handling for both JSON and text responses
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

    // Prepare request body
    const requestBody: Record<string, unknown> = {
      message,
      wait: true,
      threadId: session_id || undefined
    };
    if (inferredAgentId) {
      requestBody.agentId = inferredAgentId;
    }

    // Extended timeout to 25 seconds to give Noem more time
    const timeoutMs = 25000;
    
    // Retry logic with exponential backoff
    const maxRetries = 2;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        console.log(`[Noem Chat] Attempt ${attempt + 1}/${maxRetries + 1}`);
        
        const noemResponse = await fetch("https://app.noem.ai/api/bot/chat", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${noemApiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal
        });

        clearTimeout(timeout);

        const contentType = noemResponse.headers.get("content-type") || "";

        // Handle non-OK responses
        if (!noemResponse.ok) {
          // For 502/503/504, retry
          if ([502, 503, 504].includes(noemResponse.status) && attempt < maxRetries) {
            const waitTime = Math.pow(2, attempt) * 1000; // Exponential backoff
            console.log(`[Noem Chat] Upstream error ${noemResponse.status}, retrying in ${waitTime}ms...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            continue;
          }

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
            error: `Noem API error (${noemResponse.status}): ${upstreamText.substring(0, 200)}`
          });
        }

        // Parse successful response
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
            error: "Failed to parse Noem response"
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

        console.log("[Noem Chat] Success");
        return res.status(200).json({
          response: typeof responseText === "string" ? responseText : JSON.stringify(responseText),
          session_id: typeof threadId === "string" ? threadId : String(threadId || "")
        });

      } catch (error: unknown) {
        clearTimeout(timeout);

        const isAbort =
          error instanceof Error &&
          (error.name === "AbortError" || error.message.toLowerCase().includes("aborted"));

        if (isAbort) {
          console.error(`[Noem Chat] Request timed out after ${timeoutMs}ms on attempt ${attempt + 1}`);
          
          // If timeout and we have retries left, retry
          if (attempt < maxRetries) {
            const waitTime = Math.pow(2, attempt) * 1000;
            console.log(`[Noem Chat] Retrying in ${waitTime}ms...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            continue;
          }

          // Final timeout error
          return res.status(504).json({
            response: "",
            session_id: session_id || "",
            error: "The AI is taking longer than usual to respond. Please try again."
          });
        }

        // Store error for potential final throw
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // For network errors, retry
        if (attempt < maxRetries) {
          const waitTime = Math.pow(2, attempt) * 1000;
          console.log(`[Noem Chat] Network error, retrying in ${waitTime}ms...`, lastError);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
      }
    }

    // If we exhausted all retries
    console.error("[Noem Chat] All retry attempts exhausted", lastError);
    return res.status(500).json({
      response: "",
      session_id: session_id || "",
      error: "Unable to reach AI service after multiple attempts. Please try again."
    });

  } catch (error: unknown) {
    console.error("[Noem Chat] Unexpected error:", error);
    return res.status(500).json({
      response: "",
      session_id: (req.body && (req.body as NoemChatRequest).session_id) || "",
      error: error instanceof Error ? error.message : "Internal server error"
    });
  }
}
