/**
 * AI Coach Chat API (Streaming)
 * Mindvalley-style backend architecture for TWL AI Coach
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { TwlChatRequest } from "@/types/aiCoach";
import { runTwlWorkflowStream } from "@/services/twlAgentWorkflow";

export const config = {
  api: {
    bodyParser: true,
    responseLimit: false,
  },
  maxDuration: 300,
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

    // 2. Create authenticated Supabase client for this user
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new Error("Missing authorization header");
    }
    const token = authHeader.substring(7);
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const authenticatedSupabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    // 3. Parse request body
    const { sessionId, threadId, message, metadata } = req.body as TwlChatRequest;
    
    // Support legacy threadId
    const effectiveSessionId = sessionId || threadId;

    if (!message || typeof message !== "string") {
      res.write("Error: Message is required");
      return res.end();
    }

    // 4. Ensure session exists (create if needed)
    let ensuredSessionId = effectiveSessionId;
    if (!ensuredSessionId) {
      console.log("[Chat API] 🆕 Creating new session for user:", userId);
      
      // Logic for new session: Close previous open sessions first
      await authenticatedSupabase
        .from("ai_coach_sessions")
        .update({ ended_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("ended_at", null);

      const { data: newSession, error: sessionError } = await authenticatedSupabase
        .from("ai_coach_sessions")
        .insert({
          user_id: userId,
          title: null,
          session_type: "text",
          metadata: (metadata as any) || null,
        })
        .select()
        .single();

      if (sessionError) {
        throw new Error(`Failed to create session: ${sessionError.message}`);
      }
      ensuredSessionId = newSession.id;
      console.log("[Chat API] ✅ New session created:", ensuredSessionId);
      
      // Send session ID as custom header so client can track it
      res.setHeader("X-Session-Id", ensuredSessionId);
    } else {
      console.log("[Chat API] 📝 Using existing session:", ensuredSessionId);
      res.setHeader("X-Session-Id", ensuredSessionId);
    }

    // 5. Save user message
    const { error: userMsgError } = await authenticatedSupabase
      .from("ai_coach_messages")
      .insert({
        session_id: ensuredSessionId,
        user_id: userId,
        role: "user",
        content: message,
        metadata: (metadata as any) || null,
      });

    if (userMsgError) {
      throw new Error(`Failed to save user message: ${userMsgError.message}`);
    }

    // 6. Load conversation history
    const { data: historyData, error: historyError } = await authenticatedSupabase
      .from("ai_coach_messages")
      .select("*")
      .eq("session_id", ensuredSessionId)
      .order("created_at", { ascending: false })
      .limit(30);

    if (historyError) {
      throw new Error(`Failed to load history: ${historyError.message}`);
    }

    const history = (historyData || []).reverse().map(m => ({
      ...m,
      session_id: m.session_id!,
      role: m.role as "user" | "assistant" | "system",
      metadata: (m.metadata as Record<string, unknown>) || null,
    }));

    // 7. Create placeholder for assistant message
    const { data: assistantMsg, error: assistantMsgError } = await authenticatedSupabase
      .from("ai_coach_messages")
      .insert({
        session_id: ensuredSessionId,
        user_id: userId,
        role: "assistant",
        content: "",
        metadata: { status: "streaming" },
      })
      .select()
      .single();

    if (assistantMsgError) {
      throw new Error(`Failed to create assistant message: ${assistantMsgError.message}`);
    }

    let fullText = "";

    try {
      // 8. Stream from TWL multi-agent workflow
      // Note: runTwlWorkflowStream needs to be updated or we map params here
      // Assuming runTwlWorkflowStream accepts sessionId or we need to update it too
      // Checking services/twlAgentWorkflow.ts - it likely expects threadId
      
      const { stream, suggestionsPromise, titlePromise } = await runTwlWorkflowStream({
        userId,
        threadId: ensuredSessionId, // Passing sessionId as threadId
        history,
        userMessage: message,
        metadata,
      });

      // 9. Stream chunks to client
      // Session ID is already saved in database, no need to send it in stream

      for await (const chunk of stream) {
        fullText += chunk;
        res.write(chunk);
      }

      // 10. Finalize suggestions and title in parallel
      const [suggestionsResult, titleResult] = await Promise.allSettled([
        suggestionsPromise,
        titlePromise,
      ]);

      const finalSuggestions =
        suggestionsResult.status === "fulfilled"
          ? suggestionsResult.value
          : fallbackSuggestions(message);

      // 11. Update session title if this is a new session
      if (titleResult.status === "fulfilled" && titleResult.value) {
        await authenticatedSupabase
          .from("ai_coach_sessions")
          .update({ title: titleResult.value })
          .eq("id", ensuredSessionId)
          .eq("user_id", userId);
      }

      // 12. Persist final assistant message with suggestions
      console.log(`[Chat API] ====== UPDATING ASSISTANT MESSAGE ======`);
      console.log(`[Chat API] Message ID: ${assistantMsg.id}`);
      console.log(`[Chat API] User ID: ${userId}`);
      console.log(`[Chat API] Session ID: ${ensuredSessionId}`);
      console.log(`[Chat API] Content length: ${fullText.length} chars`);
      console.log(`[Chat API] Content preview: ${fullText.substring(0, 100)}...`);
      console.log(`[Chat API] Suggestions count: ${finalSuggestions.length}`);
      
      // First, verify the message exists
      const { data: existingMsg, error: checkError } = await authenticatedSupabase
        .from("ai_coach_messages")
        .select("id, role, content, user_id")
        .eq("id", assistantMsg.id)
        .single();

      if (checkError) {
        console.error(`[Chat API] ❌ Cannot find message to update:`, checkError);
      } else {
        console.log(`[Chat API] ✅ Found existing message:`, existingMsg);
      }

      // Now try the update with detailed logging
      const updatePayload = {
        content: fullText || "I apologize, but I couldn't generate a response.",
        metadata: {
          status: "done",
          suggestions: finalSuggestions,
        },
      };
      
      console.log(`[Chat API] Update payload:`, JSON.stringify(updatePayload, null, 2));
      
      const { data: updateResult, error: updateError } = await authenticatedSupabase
        .from("ai_coach_messages")
        .update(updatePayload)
        .eq("id", assistantMsg.id)
        .eq("user_id", userId)
        .select();

      if (updateError) {
        console.error(`[Chat API] ❌ Failed to update assistant message:`, updateError);
        console.error(`[Chat API] Error details:`, JSON.stringify(updateError, null, 2));
        
        // Try alternative update without user_id filter (relying on RLS)
        console.log(`[Chat API] 🔄 Retrying update without user_id filter...`);
        const { data: retryResult, error: retryError } = await authenticatedSupabase
          .from("ai_coach_messages")
          .update(updatePayload)
          .eq("id", assistantMsg.id)
          .select();
        
        if (retryError) {
          console.error(`[Chat API] ❌ Retry also failed:`, retryError);
        } else {
          console.log(`[Chat API] ✅ Retry successful!`, retryResult);
        }
      } else {
        console.log(`[Chat API] ✅ Assistant message updated successfully`);
        console.log(`[Chat API] Updated rows:`, updateResult?.length || 0);
        console.log(`[Chat API] Updated data:`, JSON.stringify(updateResult, null, 2));
      }
      console.log(`[Chat API] =========================================`);

      res.end();
    } catch (streamError: any) {
      console.error("Streaming error:", streamError);

      // Persist error state
      await authenticatedSupabase
        .from("ai_coach_messages")
        .update({
          content: fullText || "I apologize, but something went wrong while generating my response.",
          metadata: {
            status: "error",
            error: String(streamError?.message || streamError),
          },
        })
        .eq("id", assistantMsg.id)
        .eq("user_id", userId);

      res.end();
    }
  } catch (error: any) {
    console.error("Chat API error:", error);
    res.write(`Error: ${error?.message || "Internal server error"}`);
    res.end();
  }
}