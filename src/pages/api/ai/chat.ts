import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import type { NextApiRequest, NextApiResponse } from "next";

/**
 * VERCEL AI SDK CHAT ENDPOINT
 * 
 * Uses Vercel AI SDK with AI Gateway for reliable streaming.
 * Battle-tested infrastructure that handles all edge cases.
 */

export const config = {
  runtime: "edge",
};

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

export default async function handler(req: Request) {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const body = await req.json();
    const { messages, userId, temperature = 0.7, stream = true } = body;

    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "Messages array required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    console.log("[ai/chat] 🚀 Starting AI SDK stream:", {
      messageCount: messages.length,
      userId: userId?.substring(0, 8),
      stream
    });

    // Configure OpenAI with AI Gateway
    const model = openai("gpt-4o-mini");

    if (stream) {
      // Streaming response using Vercel AI SDK
      let accumulatedText = "";
      
      const result = await streamText({
        model,
        messages,
        temperature,
        onChunk: ({ chunk }) => {
          if (chunk.type === "text-delta") {
            // @ts-ignore - The type definition might be mismatching but we need the text
            const text = chunk.text || chunk.textDelta || "";
            accumulatedText += text;
            
            // Check for unwanted content periodically
            if (accumulatedText.length > 100 && accumulatedText.length % 50 === 0) {
              if (shouldBlockResponse(accumulatedText)) {
                console.log("[ai/chat] 🚫 BLOCKED unwanted content suggestion");
                // Note: We'll handle this in the stream below
              }
            }
          }
        },
      });

      // Check if we should block the response
      const fullText = await result.text;
      
      if (shouldBlockResponse(fullText)) {
        const replacement = "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you.";
        
        return new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(
                new TextEncoder().encode(`data: ${JSON.stringify({ content: replacement })}\n\n`)
              );
              controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
              controller.close();
            },
          }),
          {
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
              "Connection": "keep-alive",
            },
          }
        );
      }

      // Return the AI SDK stream response
      // @ts-ignore - toDataStreamResponse exists in runtime for ai SDK v5+
      return result.toDataStreamResponse();
      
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

      return new Response(
        JSON.stringify({ message: finalText }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

  } catch (error) {
    console.error("[ai/chat] ❌ Error:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    return new Response(
      JSON.stringify({ 
        error: "Failed to process chat request",
        message: errorMessage 
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}