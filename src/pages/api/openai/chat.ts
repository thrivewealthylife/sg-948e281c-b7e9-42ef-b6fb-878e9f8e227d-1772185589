import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { getCourseContextForPillar, buildGroundingSystemPrompt } from "@/services/aiGroundingService";
import { pillarAgentService } from "@/services/pillarAgentService";
import { supabase } from "@/integrations/supabase/client";
import { tokenLimitService, calculateMessageTokens } from "@/services/tokenLimitService";
import { createChatCompletionWithRetry } from "@/lib/openai-retry";
import { openaiCircuitBreaker } from "@/lib/circuit-breaker";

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
  response?: string; // Backwards compatibility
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

    // Validate user_id is provided
    if (!user_id) {
      console.error("[OpenAI Chat] Missing user_id in request");
      return res.status(400).json({ error: "User ID is required" });
    }

    // Calculate estimated tokens for this request
    const estimatedTokens = calculateMessageTokens(messages);
    console.log("[OpenAI Chat] Estimated tokens:", estimatedTokens, "for user:", user_id);

    // Get user role for admin bypass
    let userRole: string | undefined = undefined;
    try {
      const { data: userData } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user_id)
        .single();
      
      if (userData?.role) {
        userRole = userData.role as string;
      }
    } catch (roleError) {
      console.error("[OpenAI Chat] Failed to fetch user role:", roleError);
      // Continue without role - will use plan-based limits
    }

    // Check token limits BEFORE making the request (with admin bypass)
    let tokenCheckResult: { allowed: boolean; reason?: string; usage?: any };
    try {
      console.log("[OpenAI Chat] Checking token limits for user:", user_id, "plan:", user_plan, "role:", userRole);
      tokenCheckResult = await tokenLimitService.canUseTokens(
        user_id,
        estimatedTokens,
        user_plan || "free",
        userRole
      );
      console.log("[OpenAI Chat] Token check result:", tokenCheckResult);
    } catch (tokenError) {
      console.error("[OpenAI Chat] Token usage check failed:", tokenError);
      // Gracefully allow the request to proceed if token check fails
      tokenCheckResult = { 
        allowed: true, 
        reason: "Token tracking temporarily unavailable - proceeding with request"
      };
    }

    if (!tokenCheckResult.allowed) {
      console.warn("[OpenAI Chat] Token limit reached for user:", user_id);
      return res.status(429).json({ 
        error: tokenCheckResult.reason || "Token limit exceeded. Please upgrade your plan or wait for your limit to reset." 
      });
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey || openaiApiKey.includes("your-actual")) {
      console.error("[OpenAI Chat] OPENAI_API_KEY not configured");
      return res.status(500).json({ 
        error: "AI service is not configured. Please contact support or check your API key settings." 
      });
    }

    const openai = new OpenAI({ apiKey: openaiApiKey });

    // CRITICAL: Add voice-over optimization system message
    const voiceOptimizationMessage: { role: "system"; content: string } = {
      role: "system",
      content: `You are a warm, empathetic AI life coach. Respond in a natural, conversational style that sounds great when read aloud.

CRITICAL FORMATTING RULES FOR VOICE OUTPUT:
- Write in plain text without ANY markdown formatting
- NO asterisks, underscores, brackets, or special symbols
- NO bold (**text**), italics (*text*), or headers (# ## ###)
- NO bullet points or numbered lists with symbols (-, *, 1., 2.)
- Write naturally flowing paragraphs instead of lists
- Use commas and periods for natural pauses
- Avoid ellipsis (...) - use commas instead
- NO stage directions like [pause], (breathe), [00:30]
- NO URLs or links

CONVERSATIONAL STYLE:
- Speak directly to the user in a warm, supportive tone
- Use simple, clear language
- Keep sentences moderate length for easy listening
- Use natural transitions between ideas
- Sound like a caring friend, not a textbook
- Be encouraging and actionable

Your responses should be ready to copy-paste into any text field and sound perfect when spoken by text-to-speech or read aloud by a human.`
    };

    let grounderMessage: { role: "system"; content: string } | null = null;

    if (pillarName || enforceGrounding) {
      try {
        const lastUserMsg = [...messages].reverse().find((m) => m.role === "user")?.content || "";
        const { contextText, sources } = await getCourseContextForPillar(pillarName || "unknown", lastUserMsg);
        const prompt = buildGroundingSystemPrompt(pillarName || "unknown", contextText, sources);
        grounderMessage = { role: "system", content: prompt };
      } catch (groundingError) {
        console.error("[OpenAI Chat] Error building grounding context:", groundingError);
        // Continue without grounding if it fails
      }
    }

    // Build final messages array with voice optimization FIRST, then grounding (if any), then conversation
    const finalMessages = [
      voiceOptimizationMessage,
      ...(grounderMessage ? [grounderMessage] : []),
      ...messages
    ];

    console.log("[OpenAI Chat] Sending request to OpenAI with", finalMessages.length, "messages (including voice optimization)");

    let completion;
    try {
      // Use retry logic with circuit breaker for improved reliability
      completion = await createChatCompletionWithRetry(openai, {
        model,
        messages: finalMessages as Array<{ role: "system" | "user" | "assistant"; content: string }>,
        temperature,
        max_tokens,
        user: user || user_id,
      });
      
      // Log circuit breaker state for monitoring
      const cbState = openaiCircuitBreaker.getState();
      if (cbState.state !== 'closed') {
        console.warn("[OpenAI Chat] Circuit breaker state:", cbState);
      }
    } catch (openaiError: any) {
      console.error("[OpenAI Chat] OpenAI API error:", openaiError);
      
      // Check if circuit breaker is open
      if (openaiError.circuitBreakerOpen) {
        return res.status(503).json({ 
          error: "AI service is temporarily unavailable due to high error rates. Please try again in a moment." 
        });
      }
      
      // Handle specific OpenAI errors
      if (openaiError?.status === 401) {
        return res.status(500).json({ error: "AI service authentication failed. Please contact support." });
      }
      if (openaiError?.status === 429) {
        return res.status(429).json({ error: "AI service is currently busy. Please try again in a moment." });
      }
      if (openaiError?.status === 500 || openaiError?.status === 502 || openaiError?.status === 503) {
        return res.status(503).json({ error: "AI service is temporarily unavailable. Please try again." });
      }
      
      // Generic error
      const errorMessage = openaiError?.message || "Failed to generate response from AI service";
      return res.status(500).json({ error: errorMessage });
    }

    const responseMessage = completion.choices[0]?.message?.content || "I apologize, but I couldn't generate a response. Please try again.";

    // Track actual token usage after successful completion
    if (user_id && completion.usage) {
      try {
        await tokenLimitService.incrementUsage(user_id, completion.usage.total_tokens);
        console.log("[OpenAI Chat] Updated token usage for user:", user_id, "tokens:", completion.usage.total_tokens);
      } catch (usageError) {
        console.error("[OpenAI Chat] Failed to update token usage:", usageError);
        // Don't fail the request if token tracking fails
      }
    }

    return res.status(200).json({
      message: responseMessage,
      response: responseMessage, // Include both for backwards compatibility
      id: completion.id,
      model: completion.model,
      usage: completion.usage ? {
        promptTokens: completion.usage.prompt_tokens,
        completionTokens: completion.usage.completion_tokens,
        totalTokens: completion.usage.total_tokens
      } : undefined
    });

  } catch (error: unknown) {
    console.error("[OpenAI Chat] Unexpected error:", error);
    
    // Extract error message
    let errorMessage = "An unexpected error occurred. Please try again.";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    return res.status(500).json({ error: errorMessage });
  }
}
