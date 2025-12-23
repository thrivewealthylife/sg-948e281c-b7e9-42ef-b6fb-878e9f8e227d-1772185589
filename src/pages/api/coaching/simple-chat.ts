import type { NextApiRequest, NextApiResponse } from "next";
import { simpleCoacingChatService } from "@/services/simpleCoacingChatService";

/**
 * SIMPLE COACHING CHAT API ENDPOINT
 * 
 * Handles streaming chat with TWL Concierge
 * Uses direct OpenAI API (no complex agent SDK)
 */

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message, userId, userName } = req.body;

    // Validation
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "User ID is required" });
    }

    const displayName = userName || "there";

    console.log("[simple-chat] 💬 Request:", {
      userId: userId.substring(0, 8),
      userName: displayName,
      messageLength: message.length
    });

    // Set up Server-Sent Events (SSE) for streaming
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    // Send initial status
    res.write(`data: ${JSON.stringify({
      type: "status",
      content: "Connecting to TWL Concierge..."
    })}\n\n`);

    let chunkCount = 0;

    // Stream response
    const result = await simpleCoacingChatService.sendMessageStream(
      message,
      userId,
      displayName,
      (chunk: string) => {
        chunkCount++;
        
        // Send chunk to client
        res.write(`data: ${JSON.stringify({
          type: "chunk",
          content: chunk
        })}\n\n`);

        // Log progress
        if (chunkCount === 1 || chunkCount % 10 === 0) {
          console.log(`[simple-chat] 📦 Chunk ${chunkCount}`);
        }
      }
    );

    console.log("[simple-chat] ✅ Response completed:", {
      totalChunks: chunkCount,
      responseLength: result.fullResponse.length,
      suggestionsCount: result.suggestions?.length || 0
    });

    // Send content suggestions if available
    if (result.suggestions && result.suggestions.length > 0) {
      res.write(`data: ${JSON.stringify({
        type: "suggestions",
        content: result.suggestions
      })}\n\n`);
    }

    // Send completion signal
    res.write(`data: ${JSON.stringify({
      type: "done",
      content: "Response complete"
    })}\n\n`);

    res.write("data: [DONE]\n\n");
    res.end();

  } catch (error) {
    console.error("[simple-chat] ❌ Error:", error);
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : "An unexpected error occurred";

    // Send error in SSE format
    res.write(`data: ${JSON.stringify({
      type: "error",
      content: `I'm experiencing technical difficulties. ${errorMessage}`
    })}\n\n`);

    res.write("data: [DONE]\n\n");
    res.end();
  }
}