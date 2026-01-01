/**
 * AI Coach Chat API (Streaming)
 * Mindvalley-style backend architecture for TWL AI Coach
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { TwlChatRequest } from "@/types/aiCoach";
import { agentChatService } from "@/services/agentChatService";
import { runTwlWorkflowStream } from "@/services/twlAgentWorkflow";

export const config = {
  api: {
    bodyParser: true,
    responseLimit: false,
  },
  maxDuration: 300, // 5 minutes for long streaming responses
};

/**
 * Set headers for text streaming
 */
function setStreamHeaders(res: NextApiResponse): void {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // Disable nginx buffering
}

/**
 * Get authenticated user ID from request
 */
async function getAuthedUserId(req: NextApiRequest): Promise<string> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    throw new Error("Missing authorization header");
  }

  const token = authHeader.substring(7);
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new Error("Unauthorized");
  }

  return user.id;
}

/**
 * Fallback suggestions if generation fails
 */
function fallbackSuggestions(userMessage: string): string[] {
  return [
    "Help me understand this better",
    "What should I focus on next?",
    "Guide me through a quick practice",
  ];
}

/**
 * Main streaming chat handler
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  setStreamHeaders(res);

  try {
    // 1. Authenticate user
    const userId = await getAuthedUserId(req);

    // 2. Parse request body
    const { threadId, message, metadata } = req.body as TwlChatRequest;

    if (!message || typeof message !== "string") {
      res.write("Error: Message is required");
      return res.end();
    }

    // 3. Ensure thread exists (create if needed)
    let ensuredThreadId = threadId;
    if (!ensuredThreadId) {
      const newThread = await agentChatService.createThread({
        userId,
        title: null,
        metadata: metadata || null,
      });
      ensuredThreadId = newThread.id;
    }

    // 4. Save user message
    await agentChatService.appendMessage({
      threadId: ensuredThreadId,
      userId,
      role: "user",
      content: message,
      metadata: metadata || null,
    });

    // 5. Load conversation history
    const history = await agentChatService.getRecentMessages(
      ensuredThreadId,
      30 // Last 30 messages for context
    );

    // 6. Create placeholder for assistant message
    const assistantMsg = await agentChatService.appendMessage({
      threadId: ensuredThreadId,
      userId: null, // null for assistant
      role: "assistant",
      content: "",
      metadata: { status: "streaming" },
    });

    let fullText = "";

    try {
      // 7. Stream from TWL multi-agent workflow
      const { stream, suggestionsPromise, titlePromise } = await runTwlWorkflowStream({
        userId,
        threadId: ensuredThreadId,
        history,
        userMessage: message,
        metadata,
      });

      // 8. Stream chunks to client
      for await (const chunk of stream) {
        fullText += chunk;
        res.write(chunk);
      }

      // 9. Finalize suggestions and title in parallel
      const [suggestionsResult, titleResult] = await Promise.allSettled([
        suggestionsPromise,
        titlePromise,
      ]);

      const finalSuggestions =
        suggestionsResult.status === "fulfilled"
          ? suggestionsResult.value
          : fallbackSuggestions(message);

      // 10. Update thread title if this is a new thread
      if (titleResult.status === "fulfilled" && titleResult.value) {
        await agentChatService.updateThreadTitle({
          threadId: ensuredThreadId,
          userId,
          title: titleResult.value,
        });
      }

      // 11. Persist final assistant message with suggestions
      await agentChatService.updateMessage({
        messageId: assistantMsg.id,
        userId,
        content: fullText || "I apologize, but I couldn't generate a response.",
        metadata: {
          status: "done",
          suggestions: finalSuggestions,
        },
      });

      res.end();
    } catch (streamError: any) {
      console.error("Streaming error:", streamError);

      // Persist error state
      await agentChatService.updateMessage({
        messageId: assistantMsg.id,
        userId,
        content: fullText || "I apologize, but something went wrong while generating my response.",
        metadata: {
          status: "error",
          error: String(streamError?.message || streamError),
        },
      });

      res.end();
    }
  } catch (error: any) {
    console.error("Chat API error:", error);
    res.write(`Error: ${error?.message || "Internal server error"}`);
    res.end();
  }
}