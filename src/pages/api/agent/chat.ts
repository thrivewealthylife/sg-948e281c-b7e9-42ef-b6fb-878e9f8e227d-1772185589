import OpenAI from "openai";
import type { NextApiRequest, NextApiResponse } from "next";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

/**
 * OPENAI AGENT CHAT ENDPOINT
 *
 * Calls OpenAI Agent using the workflow ID from env.
 * The Agent ID (wf_...) is used as the model parameter.
 */

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const AGENT_WORKFLOW_ID = process.env.OPENAI_AGENT_ID_TWL_COACH;

function validateConfig() {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  if (!AGENT_WORKFLOW_ID) {
    throw new Error("OPENAI_AGENT_ID_TWL_COACH is not configured");
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    validateConfig();
  } catch (configError) {
    console.error("[agent/chat] ❌ Config error:", configError);
    return res.status(500).json({
      error: "Configuration error",
      message: configError instanceof Error ? configError.message : "Unknown config error",
    });
  }

  try {
    const {
      messages,
      userId,
      temperature = 0.7,
      stream = true,
    } = req.body as {
      messages: Array<{ role: string; content: string }>;
      userId?: string;
      temperature?: number;
      stream?: boolean;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    // Use the Agent Workflow ID as the model
    const modelToUse = AGENT_WORKFLOW_ID!;

    // Cast messages to OpenAI format
    const chatMessages: ChatCompletionMessageParam[] = messages.map((m) => ({
      role: m.role as "system" | "user" | "assistant",
      content: m.content,
    }));

    const openai = new OpenAI({
      apiKey: OPENAI_API_KEY,
      baseURL: process.env.OPENAI_API_BASE || "https://api.openai.com/v1",
    });

    console.log("[agent/chat] 🤖 Calling Agent Workflow:", {
      workflowId: modelToUse,
      messageCount: chatMessages.length,
      userId: userId ? userId.substring(0, 8) : "anonymous",
      stream,
      temperature,
    });

    if (stream) {
      // SSE headers
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Content-Type-Options", "nosniff");

      try {
        const streamResponse = await openai.chat.completions.create({
          model: modelToUse,
          messages: chatMessages,
          temperature,
          stream: true,
          user: userId || undefined,
        });

        let chunkCount = 0;
        let accumulatedText = "";

        console.log("[agent/chat] 🌊 Streaming from Agent...");

        for await (const chunk of streamResponse) {
          const content = chunk.choices[0]?.delta?.content;

          if (!content) {
            continue;
          }

          chunkCount += 1;
          accumulatedText += content;

          // Send chunk in SSE format
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }

        console.log("[agent/chat] ✅ Agent stream complete:", {
          chunks: chunkCount,
          length: accumulatedText.length,
        });

        res.write("data: [DONE]\n\n");
        res.end();
      } catch (streamError) {
        console.error("[agent/chat] ❌ Agent stream error:", streamError);
        
        if (!res.headersSent) {
          return res.status(500).json({
            error: "Agent streaming failed",
            message: streamError instanceof Error ? streamError.message : "Unknown stream error",
          });
        }

        res.write(
          `data: ${JSON.stringify({
            error: streamError instanceof Error ? streamError.message : "Unknown stream error",
          })}\n\n`
        );
        res.write("data: [DONE]\n\n");
        res.end();
      }

      return;
    }

    // Non-streaming fallback
    try {
      const completion = await openai.chat.completions.create({
        model: modelToUse,
        messages: chatMessages,
        temperature,
        user: userId || undefined,
      });

      const responseMessage = completion.choices[0]?.message?.content || "";
      
      console.log("[agent/chat] ✅ Agent non-streaming response:", {
        length: responseMessage.length,
      });

      return res.status(200).json({ message: responseMessage });
    } catch (nonStreamError) {
      console.error("[agent/chat] ❌ Agent non-streaming error:", nonStreamError);
      
      return res.status(500).json({
        error: "Agent request failed",
        message: nonStreamError instanceof Error ? nonStreamError.message : "Unknown error",
      });
    }
  } catch (error) {
    console.error("[agent/chat] ❌ Unexpected error:", error);
    
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}