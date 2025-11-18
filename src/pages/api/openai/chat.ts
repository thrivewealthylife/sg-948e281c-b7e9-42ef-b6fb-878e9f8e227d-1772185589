import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { getCourseContextForPillar, buildGroundingSystemPrompt } from "@/services/aiGroundingService";
import { pillarAgentService } from "@/services/pillarAgentService";
import { supabase } from "@/integrations/supabase/client";
import { tokenLimitService, calculateMessageTokens } from "@/services/tokenLimitService";

interface OpenAIChatRequest {
  messages: Array<{ role: string; content: string }>;
  model?: string;
  temperature?: number;
  max_tokens?: number;
  user?: string;
  user_id?: string;
  user_plan?: string;
  pillarName?: string;
  enforceGrounding?: boolean;
}

interface OpenAIChatResponse {
  message: string;
  id?: string;
  model?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * API endpoint for non-streaming OpenAI chat responses
 * - Simple request/response pattern
 * - Returns complete message at once
 * - Better for short responses
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<OpenAIChatResponse | { error: string }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { 
      messages, 
      model = "gpt-4-turbo-preview", 
      temperature = 0.7,
      max_tokens = 1000,
      user,
      user_id,
      user_plan = "free",
      pillarName,
      enforceGrounding
    }: OpenAIChatRequest = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Missing or invalid messages array" });
    }

    // Calculate estimated tokens for this request
    const estimatedTokens = calculateMessageTokens(messages);

    // Check token limits BEFORE making the request (with graceful fallback)
    let tokenCheckResult: { allowed: boolean; reason?: string; usage?: any };
    try {
      tokenCheckResult = await tokenLimitService.canUseTokens(
        user.id,
        estimatedTokens,
        profile?.plan || "free"
      );
    } catch (tokenError) {
      console.error("[OpenAI Chat] Token usage check failed:", tokenError);
      // Gracefully allow the request to proceed if token tracking fails
      // Log the error but don't block the user
      tokenCheckResult = { 
        allowed: true, 
        reason: "Token tracking temporarily unavailable - proceeding with request"
      };
    }

    if (!tokenCheckResult.allowed) {
      console.warn("[OpenAI Chat] Token limit reached:", tokenCheckResult.reason);
      return res.status(429).json({ error: tokenCheckResult.reason || "Token limit exceeded" });
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey || openaiApiKey.includes("your-actual")) {
      console.error("[OpenAI Chat] OPENAI_API_KEY not configured");
      return res.status(500).json({ error: "OpenAI API not configured. Please add your API key in settings." });
    }

    const openai = new OpenAI({ apiKey: openaiApiKey });

    let grounderMessage: { role: "system"; content: string } | null = null;

    if (pillarName || enforceGrounding) {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === "user")?.content || "";
      const { contextText, sources } = await getCourseContextForPillar(pillarName || "unknown", lastUserMsg);
      const prompt = buildGroundingSystemPrompt(pillarName || "unknown", contextText, sources);
      grounderMessage = { role: "system", content: prompt };
    }

    const finalMessages = grounderMessage
      ? [grounderMessage, ...messages]
      : messages;

    const completion = await openai.chat.completions.create({
      model,
      messages: finalMessages as Array<{ role: "system" | "user" | "assistant"; content: string }>,
      temperature,
      max_tokens,
      user,
    });

    const responseMessage = completion.choices[0]?.message?.content || "I apologize, but I couldn't generate a response. Please try again.";

    // Track actual token usage after successful completion
    if (user_id && completion.usage) {
      await tokenLimitService.incrementUsage(user_id, completion.usage.total_tokens);
    }

    return res.status(200).json({
      message: responseMessage,
      id: completion.id,
      model: completion.model,
      usage: completion.usage ? {
        promptTokens: completion.usage.prompt_tokens,
        completionTokens: completion.usage.completion_tokens,
        totalTokens: completion.usage.total_tokens
      } : undefined
    });

  } catch (error: unknown) {
    console.error("[OpenAI Chat] Error:", error);
    if (error && typeof error === "object" && "status" in error) {
      const status = (error as { status: number }).status;
      if (status === 401) return res.status(401).json({ error: "Invalid OpenAI API key. Please check your configuration." });
      if (status === 429) return res.status(429).json({ error: "Rate limit exceeded. Please try again in a moment." });
      if (status === 500 || status === 502 || status === 503) return res.status(503).json({ error: "OpenAI service is temporarily unavailable. Please try again." });
    }
    return res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
}
