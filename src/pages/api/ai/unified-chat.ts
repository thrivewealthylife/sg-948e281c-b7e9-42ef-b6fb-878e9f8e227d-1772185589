
import type { NextApiRequest, NextApiResponse } from "next";
import { unifiedAIBrain, CoachingTask } from "@/services/unifiedAIBrain";

/**
 * UNIFIED AI ENDPOINT
 * 
 * Single API endpoint for all TWL AI coaching interactions.
 * Handles all task types through intelligent routing.
 * 
 * POST /api/ai/unified-chat
 * Body: {
 *   message: string;
 *   userId: string;
 *   sessionId?: string;
 *   pillarSlug?: string;
 *   forceTask?: CoachingTask;
 *   temperature?: number;
 *   stream?: boolean;
 * }
 */

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      message,
      userId,
      sessionId,
      pillarSlug,
      forceTask,
      temperature,
      stream
    } = req.body;

    // Validation
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Streaming response
    if (stream) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      let fullResponse = "";

      try {
        await unifiedAIBrain.processMessage(
          message,
          userId,
          {
            sessionId,
            pillarSlug,
            forceTask,
            temperature,
            useStreaming: true,
            onChunk: (chunk) => {
              fullResponse += chunk;
              res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
            }
          }
        );

        res.write(`data: [DONE]\n\n`);
        res.end();
      } catch (error) {
        console.error("[unified-chat] Streaming error:", error);
        res.write(`data: ${JSON.stringify({ 
          error: "Streaming failed",
          message: error instanceof Error ? error.message : "Unknown error"
        })}\n\n`);
        res.end();
      }

      return;
    }

    // Regular response
    const response = await unifiedAIBrain.processMessage(
      message,
      userId,
      {
        sessionId,
        pillarSlug,
        forceTask: forceTask as any,
        temperature,
        useStreaming: true,
        onChunk: (chunk: string) => {
          res.write(chunk);
        },
      }
    );

    return res.status(200).json({
      success: true,
      ...response
    });

  } catch (error) {
    console.error("[unified-chat] Error:", error);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
