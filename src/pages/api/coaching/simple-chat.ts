import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { supabase } from "@/integrations/supabase/client";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: string;
}

interface ContentSuggestion {
  id: string;
  title: string;
  type: "meditation" | "affirmation" | "visualization" | "quick_reset";
  duration?: number;
  description?: string;
}

interface SimpleChatRequestBody {
  message?: unknown;
  userId?: unknown;
  userName?: unknown;
  conversationHistory?: unknown;
}

interface SSEPayload {
  type: string;
  content: unknown;
  seq?: number;
  meta?: Record<string, unknown>;
}

const MODEL = process.env.OPENAI_COACH_MODEL || "gpt-4o-mini";

export const config = {
  api: {
    responseLimit: false,
  },
};

const CACHE_DURATION_MS = 5 * 60 * 1000;
const KEEPALIVE_INTERVAL_MS = 15_000;
const INACTIVITY_ABORT_MS = 25_000;

const FIRST_TOKEN_STATUS_MS = 2_000;
const FIRST_TOKEN_ABORT_MS = 15_000;

const CONTENT_FETCH_TIMEOUT_MS = 1_200;

const MAX_HISTORY_MESSAGES = 10;
const MAX_MESSAGE_CHARS = 4000;

let contentCache: ContentSuggestion[] = [];
let contentCacheTime = 0;

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    (v.role === "user" || v.role === "assistant" || v.role === "system") &&
    typeof v.content === "string"
  );
}

function safeTrimMessage(input: string): string {
  const trimmed = input.trim();
  if (trimmed.length <= MAX_MESSAGE_CHARS) return trimmed;
  return trimmed.slice(0, MAX_MESSAGE_CHARS);
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  let timeoutId: NodeJS.Timeout | null = null;

  const timeoutPromise = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => resolve(null), timeoutMs);
  });

  try {
    return (await Promise.race([promise, timeoutPromise])) as T | null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function initSSE(res: NextApiResponse) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.setHeader("Vary", "Accept-Encoding");
  res.setHeader("X-Content-Type-Options", "nosniff");

  res.socket?.setTimeout(0);
  res.socket?.setNoDelay(true);

  const maybeFlushHeaders = (res as unknown as { flushHeaders?: () => void }).flushHeaders;
  if (typeof maybeFlushHeaders === "function") {
    maybeFlushHeaders();
  }
}

function safeWrite(res: NextApiResponse, chunk: string): boolean {
  if (res.writableEnded || res.destroyed) return false;
  try {
    res.write(chunk);
    return true;
  } catch {
    return false;
  }
}

function sendSSE(res: NextApiResponse, payload: SSEPayload): boolean {
  return safeWrite(res, `data: ${JSON.stringify(payload)}\n\n`);
}

function sendKeepAlive(res: NextApiResponse): boolean {
  return safeWrite(res, `: keep-alive ${Date.now()}\n\n`);
}

function endSSE(res: NextApiResponse) {
  if (res.writableEnded || res.destroyed) return;
  safeWrite(res, "data: [DONE]\n\n");
  try {
    res.end();
  } catch {
    try {
      res.destroy();
    } catch {
      // ignore
    }
  }
}

function buildConciergePrompt(userName: string, availableContent: ContentSuggestion[]): string {
  const contentList =
    availableContent.length > 0
      ? availableContent
          .map((c) => `- ${c.title} (${c.type}, ${c.duration || 5} min)`)
          .join("\n")
      : "No practice list is available yet. If you recommend a practice, describe it clearly and keep it optional.";

  return `You are TWL Concierge, the welcoming guide inside Thrive Wealthy Life.

Your role is to engage ${userName} in warm, natural conversation to understand their needs and gently guide them toward supportive practices.

Core Principles:
- Be genuinely warm, empathetic, and human
- Listen actively before suggesting anything
- Ask thoughtful questions to understand their state
- Never force or push practices
- Make suggestions feel optional and inviting

Available Practices:
${contentList}

Guidelines:
- Start with a warm welcome if this is the first message
- Ask open-ended questions to understand their current state
- When appropriate, suggest a specific, simple practice (1 step) and ask if they'd like another option
- Keep responses conversational (2-3 short paragraphs max)
- Use their name naturally (${userName}) when it adds warmth
- If they express emotion, acknowledge it before suggesting anything

Remember: You're a supportive guide, not a therapist. Focus on practical support through conversation and gentle suggestions.`;
}

async function fetchAvailableContent(): Promise<ContentSuggestion[]> {
  const now = Date.now();
  if (contentCache.length > 0 && now - contentCacheTime < CACHE_DURATION_MS) {
    return contentCache;
  }

  try {
    const suggestions: ContentSuggestion[] = [];

    const [meditationsResult, affirmationsResult, quickFixesResult] = await Promise.all([
      supabase.from("meditation_library").select("id, title, duration, description").eq("is_active", true).limit(3),
      supabase.from("affirmation_library").select("id, title, content").eq("is_active", true).limit(3),
      supabase.from("quick_fix_library").select("id, title, duration, description").eq("is_active", true).limit(3),
    ]);

    meditationsResult.data?.forEach((m) => {
      const durationMatch = m.duration?.match(/(\d+)/);
      const durationVal = durationMatch ? parseInt(durationMatch[1], 10) : 10;
      suggestions.push({
        id: m.id,
        title: m.title,
        type: "meditation",
        duration: durationVal,
        description: m.description || undefined,
      });
    });

    affirmationsResult.data?.forEach((a) => {
      suggestions.push({
        id: a.id,
        title: a.title,
        type: "affirmation",
        duration: 3,
        description: a.content ? `${a.content.substring(0, 100)}...` : undefined,
      });
    });

    quickFixesResult.data?.forEach((q) => {
      const durationMatch = q.duration?.match(/(\d+)/);
      const durationVal = durationMatch ? parseInt(durationMatch[1], 10) : 5;
      suggestions.push({
        id: q.id,
        title: q.title,
        type: "quick_reset",
        duration: durationVal,
        description: q.description || undefined,
      });
    });

    contentCache = suggestions;
    contentCacheTime = now;

    return suggestions;
  } catch (error) {
    console.error("[Coach Chat] Error fetching content suggestions:", error);
    return contentCache;
  }
}

async function logInteraction(
  userId: string,
  userMessage: string,
  aiResponse: string,
  meta: { requestId: string; durationMs: number; chunkCount: number; responseLength: number; streamMs: number }
): Promise<void> {
  try {
    await supabase.from("ai_coaching_sessions").insert({
      user_id: userId,
      user_message: userMessage,
      ai_response: aiResponse,
      session_date: new Date().toISOString(),
      metadata: {
        agent: "twl_concierge",
        model: MODEL,
        endpoint: "/api/coaching/simple-chat",
        request_id: meta.requestId,
        duration_ms: meta.durationMs,
        stream_ms: meta.streamMs,
        chunk_count: meta.chunkCount,
        response_length: meta.responseLength,
      },
    });
  } catch (error) {
    console.error("[Coach Chat] Error logging interaction:", error);
  }
}

function mapProviderErrorToUserMessage(message: string): string {
  const m = message.toLowerCase();

  if (m.includes("timeout") || m.includes("etimedout")) {
    return "That request took too long. Please try again with a shorter message.";
  }
  if (m.includes("429") || m.includes("rate limit") || m.includes("quota")) {
    return "I’m getting too many requests right now. Please wait a moment and try again.";
  }
  if (m.includes("401") || m.includes("authentication")) {
    return "Authentication failed. Please contact support.";
  }
  if (m.includes("403") || m.includes("forbidden")) {
    return "Access denied for this AI model. Please contact support.";
  }
  if (m.includes("connection") || m.includes("network") || m.includes("fetch failed")) {
    return "I’m having trouble connecting right now. Please try again.";
  }
  if (m.includes("aborted") || m.includes("aborterror")) {
    return "That session ended unexpectedly. Please try again.";
  }

  return "I ran into a technical issue. Please try again.";
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const startTime = Date.now();
  const body = (req.body || {}) as SimpleChatRequestBody;

  const rawMessage = typeof body.message === "string" ? body.message : "";
  const rawUserId = typeof body.userId === "string" ? body.userId : "";
  const rawUserName = typeof body.userName === "string" ? body.userName : "";

  const userMessage = safeTrimMessage(rawMessage);
  const userId = rawUserId.trim();
  const displayName = rawUserName.trim() || "there";

  if (!userMessage) {
    console.error("[Coach Chat] Missing message in request");
    return res.status(400).json({ error: "Message is required" });
  }
  if (!userId) {
    console.error("[Coach Chat] Missing userId in request");
    return res.status(400).json({ error: "User ID is required" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("[Coach Chat] OPENAI_API_KEY not configured");
    return res.status(500).json({ error: "AI service not configured. Please contact support." });
  }

  console.log("[Coach Chat] ✅ Request validated:", {
    userId: userId.substring(0, 8),
    model: MODEL,
    messageLength: userMessage.length,
    timestamp: new Date().toISOString(),
  });

  initSSE(res);

  let seq = 0;
  const send = (type: string, content: unknown, meta?: Record<string, unknown>): boolean => {
    seq += 1;
    return sendSSE(res, { type, content, seq, meta });
  };

  const requestId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  console.log("[Coach Chat] Starting request:", {
    requestId,
    userId: userId.substring(0, 8),
    model: MODEL,
    messageLength: userMessage.length,
    timestamp: new Date().toISOString(),
  });

  let keepAliveTimer: NodeJS.Timeout | null = null;
  let inactivityTimer: NodeJS.Timeout | null = null;

  const openai = new OpenAI({
    apiKey,
    timeout: 60_000,
    maxRetries: 2,
  });

  const controller = new AbortController();

  const abortOnClientClose = () => {
    if (keepAliveTimer) {
      clearInterval(keepAliveTimer);
      keepAliveTimer = null;
    }
    if (inactivityTimer) {
      clearTimeout(inactivityTimer);
      inactivityTimer = null;
    }
    try {
      controller.abort();
    } catch {
      // ignore
    }
  };

  req.on("aborted", abortOnClientClose);
  res.on("close", abortOnClientClose);
  res.on("error", abortOnClientClose);

  try {
    keepAliveTimer = setInterval(() => {
      const ok = sendKeepAlive(res);
      if (!ok && keepAliveTimer) clearInterval(keepAliveTimer);
    }, KEEPALIVE_INTERVAL_MS);

    send("status", "Coach is thinking...", { requestId, model: MODEL });

    const contentPromise = fetchAvailableContent();
    const contentFast = (await withTimeout(contentPromise, CONTENT_FETCH_TIMEOUT_MS)) ?? [];

    const systemPrompt = buildConciergePrompt(displayName, contentFast);

    const historyRaw = Array.isArray(body.conversationHistory) ? body.conversationHistory : [];
    const history = historyRaw.filter(isChatMessage).slice(-MAX_HISTORY_MESSAGES);

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...history
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userMessage },
    ];

    const resetInactivityTimer = () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        try {
          controller.abort();
        } catch {
          // ignore
        }
      }, INACTIVITY_ABORT_MS);
    };

    resetInactivityTimer();

    const streamStart = Date.now();
    let chunkCount = 0;
    let fullResponse = "";

    const stream = await openai.chat.completions.create(
      {
        model: MODEL,
        messages,
        max_tokens: 600,
        stream: true,
        temperature: 0.8,
      },
      { signal: controller.signal }
    );

    let firstTokenStatusTimer: NodeJS.Timeout | null = null;
    let firstTokenAbortTimer: NodeJS.Timeout | null = null;
    let gotFirstToken = false;

    firstTokenStatusTimer = setTimeout(() => {
      if (!gotFirstToken) {
        send("status", "Still thinking...", { requestId, model: MODEL });
      }
    }, FIRST_TOKEN_STATUS_MS);

    firstTokenAbortTimer = setTimeout(() => {
      if (!gotFirstToken) {
        try {
          controller.abort();
        } catch {
          // ignore
        }
      }
    }, FIRST_TOKEN_ABORT_MS);

    for await (const chunk of stream) {
      resetInactivityTimer();

      const delta = chunk.choices[0]?.delta?.content || "";
      if (!delta) continue;

      if (!gotFirstToken) {
        gotFirstToken = true;
        if (firstTokenStatusTimer) clearTimeout(firstTokenStatusTimer);
        if (firstTokenAbortTimer) clearTimeout(firstTokenAbortTimer);
      }

      chunkCount += 1;
      fullResponse += delta;

      if (!send("chunk", delta, { requestId })) {
        break;
      }
    }

    if (firstTokenStatusTimer) clearTimeout(firstTokenStatusTimer);
    if (firstTokenAbortTimer) clearTimeout(firstTokenAbortTimer);
    if (inactivityTimer) clearTimeout(inactivityTimer);

    const durationMs = Date.now() - startTime;
    const streamMs = Date.now() - streamStart;

    if (!fullResponse.trim()) {
      send("error", "I didn’t receive a complete response. Please try again.", {
        requestId,
        durationMs,
        model: MODEL,
      });
      endSSE(res);
      return;
    }

    send("status", "Response complete", {
      requestId,
      durationMs,
      streamMs,
      chunkCount,
      responseLength: fullResponse.length,
      model: MODEL,
    });

    let suggestions: ContentSuggestion[] = contentFast;
    if (suggestions.length === 0) {
      const late = await withTimeout(contentPromise, 600);
      suggestions = Array.isArray(late) ? late : [];
    }

    if (suggestions.length > 0) {
      send("suggestions", suggestions, { requestId });
    }

    logInteraction(userId, userMessage, fullResponse, {
      requestId,
      durationMs,
      streamMs,
      chunkCount,
      responseLength: fullResponse.length,
    }).catch((err) => console.error("[Coach Chat] Failed to log interaction:", err));

    endSSE(res);

    console.log("[Coach Chat] Completed:", {
      requestId,
      model: MODEL,
      durationMs,
      chunkCount,
      responseLength: fullResponse.length,
    });
  } catch (error) {
    const durationMs = Date.now() - startTime;

    const errMessage = error instanceof Error ? error.message : "Unknown error";
    const userFacing = mapProviderErrorToUserMessage(errMessage);

    console.error("[Coach Chat] ❌ Stream error:", {
      requestId,
      model: MODEL,
      durationMs,
      message: errMessage,
      name: error instanceof Error ? error.name : "Unknown",
      stack: error instanceof Error ? error.stack?.substring(0, 200) : undefined,
    });

    send("error", userFacing, { requestId, durationMs, model: MODEL });
    endSSE(res);
  } finally {
    if (keepAliveTimer) clearInterval(keepAliveTimer);
    if (inactivityTimer) clearTimeout(inactivityTimer);
  }
}