import { streamText } from "ai";
import type { NextApiRequest, NextApiResponse } from "next";
import { gatewayConfig } from "../../../../gateway";

/**
 * VERCEL AI SDK CHAT ENDPOINT
 * 
 * Uses Vercel AI SDK with AI Gateway for reliable streaming.
 * Model configuration is centralized in gateway.ts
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

    // Get model from gateway config
    const model = gatewayConfig.getModel();
    const defaults = gatewayConfig.getChatDefaults();
    
    // Sanitize messages to ensure valid CoreMessage format
    const coreMessages = messages.map((m: any) => ({
      role: m.role,
      content: m.content
    }));

    console.log("[ai/chat] 🚀 Starting AI SDK request:", {
      messageCount: messages.length,
      userId: userId?.substring(0, 8),
      stream,
      model: gatewayConfig.getCurrentModel(),
      gatewayStatus: gatewayConfig.getStatus(),
      lastMessage: messages[messages.length - 1]?.content?.substring(0, 50)
    });

    // 🔍 DEBUG: Log OpenAI API key status
    const hasApiKey = !!process.env.OPENAI_API_KEY;
    const apiKeyPreview = process.env.OPENAI_API_KEY?.substring(0, 10);
    console.log("[ai/chat] 🔑 API Key status:", {
      hasKey: hasApiKey,
      preview: apiKeyPreview,
      gatewayEnabled: gatewayConfig.isGatewayEnabled()
    });

    if (stream) {
      // Set SSE headers for streaming
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");

      let accumulatedText = "";
      let blocked = false;
      let chunkCount = 0;

      try {
        console.log("[ai/chat] 📡 Calling streamText with model:", gatewayConfig.getCurrentModel());
        
        // @ts-ignore - maxTokens type definition mismatch in SDK
        const result = streamText({
          model,
          messages: coreMessages,
          temperature: temperature ?? defaults.temperature,
          maxTokens: defaults.maxTokens,
        });

        console.log("[ai/chat] 📡 Stream initialized, waiting for chunks...");

        // Stream chunks as they arrive
        for await (const textPart of result.textStream) {
          if (blocked) break;
          
          chunkCount++;
          accumulatedText += textPart;
          
          console.log(`[ai/chat] 📦 Chunk ${chunkCount}:`, textPart.substring(0, 50));
          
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
          res.write(`data: ${JSON.stringify({ content: textPart })}\n\n`);
        }

        // Send completion
        if (!blocked) {
          res.write("data: [DONE]\n\n");
        }
        res.end();

        const usage = await result.usage;
        const finishReason = await result.finishReason;
        
        console.log("[ai/chat] ✅ Stream complete:", {
          chunks: chunkCount,
          length: accumulatedText.length,
          blocked,
          usage,
          finishReason
        });

      } catch (streamError: any) {
        console.error("[ai/chat] ❌ Stream error:", streamError);
        console.error("[ai/chat] ❌ Error details:", {
          message: streamError?.message,
          name: streamError?.name,
          stack: streamError?.stack,
          cause: streamError?.cause
        });
        
        if (!res.headersSent) {
          res.setHeader("Content-Type", "text/event-stream");
        }
        
        res.write(`data: ${JSON.stringify({ 
          error: streamError instanceof Error ? streamError.message : "Stream error",
          details: streamError?.cause || "Unknown cause"
        })}\n\n`);
        res.end();
      }
      
    } else {
      // Non-streaming response
      const result = streamText({
        model,
        messages: coreMessages,
        temperature: temperature ?? defaults.temperature,
        // @ts-ignore - maxTokens is valid at runtime but types may lag
        maxTokens: defaults.maxTokens,
      });

      const fullText = await result.text;
      
      // Check for unwanted content
      const finalText = shouldBlockResponse(fullText)
        ? "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you."
        : fullText;

      console.log("[ai/chat] ✅ Response complete:", {
        length: finalText.length,
        filtered: shouldBlockResponse(fullText),
        usage: await result.usage
      });

      return res.status(200).json({ message: finalText });
    }

  } catch (error) {
    console.error("[ai/chat] ❌ Error:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    const errorStack = error instanceof Error ? error.stack : "";
    
    console.error("[ai/chat] Error details:", {
      message: errorMessage,
      stack: errorStack,
      name: error instanceof Error ? error.name : "Unknown"
    });
    
    return res.status(500).json({ 
      error: "Failed to process chat request",
      message: errorMessage 
    });
  }
}