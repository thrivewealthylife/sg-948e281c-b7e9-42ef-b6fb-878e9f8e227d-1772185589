import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { getCourseContextForPillar, buildGroundingSystemPrompt } from "@/services/aiGroundingService";

interface OpenAIStreamRequest {
  messages: Array<{ role: string; content: string }>;
  model?: string;
  temperature?: number;
  stream?: boolean;
  user?: string;
  max_tokens?: number;
  pillarName?: string;
  enforceGrounding?: boolean;
}

/**
 * API endpoint for streaming OpenAI responses
 * - Real-time token-by-token responses
 * - Server-sent events (SSE)
 * - Better user experience for long responses
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages, model = "gpt-4-turbo-preview", temperature = 0.7, user, max_tokens = 1000, pillarName, enforceGrounding }: OpenAIStreamRequest = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Missing or invalid messages array" });
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      console.error("[OpenAI Stream] OPENAI_API_KEY not configured");
      return res.status(500).json({ error: "OpenAI API not configured" });
    }

    const openai = new OpenAI({ apiKey: openaiApiKey });

    let grounderMessage: { role: "system"; content: string } | null = null;

    if (pillarName || enforceGrounding) {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === "user")?.content || "";
      const { contextText, sources } = await getCourseContextForPillar(pillarName || "unknown", lastUserMsg);
      const prompt = buildGroundingSystemPrompt(pillarName || "unknown", contextText, sources);
      grounderMessage = { role: "system", content: prompt };
    }

    const finalMessages = grounderMessage
      ? [grounderMessage, ...messages]
      : messages;

    console.log("[OpenAI Stream] Starting stream...");

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");

    // Create streaming completion
    const stream = await openai.chat.completions.create({
      model,
      messages: finalMessages as Array<{ role: "system" | "user" | "assistant"; content: string }>,
      temperature,
      stream: true,
      user,
      max_tokens,
    });

    // Stream tokens to client
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    // Send completion signal
    res.write("data: [DONE]\n\n");
    res.end();

  } catch (error: unknown) {
    console.error("[OpenAI Stream] Error:", error);
    
    if (!res.headersSent) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : "Internal server error"
      });
    }
  }
}
