import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

interface OpenAIStreamRequest {
  messages: Array<{ role: string; content: string }>;
  model?: string;
  temperature?: number;
  stream?: boolean;
  user?: string;
  max_tokens?: number;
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
    const { messages, model = "gpt-4-turbo-preview", temperature = 0.7, max_tokens = 1000, user } = req.body as OpenAIStreamRequest;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required" });
    }

    const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    if (!apiKey || apiKey === "sk-your-actual-openai-api-key-here") {
      console.error("[OpenAI Stream] API key not configured");
      return res.status(503).json({ error: "OpenAI is not configured" });
    }

    console.log("[OpenAI Stream] Starting stream request:", {
      model,
      messageCount: messages.length,
      user
    });

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens,
        user,
        stream: true
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[OpenAI Stream] OpenAI API error:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      });
      return res.status(response.status).json({ 
        error: `OpenAI API error: ${response.status} - ${errorText}` 
      });
    }

    console.log("[OpenAI Stream] ✅ Connected to OpenAI stream");

    // Set up SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // Disable nginx buffering

    const reader = response.body?.getReader();
    if (!reader) {
      console.error("[OpenAI Stream] No readable stream from OpenAI");
      return res.status(500).json({ error: "Failed to read response stream" });
    }

    const decoder = new TextDecoder();
    let chunkCount = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          console.log(`[OpenAI Stream] ✅ Stream completed - sent ${chunkCount} chunks`);
          res.write("data: [DONE]\n\n");
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(line => line.trim() !== "");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            
            if (data === "[DONE]") {
              res.write("data: [DONE]\n\n");
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              
              if (content) {
                chunkCount++;
                if (chunkCount <= 3 || chunkCount % 20 === 0) {
                  console.log(`[OpenAI Stream] 📦 Chunk ${chunkCount}`);
                }
                // Send in simplified format for client parsing
                res.write(`data: ${JSON.stringify({ content })}\n\n`);
              }
            } catch (parseError) {
              // Skip unparseable chunks
              console.warn("[OpenAI Stream] ⚠️ Failed to parse chunk");
            }
          }
        }
      }
    } finally {
      res.end();
    }
  } catch (error) {
    console.error("[OpenAI Stream] Fatal error:", error);
    if (!res.headersSent) {
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Internal server error" 
      });
    } else {
      res.end();
    }
  }
}
