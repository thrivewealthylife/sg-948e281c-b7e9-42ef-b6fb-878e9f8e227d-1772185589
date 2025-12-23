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

const MODEL = process.env.OPENAI_COACH_MODEL || "gpt-5";
const CACHE_DURATION_MS = 5 * 60 * 1000;
const KEEPALIVE_INTERVAL_MS = 15_000;
const INACTIVITY_ABORT_MS = 25_000;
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

function initSSE(res: NextApiResponse) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.setHeader("Vary", "Accept-Encoding");

  res.socket?.setTimeout(0);
  res.socket?.setNoDelay(true);

  if (typeof (res as unknown as { flushHeaders?: () => void }).flushHeaders === "function") {
    (res as unknown as { flushHeaders: () => void }).flushHeaders();
  }
}

function sendSSE(res: NextApiResponse, payload: SSEPayload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function sendKeepAlive(res: NextApiResponse) {
  res.write(`: keep-alive ${Date.now()}\n\n`);
}

function buildConciergePrompt(userName: string, availableContent: ContentSuggestion[]): string {
  const contentList =
    availableContent.length > 0
      ? availableContent
          .map((c) => `- ${c.title} (${c.type}, ${c.duration || 5} min)`)
          .join("\n")
      : "Content library is currently loading...";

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
- When appropriate, suggest specific practices from the available list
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

async function logInteraction(userId: string, userMessage: string, aiResponse: string): Promise<void> {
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
    return res.status(400).json({ error: "Message is required" });
  }
  if (!userId) {
    return res.status(400).json({ error: "User ID is required" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OPENAI_API_KEY not configured" });
  }
  if (!apiKey.startsWith("sk-")) {
    return res.status(500).json({ error: "Invalid OpenAI API key format" });
  }

  initSSE(res);

  let seq = 0;
  const send = (type: string, content: unknown, meta?: Record<string, unknown>) => {
    seq += 1;
    sendSSE(res, { type, content, seq, meta });
  };

  const requestId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  console.log("[Coach Chat] Request:", {
    requestId,
    userId: userId.substring(0, 8),
    model: MODEL,
    messageLength: userMessage.length,
    timestamp: new Date().toISOString(),
  });

  let keepAliveTimer: NodeJS.Timeout | null = null;

  try {
    keepAliveTimer = setInterval(() => {
      try {
        sendKeepAlive(res);
      } catch {
        // ignore
      }
    }, KEEPALIVE_INTERVAL_MS);

    send("status", "Coach is thinking...", { requestId, model: MODEL });

    const availableContent = await fetchAvailableContent();

    const systemPrompt = buildConciergePrompt(displayName, availableContent);

    const historyRaw = Array.isArray(body.conversationHistory) ? body.conversationHistory : [];
    const history = historyRaw.filter(isChatMessage).slice(-MAX_HISTORY_MESSAGES);

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...history
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userMessage },
    ];

    const openai = new OpenAI({
      apiKey,
      timeout: 60_000,
      maxRetries: 2,
    });

    const controller = new AbortController();

    const abortOnClientClose = () => {
      try {
        controller.abort();
      } catch {
        // ignore
      }
    };

    req.on("aborted", abortOnClientClose);
    res.on("close", abortOnClientClose);

    let inactivityTimer: NodeJS.Timeout | null = null;

    const resetInactivityTimer = () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        controller.abort();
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

    for await (const chunk of stream) {
      resetInactivityTimer();
      const delta = chunk.choices[0]?.delta?.content || "";
      if (!delta) continue;

      chunkCount += 1;
      fullResponse += delta;

      send("chunk", delta);

      if (chunkCount === 1 || chunkCount % 20 === 0) {
        console.log("[Coach Chat] Stream progress:", {
          requestId,
          chunkCount,
          responseLength: fullResponse.length,
        });
      }
    }

    if (inactivityTimer) clearTimeout(inactivityTimer);

    const durationMs = Date.now() - startTime;
    const streamMs = Date.now() - streamStart;

    if (!fullResponse.trim()) {
      send("error", "I didn’t receive a complete response. Please try again.", {
        requestId,
        durationMs,
      });
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    send("status", "Response complete", {
      requestId,
      durationMs,
      streamMs,
      chunkCount,
      responseLength: fullResponse.length,
    });

    if (availableContent.length > 0) {
      send("suggestions", availableContent, { requestId });
    }

    logInteraction(userId, userMessage, fullResponse).catch((err) =>
      console.error("[Coach Chat] Failed to log interaction:", err)
    );

    res.write("data: [DONE]\n\n");
    res.end();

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

    console.error("[Coach Chat] Error:", {
      requestId,
      model: MODEL,
      durationMs,
      message: errMessage,
      name: error instanceof Error ? error.name : "Unknown",
    });

    try {
      send("error", userFacing, { requestId, durationMs, model: MODEL });
      res.write("data: [DONE]\n\n");
      res.end();
    } catch (sendError) {
      console.error("[Coach Chat] Failed sending SSE error:", sendError);
      try {
        if (!res.headersSent) {
          res.status(500).json({ error: userFacing });
        } else {
          res.end();
        }
      } catch {
        // ignore
      }
    }
  } finally {
    if (keepAliveTimer) clearInterval(keepAliveTimer);
  }
}