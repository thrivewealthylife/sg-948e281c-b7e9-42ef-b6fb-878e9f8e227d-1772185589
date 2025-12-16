import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import type { NextApiRequest, NextApiResponse } from "next";

/**
 * VERCEL AI SDK CHAT ENDPOINT
 * 
 * Uses Vercel AI SDK with AI Gateway for reliable streaming.
 * Battle-tested infrastructure that handles all edge cases.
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
    const { messages, userId, temperature = 0.7, stream = true } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array required" });
    }

    console.log("[ai/chat] 🚀 Starting AI SDK request:", {
      messageCount: messages.length,
      userId: userId?.substring(0, 8),
      stream
    });

    // Configure OpenAI model
    const model = openai("gpt-4o-mini");

    if (stream) {
      // Set SSE headers for streaming
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");

      let accumulatedText = "";
      let blocked = false;

      try {
        const result = await streamText({
          model,
          messages,
          temperature,
        });

        // Stream chunks as they arrive
        for await (const chunk of result.textStream) {
          if (blocked) break;
          
          accumulatedText += chunk;
          
          // Check for unwanted content periodically
          if (accumulatedText.length > 100 && accumulatedText.length % 50 === 0) {
            if (shouldBlockResponse(accumulatedText)) {
              console.log("[ai/chat] 🚫 BLOCKED unwanted content");
              blocked = true;
              
              const replacement = "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you.";
              res.write(`data: ${JSON.stringify({ content: replacement })}\n\n`);
              res.write("data: [DONE]\n\n");
              res.end();
              return;
            }
          }

          // Send chunk in SSE format
          res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
        }

        // Send completion
        if (!blocked) {
          res.write("data: [DONE]\n\n");
        }
        res.end();

        console.log("[ai/chat] ✅ Stream complete:", {
          length: accumulatedText.length,
          blocked
        });

      } catch (streamError) {
        console.error("[ai/chat] ❌ Stream error:", streamError);
        res.write(`data: ${JSON.stringify({ 
          error: streamError instanceof Error ? streamError.message : "Stream error"
        })}\n\n`);
        res.end();
      }
      
    } else {
      // Non-streaming response
      const result = await streamText({
        model,
        messages,
        temperature,
      });

      const fullText = await result.text;
      
      // Check for unwanted content
      const finalText = shouldBlockResponse(fullText)
        ? "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you."
        : fullText;

      console.log("[ai/chat] ✅ Response complete:", {
        length: finalText.length,
        filtered: shouldBlockResponse(fullText)
      });

      return res.status(200).json({ message: finalText });
    }

  } catch (error) {
    console.error("[ai/chat] ❌ Error:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    return res.status(500).json({ 
      error: "Failed to process chat request",
      message: errorMessage 
    });
  }
}