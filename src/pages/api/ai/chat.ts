import OpenAI from "openai";
import type { NextApiRequest, NextApiResponse } from "next";

/**
 * DIRECT OPENAI CHAT ENDPOINT
 * 
 * Simple, proven OpenAI SDK streaming without Vercel AI SDK complexity.
 * Uses the same pattern as /api/openai/chat-stream.ts that works.
 */

// 🚫 RESPONSE FILTER: Block unwanted content suggestions
function shouldBlockResponse(text: string): boolean {
  const lowerText = text.toLowerCase();
  
  const actionPhrases = [
    "i've selected",
    "i've chosen",
    "i have selected", 
    "i have chosen",
    "selected for you",
    "chosen for you",
    "here are some practices",
    "here are some meditations",
    "these meditations",
    "these practices"
  ];
  
  const hasAction = actionPhrases.some(phrase => lowerText.includes(phrase));
  const hasContentKeyword = ["meditation", "practice", "exercise"].some(kw => lowerText.includes(kw));
  
  return hasAction && hasContentKeyword;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages, userId, temperature, stream = true } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array required" });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error("[ai/chat] ❌ OpenAI API key not configured");
      return res.status(500).json({ error: "OpenAI API key not configured" });
    }

    const openai = new OpenAI({ 
      apiKey,
      baseURL: process.env.OPENAI_API_BASE || "https://api.openai.com/v1",
    });

    const modelEnv = process.env.NEXT_PUBLIC_OPENAI_MODEL;
    const model = modelEnv && typeof modelEnv === "string" && modelEnv.trim().length > 0 
      ? modelEnv.trim()
      : "gpt-5.2-chat-latest";

    console.log("[ai/chat] 🚀 Request:", {
      model,
      messageCount: messages.length,
      userId: userId?.substring(0, 8),
      stream,
      temperature: temperature ?? 0.7,
    });

    if (stream) {
      // ✅ STREAMING RESPONSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Content-Type-Options", "nosniff");

      const streamResponse = await openai.chat.completions.create({
        model,
        messages,
        temperature: temperature ?? 0.7,
        stream: true,
        user: userId || undefined,
      });

      let chunkCount = 0;
      let accumulatedText = "";

      console.log("[ai/chat] 📡 Starting stream...");

      try {
        for await (const chunk of streamResponse) {
          const content = chunk.choices[0]?.delta?.content;
          
          if (content) {
            chunkCount++;
            accumulatedText += content;
            
            console.log(`[ai/chat] 📦 Chunk ${chunkCount}:`, content.substring(0, 50));
            
            // Check for unwanted content periodically
            if (accumulatedText.length > 100 && accumulatedText.length % 50 === 0) {
              if (shouldBlockResponse(accumulatedText)) {
                console.log("[ai/chat] 🚫 BLOCKED unwanted content");
                
                const replacement = "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you.";
                res.write(`data: ${JSON.stringify({ content: replacement })}\n\n`);
                res.write("data: [DONE]\n\n");
                res.end();
                return;
              }
            }

            // Send chunk as SSE
            res.write(`data: ${JSON.stringify({ content })}\n\n`);
          }

          // Handle finish
          if (chunk.choices[0]?.finish_reason) {
            console.log(`[ai/chat] ✅ Stream complete. Chunks: ${chunkCount}, Length: ${accumulatedText.length}`);
            res.write("data: [DONE]\n\n");
            res.end();
            return;
          }
        }
        
        // Fallback close
        res.write("data: [DONE]\n\n");
        res.end();
        
      } catch (streamError) {
        console.error("[ai/chat] ❌ Stream error:", streamError);
        res.write(`data: ${JSON.stringify({ 
          error: streamError instanceof Error ? streamError.message : "Stream error"
        })}\n\n`);
        res.end();
      }

    } else {
      // ✅ NON-STREAMING RESPONSE
      const completion = await openai.chat.completions.create({
        model,
        messages,
        temperature: temperature ?? 0.7,
        user: userId || undefined,
      });

      const responseMessage = completion.choices[0]?.message?.content || "";
      
      // Check for unwanted content
      const finalMessage = shouldBlockResponse(responseMessage)
        ? "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you."
        : responseMessage;

      console.log("[ai/chat] ✅ Response:", {
        length: finalMessage.length,
        usage: completion.usage,
        filtered: shouldBlockResponse(responseMessage)
      });

      return res.status(200).json({ message: finalMessage });
    }

  } catch (error) {
    console.error("[ai/chat] ❌ Error:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    const statusCode = error && typeof error === 'object' && 'status' in error 
      ? (error as any).status 
      : 500;
    
    if (statusCode === 429) {
      return res.status(429).json({ 
        error: "Rate limit exceeded. Please try again shortly." 
      });
    }

    if (statusCode === 401) {
      return res.status(401).json({ 
        error: "Authentication failed. Please check API configuration." 
      });
    }

    return res.status(statusCode).json({ 
      error: "Failed to process chat request",
      message: errorMessage 
    });
  }
}