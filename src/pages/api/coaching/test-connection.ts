import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

const MODEL = process.env.OPENAI_COACH_MODEL || "gpt-5";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const startTime = Date.now();

  let streamController: AbortController | null = null;
  const requestController = new AbortController();

  const abortAll = () => {
    try {
      requestController.abort();
    } catch {
      // ignore
    }
    try {
      streamController?.abort();
    } catch {
      // ignore
    }
  };

  req.on("aborted", abortAll);
  res.on("close", abortAll);
  res.on("error", abortAll);

  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "OPENAI_API_KEY not found in environment variables",
      });
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 30_000,
      maxRetries: 1,
    });

    const response = await openai.chat.completions.create(
      {
        model: MODEL,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant. Respond in one sentence.",
          },
          {
            role: "user",
            content: `Say "Connection test successful with ${MODEL}!" if you can read this.`,
          },
        ],
        max_tokens: 50,
      },
      { signal: requestController.signal }
    );

    const messageContent = response.choices[0]?.message?.content;

    if (!messageContent) {
      return res.status(500).json({
        success: false,
        error: `No response content from ${MODEL}`,
      });
    }

    const streamStart = Date.now();
    streamController = new AbortController();

    const streamAbortTimer = setTimeout(() => {
      try {
        streamController?.abort();
      } catch {
        // ignore
      }
    }, 12_000);

    const streamResponse = await openai.chat.completions.create(
      {
        model: MODEL,
        messages: [{ role: "user", content: "Count to 3 slowly." }],
        max_tokens: 50,
        stream: true,
      },
      { signal: streamController.signal }
    );

    let streamedContent = "";
    let firstTokenMs: number | null = null;

    for await (const chunk of streamResponse) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content && firstTokenMs === null) {
        firstTokenMs = Date.now() - streamStart;
      }
      streamedContent += content;
    }

    clearTimeout(streamAbortTimer);

    const durationMs = Date.now() - startTime;
    const streamDurationMs = Date.now() - streamStart;

    return res.status(200).json({
      success: true,
      model: MODEL,
      message: `All ${MODEL} tests passed`,
      tests: {
        apiKey: "Present",
        basicResponse: messageContent,
        streaming: "Working",
        firstTokenMs,
        streamDurationMs,
        streamedExample: streamedContent,
      },
      durationMs,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const durationMs = Date.now() - startTime;

    let errorMessage = "Unknown error";
    const errorDetails: Record<string, string> = {};

    if (error instanceof Error) {
      errorMessage = error.message;

      if (error.message.includes("403")) {
        errorMessage = `403 Forbidden: API key doesn't have access to ${MODEL}`;
        errorDetails.solution =
          "Check your OpenAI API key permissions and confirm model access in your OpenAI/Vercel AI settings.";
      } else if (error.message.includes("401")) {
        errorMessage = "401 Unauthorized: Invalid API key";
        errorDetails.solution = "Verify OPENAI_API_KEY in your environment variables and restart the server.";
      } else if (error.message.includes("429")) {
        errorMessage = "429 Rate Limit: Too many requests or quota exceeded";
        errorDetails.solution = "Wait a bit and retry. You might be rate limited or out of quota.";
      } else if (error.message.toLowerCase().includes("timeout")) {
        errorMessage = "Timeout: The request took too long";
        errorDetails.solution = "Try again; if it keeps happening, reduce load or increase timeouts.";
      } else if (error.message.toLowerCase().includes("aborted")) {
        errorMessage = "Request aborted";
        errorDetails.solution = "The connection closed before the test completed. Please retry.";
      }
    }

    return res.status(500).json({
      success: false,
      model: MODEL,
      error: errorMessage,
      details: errorDetails,
      durationMs,
      timestamp: new Date().toISOString(),
    });
  }
}