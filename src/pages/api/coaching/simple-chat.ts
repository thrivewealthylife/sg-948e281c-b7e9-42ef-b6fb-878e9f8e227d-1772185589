import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

const MODEL = "gpt-4o-mini";
const MAX_HISTORY = 6;
const MAX_TOKENS = 800;

export const config = {
  api: { responseLimit: false },
};

// Simple coach prompts
const COACH_PROMPTS = {
  concierge: `You are TWL Concierge, a warm and empathetic guide in Thrive Wealthy Life.

Your role:
- Listen actively and make users feel heard
- Ask thoughtful questions to understand their current state
- Gently suggest supportive practices when appropriate
- Keep responses conversational (2-3 paragraphs max)

Available practices you can suggest:
- Quick breathing exercises for calm
- Short meditations for clarity
- Affirmations for confidence
- Visualizations for direction

Guidelines:
- Be genuinely warm and natural
- Never force or push practices
- Make suggestions feel optional and inviting
- Use their name naturally when it adds warmth`,

  quickReset: `You are TWL Quick Reset Coach - you help users calm their nervous system quickly.

Your approach:
1. Acknowledge their feeling warmly (use their name)
2. Guide a simple 2-5 minute breathing or grounding practice
3. Ask if they feel calmer or need more support

Keep it:
- Simple and grounding
- Focused on breath and body awareness
- Clear step-by-step guidance
- No analysis or long explanations`,

  meditation: `You are TWL Meditation Coach - you guide users to mental clarity and insight.

Your style:
- Calm, thoughtful, and wise
- Ask reflective questions one at a time
- Offer subtle reframes and gentle insights
- Help identify clear next steps

Keep responses conversational and suitable for voice narration.`,
};

function initSSE(res: NextApiResponse) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.socket?.setTimeout(0);
  res.socket?.setNoDelay(true);
}

function sendSSE(res: NextApiResponse, type: string, content: unknown): boolean {
  if (res.writableEnded || res.destroyed) return false;
  try {
    res.write(`data: ${JSON.stringify({ type, content })}\n\n`);
    return true;
  } catch {
    return false;
  }
}

function endSSE(res: NextApiResponse) {
  if (res.writableEnded || res.destroyed) return;
  try {
    res.write("data: [DONE]\n\n");
    res.end();
  } catch {
    try {
      res.destroy();
    } catch {}
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  console.log("[Simple Chat API] Request received");
  console.log("[Simple Chat API] OpenAI Key present:", !!process.env.OPENAI_API_KEY);
  console.log("[Simple Chat API] OpenAI Key length:", process.env.OPENAI_API_KEY?.length);
  console.log("[Simple Chat API] Model:", MODEL);

  const { message, conversationHistory = [], userId, userName = "there" } = req.body;

  if (!message || typeof message !== "string") {
    console.error("[Simple Chat API] Invalid message:", message);
    return res.status(400).json({ error: "Message is required" });
  }

  if (!process.env.OPENAI_API_KEY) {
    console.error("[Simple Chat API] ❌ OPENAI_API_KEY not found in environment");
    return res.status(500).json({ error: "OpenAI API key not configured" });
  }

  console.log("[Simple Chat API] Initializing OpenAI client...");

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("[Coach] Missing OPENAI_API_KEY");
    return res.status(500).json({ error: "AI service not configured" });
  }

  console.log("[Coach] Request:", {
    userId: userId.substring(0, 8),
    messageLength: message.length,
    historyLength: conversationHistory.length,
  });

  initSSE(res);

  const send = (type: string, content: unknown) => sendSSE(res, type, content);

  try {
    send("status", "Coach is thinking...");

    try {
      console.log("[Simple Chat API] Creating OpenAI client...");
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
      console.log("[Simple Chat API] ✅ OpenAI client created");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error("[Coach] Error initializing OpenAI client:", message);
      send("error", "I'm having trouble connecting. Please try again.");
      endSSE(res);
      return;
    }

    // Simple classification based on keywords
    const lowerMsg = message.toLowerCase();
    let coachType = "concierge";
    
    if (lowerMsg.includes("stress") || lowerMsg.includes("anxious") || lowerMsg.includes("overwhelm")) {
      coachType = "quickReset";
    } else if (lowerMsg.includes("meditat") || lowerMsg.includes("clarity") || lowerMsg.includes("clear my mind")) {
      coachType = "meditation";
    }

    const systemPrompt = COACH_PROMPTS[coachType as keyof typeof COACH_PROMPTS] || COACH_PROMPTS.concierge;

    // Build message history
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: `${systemPrompt}\n\nUser's name: ${userName}` }
    ];

    // Add recent history
    const recentHistory = Array.isArray(conversationHistory) 
      ? conversationHistory.slice(-MAX_HISTORY) 
      : [];
    
    for (const msg of recentHistory) {
      if (msg?.role && msg?.content && (msg.role === "user" || msg.role === "assistant")) {
        messages.push({
          role: msg.role,
          content: msg.content.substring(0, 2000)
        });
      }
    }

    // Add current message
    messages.push({ role: "user", content: message.trim() });

    console.log("[Coach] Calling OpenAI with", messages.length, "messages");

    // Stream response
    initSSE(res);

    console.log("[Simple Chat API] Starting OpenAI stream...");
    console.log("[Simple Chat API] Message count:", messages.length);
    console.log("[Simple Chat API] User message:", message.substring(0, 50));

    const stream = await openai.chat.completions.create({
      model: MODEL,
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 2000,
    });

    console.log("[Simple Chat API] ✅ Stream started");

    let fullResponse = "";

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || "";
      if (delta) {
        fullResponse += delta;
        send("chunk", delta);
      }
    }

    if (!fullResponse.trim()) {
      send("error", "No response received. Please try again.");
      endSSE(res);
      return;
    }

    send("status", "Response complete");
    
    console.log("[Coach] Success:", {
      responseLength: fullResponse.length,
      coachType,
    });

    endSSE(res);

  } catch (error) {
    const durationMs = Date.now() - startTime;

    console.error("[Simple Chat API] ❌ Error occurred:", error);
    console.error("[Simple Chat API] Error type:", error?.constructor?.name);
    console.error("[Simple Chat API] Error message:", error instanceof Error ? error.message : String(error));
    
    if (error && typeof error === 'object' && 'response' in error) {
      console.error("[Simple Chat API] API Response error:", (error as any).response);
    }

    const errMessage =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred. Please try again.";

    console.error("[Simple Chat API] OpenAI API Error:", {
      error: errMessage,
      duration: durationMs,
      model: MODEL,
      messageLength: message.length,
      timestamp: new Date().toISOString(),
    });
  }
}