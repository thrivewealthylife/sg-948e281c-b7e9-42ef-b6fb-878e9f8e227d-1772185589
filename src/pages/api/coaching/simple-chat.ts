import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { supabase } from "@/integrations/supabase/client";

/**
 * SIMPLE COACHING CHAT API ENDPOINT - GPT-5 CONCIERGE
 * 
 * Reliable, production-grade TWL Concierge chat
 * - Uses GPT-5 for high-quality conversational AI
 * - Server-Sent Events (SSE) streaming
 * - Comprehensive error handling and logging
 * - Content suggestions from Supabase
 */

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

// Cache content suggestions for 5 minutes to improve performance
let contentCache: ContentSuggestion[] = [];
let contentCacheTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Build TWL Concierge system prompt
 */
function buildConciergePrompt(userName: string, availableContent: ContentSuggestion[]): string {
  const contentList = availableContent.length > 0
    ? availableContent.map(c => `- ${c.title} (${c.type}, ${c.duration || 5} min)`).join("\n")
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

Example Flow:
1. Welcome → 2. Listen & Ask → 3. Understand → 4. Suggest (if appropriate)

Remember: You're a supportive guide, not a therapist. Focus on practical support through conversation and gentle suggestions.`;
}

/**
 * Fetch available content with caching
 */
async function fetchAvailableContent(): Promise<ContentSuggestion[]> {
  const now = Date.now();
  
  // Return cached content if still fresh
  if (contentCache.length > 0 && now - contentCacheTime < CACHE_DURATION) {
    return contentCache;
  }

  try {
    const suggestions: ContentSuggestion[] = [];

    // Fetch in parallel for better performance
    const [meditationsResult, affirmationsResult, quickFixesResult] = await Promise.all([
      supabase
        .from("meditation_library")
        .select("id, title, duration, description")
        .eq("is_active", true)
        .limit(3),
      supabase
        .from("affirmation_library")
        .select("id, title, content")
        .eq("is_active", true)
        .limit(3),
      supabase
        .from("quick_fix_library")
        .select("id, title, duration, description")
        .eq("is_active", true)
        .limit(3)
    ]);

    // Process meditations
    meditationsResult.data?.forEach(m => {
      const durationMatch = m.duration?.match(/(\d+)/);
      const durationVal = durationMatch ? parseInt(durationMatch[1]) : 10;
      
      suggestions.push({
        id: m.id,
        title: m.title,
        type: "meditation",
        duration: durationVal,
        description: m.description || undefined
      });
    });

    // Process affirmations
    affirmationsResult.data?.forEach(a => {
      suggestions.push({
        id: a.id,
        title: a.title,
        type: "affirmation",
        duration: 3,
        description: a.content ? a.content.substring(0, 100) + "..." : undefined
      });
    });

    // Process quick fixes
    quickFixesResult.data?.forEach(q => {
      const durationMatch = q.duration?.match(/(\d+)/);
      const durationVal = durationMatch ? parseInt(durationMatch[1]) : 5;

      suggestions.push({
        id: q.id,
        title: q.title,
        type: "quick_reset",
        duration: durationVal,
        description: q.description || undefined
      });
    });

    // Update cache
    contentCache = suggestions;
    contentCacheTime = now;

    return suggestions;
  } catch (error) {
    console.error("[GPT-5 Concierge] Error fetching content:", error);
    return contentCache; // Return stale cache on error
  }
}

/**
 * Log interaction to Supabase
 */
async function logInteraction(
  userId: string,
  userMessage: string,
  aiResponse: string
): Promise<void> {
  try {
    await supabase.from("ai_coaching_sessions").insert({
      user_id: userId,
      user_message: userMessage,
      ai_response: aiResponse,
      session_date: new Date().toISOString(),
      metadata: {
        agent: "twl_concierge_gpt5",
        model: "gpt-5",
        endpoint: "/api/coaching/simple-chat"
      }
    });
  } catch (error) {
    console.error("[GPT-5 Concierge] Error logging interaction:", error);
  }
}

/**
 * Send SSE message helper
 */
function sendSSE(res: NextApiResponse, type: string, content: any) {
  res.write(`data: ${JSON.stringify({ type, content })}\n\n`);
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const requestStartTime = Date.now();

  try {
    const { message, userId, userName, conversationHistory } = req.body;

    // Validation
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "User ID is required" });
    }

    const displayName = userName || "there";
    const history: ChatMessage[] = conversationHistory || [];

    console.log("[GPT-5 Concierge] 💬 Request:", {
      userId: userId.substring(0, 8),
      userName: displayName,
      messageLength: message.length,
      historyLength: history.length,
      timestamp: new Date().toISOString()
    });

    // Validate OpenAI API key
    const apiKey = process.env.OPENAI_API_KEY;
    
    if (!apiKey) {
      console.error("[GPT-5 Concierge] ❌ OPENAI_API_KEY not found");
      
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      
      sendSSE(res, "error", "OpenAI API key not configured. Please check server configuration.");
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    if (!apiKey.startsWith('sk-')) {
      console.error("[GPT-5 Concierge] ❌ Invalid API key format");
      
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      
      sendSSE(res, "error", "Invalid OpenAI API key format.");
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    // Initialize OpenAI client with timeout
    const openai = new OpenAI({ 
      apiKey,
      timeout: 30000, // 30 second timeout
      maxRetries: 2 // Retry failed requests
    });

    console.log("[GPT-5 Concierge] ✅ OpenAI client initialized");

    // Fetch available content (cached)
    const availableContent = await fetchAvailableContent();
    console.log("[GPT-5 Concierge] 📚 Loaded", availableContent.length, "content suggestions");

    // Build system prompt
    const systemPrompt = buildConciergePrompt(displayName, availableContent);

    // Prepare messages for OpenAI
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt }
    ];

    // Add recent conversation history (last 10 messages for context)
    const recentHistory = history.slice(-10);
    messages.push(...recentHistory.map(msg => ({
      role: msg.role as "user" | "assistant",
      content: msg.content
    })));

    // Add current user message
    messages.push({
      role: "user",
      content: message
    });

    console.log("[GPT-5 Concierge] 🤖 Calling GPT-5 with", messages.length, "messages");

    // Set up Server-Sent Events (SSE) for streaming
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    // Send initial status
    sendSSE(res, "status", "🤖 TWL Concierge thinking...");

    let chunkCount = 0;
    let fullResponse = "";
    const streamStartTime = Date.now();

    // Stream response from GPT-5
    const stream = await openai.chat.completions.create({
      model: "gpt-5",
      messages,
      max_completion_tokens: 500, // Limit response length for reliability
      temperature: 0.7, // Balanced creativity and consistency
      top_p: 0.9, // Nucleus sampling for quality
      frequency_penalty: 0.3, // Reduce repetition
      presence_penalty: 0.3, // Encourage topic diversity
      stream: true,
    });

    console.log("[GPT-5 Concierge] 🌊 Streaming started");

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        chunkCount++;
        fullResponse += content;
        
        // Send chunk to client
        sendSSE(res, "chunk", content);

        // Log progress every 10 chunks
        if (chunkCount === 1 || chunkCount % 10 === 0) {
          console.log(`[GPT-5 Concierge] 📦 Chunk ${chunkCount}, length: ${fullResponse.length}`);
        }
      }
    }

    const streamDuration = Date.now() - streamStartTime;
    const totalDuration = Date.now() - requestStartTime;

    console.log("[GPT-5 Concierge] ✅ Response completed:", {
      totalChunks: chunkCount,
      responseLength: fullResponse.length,
      streamDuration: `${streamDuration}ms`,
      totalDuration: `${totalDuration}ms`,
      suggestionsCount: availableContent.length
    });

    // Log to Supabase (non-blocking)
    logInteraction(userId, message, fullResponse).catch(err => 
      console.error("[GPT-5 Concierge] Failed to log interaction:", err)
    );

    // Send content suggestions if available
    if (availableContent.length > 0) {
      sendSSE(res, "suggestions", availableContent);
    }

    // Send completion signal
    sendSSE(res, "done", "Response complete");
    res.write("data: [DONE]\n\n");
    res.end();

  } catch (error) {
    const errorDuration = Date.now() - requestStartTime;
    
    console.error("[GPT-5 Concierge] ❌ Error after", errorDuration, "ms:", error);
    console.error("[GPT-5 Concierge] ❌ Error details:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack"
    });
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : "An unexpected error occurred";

    // Handle specific error types
    let userMessage = "I'm experiencing technical difficulties. Please try again.";
    
    if (errorMessage.includes("timeout") || errorMessage.includes("ETIMEDOUT")) {
      userMessage = "The request timed out. Please try again with a shorter message.";
    } else if (errorMessage.includes("429") || errorMessage.includes("rate limit")) {
      userMessage = "I'm receiving too many requests right now. Please wait a moment and try again.";
    } else if (errorMessage.includes("401") || errorMessage.includes("authentication")) {
      userMessage = "Authentication failed. Please contact support.";
    } else if (errorMessage.includes("403") || errorMessage.includes("forbidden")) {
      userMessage = "Access denied. Please check your subscription status.";
    }

    // Send error in SSE format
    try {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      
      sendSSE(res, "error", userMessage);
      res.write("data: [DONE]\n\n");
      res.end();
    } catch (resError) {
      console.error("[GPT-5 Concierge] Failed to send error response:", resError);
    }
  }
}