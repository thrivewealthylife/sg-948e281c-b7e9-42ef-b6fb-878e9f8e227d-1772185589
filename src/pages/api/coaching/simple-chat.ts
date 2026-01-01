import type { NextApiRequest, NextApiResponse } from "next";
import { runTwlCoach } from "@/lib/agents/twl-coach-agent";

export const config = {
  api: { responseLimit: false },
};

function initSSE(res: NextApiResponse) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.socket?.setTimeout(0);
  res.socket?.setNoDelay(true);
}

function sendSSE(res: NextApiResponse, type: string, content: unknown): boolean {
  if (res.writableEnded || res.destroyed) return false;
  try {
    res.write(`data: ${JSON.stringify({ type, content })}\n\n`);
    return true;
  } catch {
    return false;
  }
}

function endSSE(res: NextApiResponse) {
  if (res.writableEnded || res.destroyed) return;
  try {
    res.write("data: [DONE]\n\n");
    res.end();
  } catch {
    try {
      res.destroy();
    } catch {}
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const startTime = Date.now();
  console.log("[ChatKit Agent] Request received");

  const { message, userId } = req.body;

  if (!message || typeof message !== "string") {
    console.error("[ChatKit Agent] Invalid message:", message);
    return res.status(400).json({ error: "Message is required" });
  }

  if (!process.env.OPENAI_API_KEY) {
    console.error("[ChatKit Agent] ❌ OPENAI_API_KEY not found");
    return res.status(500).json({ error: "OpenAI API key not configured" });
  }

  // Initialize SSE
  initSSE(res);
  const send = (type: string, content: unknown) => sendSSE(res, type, content);

  try {
    console.log("[ChatKit Agent] Running TWL Coach agent...");

    let fullResponse = "";

    // Run the agent with streaming
    const response = await runTwlCoach(
      message.trim(),
      process.env.OPENAI_API_KEY,
      (chunk: string) => {
        fullResponse += chunk;
        send("chunk", chunk);
      }
    );

    if (!fullResponse && response) {
      fullResponse = response;
      send("chunk", response);
    }

    send("status", "Response complete");

    console.log("[ChatKit Agent] Success:", {
      responseLength: fullResponse.length,
      duration: Date.now() - startTime,
    });

    endSSE(res);
  } catch (error) {
    const durationMs = Date.now() - startTime;
    console.error("[ChatKit Agent] ❌ Error occurred:", error);

    const errMessage = error instanceof Error ? error.message : "Unknown error";

    console.error("[ChatKit Agent] Details:", {
      error: errMessage,
      duration: durationMs,
      timestamp: new Date().toISOString(),
    });

    send("error", `Agent failed: ${errMessage}`);
    endSSE(res);
  }
}