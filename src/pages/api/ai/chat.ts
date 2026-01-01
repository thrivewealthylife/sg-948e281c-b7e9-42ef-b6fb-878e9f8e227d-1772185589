import type { NextApiRequest, NextApiResponse } from "next";
import { OpenAI } from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const config = {
  runtime: "nodejs",
  maxDuration: 60,
};

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages, userId } = req.body as {
      messages: ChatMessage[];
      userId?: string;
    };

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages format" });
    }

    if (!process.env.OPENAI_API_KEY) {
      console.error("[AI Chat] Missing OpenAI API key");
      return res.status(500).json({ error: "OpenAI API key not configured" });
    }

    console.log(`[AI Chat] Starting stream for user: ${userId || "anonymous"}`);
    console.log(`[AI Chat] Message count: ${messages.length}`);

    // Set up SSE headers for streaming
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    // Create streaming completion
    const stream = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: messages,
      temperature: 0.7,
      max_tokens: 1000,
      stream: true,
    });

    // Stream the response
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        // Send as SSE format
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    // Send completion signal
    res.write(`data: [DONE]\n\n`);
    res.end();

    console.log(`[AI Chat] Stream completed for user: ${userId || "anonymous"}`);
  } catch (error: unknown) {
    console.error("[AI Chat] Error:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    if (!res.headersSent) {
      return res.status(500).json({ 
        error: "Failed to process chat request",
        details: errorMessage 
      });
    } else {
      // If headers already sent, write error as SSE
      res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
      res.end();
    }
  }
}