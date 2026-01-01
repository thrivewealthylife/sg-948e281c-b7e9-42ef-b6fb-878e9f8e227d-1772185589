import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

const ASSISTANT_ID = process.env.OPENAI_AGENT_ID_TWL_COACH || "";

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

  console.log("[Assistant API] Request received");
  console.log("[Assistant API] OpenAI Key present:", !!process.env.OPENAI_API_KEY);
  console.log("[Assistant API] Assistant ID:", ASSISTANT_ID);

  const { message, threadId, userId } = req.body;

  if (!message || typeof message !== "string") {
    console.error("[Assistant API] Invalid message:", message);
    return res.status(400).json({ error: "Message is required" });
  }

  if (!process.env.OPENAI_API_KEY) {
    console.error("[Assistant API] ❌ OPENAI_API_KEY not found");
    return res.status(500).json({ error: "OpenAI API key not configured" });
  }

  if (!ASSISTANT_ID) {
    console.error("[Assistant API] ❌ OPENAI_AGENT_ID_TWL_COACH not found");
    return res.status(500).json({ error: "Assistant ID not configured" });
  }

  // Initialize SSE
  initSSE(res);
  const send = (type: string, content: unknown) => sendSSE(res, type, content);

  try {
    console.log("[Assistant API] Creating OpenAI client...");
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    console.log("[Assistant API] ✅ Client created");

    // Create or retrieve thread
    let currentThreadId = threadId;
    
    if (!currentThreadId) {
      console.log("[Assistant API] Creating new thread...");
      const thread = await openai.beta.threads.create();
      currentThreadId = thread.id;
      send("thread", currentThreadId);
      console.log("[Assistant API] ✅ New thread created:", currentThreadId);
    } else {
      console.log("[Assistant API] Using existing thread:", currentThreadId);
    }

    // Add user message to thread
    console.log("[Assistant API] Adding message to thread...");
    await openai.beta.threads.messages.create(currentThreadId, {
      role: "user",
      content: message.trim(),
    });
    console.log("[Assistant API] ✅ Message added");

    // Create run with streaming
    console.log("[Assistant API] Starting assistant run...");
    const stream = await openai.beta.threads.runs.create(currentThreadId, {
      assistant_id: ASSISTANT_ID,
      stream: true,
    });

    console.log("[Assistant API] ✅ Stream started");

    let fullResponse = "";

    // Process stream events
    for await (const event of stream) {
      // Handle different event types
      if (event.event === "thread.message.delta") {
        const delta = event.data.delta;
        if (delta.content && delta.content[0] && delta.content[0].type === "text") {
          const textDelta = delta.content[0].text?.value || "";
          if (textDelta) {
            fullResponse += textDelta;
            send("chunk", textDelta);
          }
        }
      } else if (event.event === "thread.run.completed") {
        console.log("[Assistant API] ✅ Run completed");
      } else if (event.event === "thread.run.failed") {
        console.error("[Assistant API] ❌ Run failed:", event.data);
        send("error", "Assistant run failed");
        endSSE(res);
        return;
      } else if (event.event === "thread.run.requires_action") {
        console.log("[Assistant API] ⚠️ Run requires action (tool calls)");
        // Handle tool calls if needed
      }
    }

    if (!fullResponse.trim()) {
      send("error", "No response received from assistant");
      endSSE(res);
      return;
    }

    send("status", "Response complete");
    
    console.log("[Assistant API] Success:", {
      responseLength: fullResponse.length,
      threadId: currentThreadId,
      duration: Date.now() - startTime
    });

    endSSE(res);

  } catch (error) {
    const durationMs = Date.now() - startTime;

    console.error("[Assistant API] ❌ Error occurred:", error);
    
    const errMessage = error instanceof Error ? error.message : "Unknown error";
    
    console.error("[Assistant API] Details:", {
      error: errMessage,
      duration: durationMs,
      assistantId: ASSISTANT_ID,
      timestamp: new Date().toISOString(),
    });
    
    send("error", `Connection failed: ${errMessage}`);
    endSSE(res);
  }
}