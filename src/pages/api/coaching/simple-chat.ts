import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { supabase } from "@/integrations/supabase/client";

/**
 * SIMPLE COACHING CHAT API ENDPOINT
 * 
 * Handles streaming chat with TWL Concierge
 * Uses direct OpenAI API (no complex agent SDK)
 * 
 * This runs SERVER-SIDE, so it has access to environment variables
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

/**
 * Build TWL Concierge system prompt with available content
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
 * Fetch available content from Supabase
 */
async function fetchAvailableContent(): Promise<ContentSuggestion[]> {
  try {
    const suggestions: ContentSuggestion[] = [];

    // 1. Fetch from meditation_library
    const { data: meditations } = await supabase
      .from("meditation_library")
      .select("id, title, duration, description")
      .eq("is_active", true)
      .limit(3);

    meditations?.forEach(m => {
      // Parse duration text "10 min" -> 10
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

    // 2. Fetch from affirmation_library
    const { data: affirmations } = await supabase
      .from("affirmation_library")
      .select("id, title, content")
      .eq("is_active", true)
      .limit(3);

    affirmations?.forEach(a => {
      suggestions.push({
        id: a.id,
        title: a.title,
        type: "affirmation",
        duration: 3, // Default for affirmations
        description: a.content ? a.content.substring(0, 100) + "..." : undefined
      });
    });

    // 3. Fetch from quick_fix_library
    const { data: quickFixes } = await supabase
      .from("quick_fix_library")
      .select("id, title, duration, description")
      .eq("is_active", true)
      .limit(3);

    quickFixes?.forEach(q => {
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

    return suggestions;
  } catch (error) {
    console.error("[simple-chat] Error fetching content:", error);
    return [];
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
        agent: "twl_concierge",
        model: "gpt-4o-mini"
      }
    });
  } catch (error) {
    console.error("[simple-chat] Error logging interaction:", error);
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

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

    console.log("[simple-chat] 💬 Request:", {
      userId: userId.substring(0, 8),
      userName: displayName,
      messageLength: message.length,
      historyLength: history.length
    });

    // Initialize OpenAI client (SERVER-SIDE - has access to env vars)
    const apiKey = process.env.OPENAI_API_KEY;
    
    // Debug logging
    console.log("[simple-chat] 🔑 OpenAI Key Check:", {
      exists: !!apiKey,
      length: apiKey?.length || 0,
      prefix: apiKey?.substring(0, 7) || "none",
      allEnvKeys: Object.keys(process.env).filter(k => k.includes('OPENAI')),
      nodeEnv: process.env.NODE_ENV
    });
    
    if (!apiKey) {
      console.error("[simple-chat] ❌ OPENAI_API_KEY not found in environment");
      console.error("[simple-chat] Available env vars:", Object.keys(process.env).sort());
      
      // Send detailed error in SSE format
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      
      res.write(`data: ${JSON.stringify({
        type: "error",
        content: "OpenAI API key not configured on server. Please check your .env.local file and restart the server."
      })}\n\n`);
      
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    if (!apiKey.startsWith('sk-')) {
      console.error("[simple-chat] ❌ Invalid OpenAI API key format");
      
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      
      res.write(`data: ${JSON.stringify({
        type: "error",
        content: "Invalid OpenAI API key format. Key should start with 'sk-'"
      })}\n\n`);
      
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    const openai = new OpenAI({ apiKey });

    console.log("[simple-chat] ✅ OpenAI client initialized successfully");

    // Fetch available content for suggestions
    const availableContent = await fetchAvailableContent();
    
    // Build system prompt with content context
    const systemPrompt = buildConciergePrompt(displayName, availableContent);

    // Prepare messages for OpenAI
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt }
    ];

    // Add recent conversation history (last 10 messages)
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

    console.log("[simple-chat] 🤖 Calling OpenAI with", messages.length, "messages");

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
    let fullResponse = "";

    // Stream response from OpenAI
    const stream = await openai.chat.completions.create({
      model: "gpt-5",
      messages,
      temperature: 0.7,
      max_completion_tokens: 500,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        chunkCount++;
        fullResponse += content;
        
        // Send chunk to client
        res.write(`data: ${JSON.stringify({
          type: "chunk",
          content: content
        })}\n\n`);

        // Log progress
        if (chunkCount === 1 || chunkCount % 10 === 0) {
          console.log(`[simple-chat] 📦 Chunk ${chunkCount}`);
        }
      }
    }

    console.log("[simple-chat] ✅ Response completed:", {
      totalChunks: chunkCount,
      responseLength: fullResponse.length,
      suggestionsCount: availableContent.length
    });

    // Log to Supabase
    await logInteraction(userId, message, fullResponse);

    // Send content suggestions if available
    if (availableContent.length > 0) {
      res.write(`data: ${JSON.stringify({
        type: "suggestions",
        content: availableContent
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
    console.error("[simple-chat] ❌ Error stack:", error instanceof Error ? error.stack : "No stack");
    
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