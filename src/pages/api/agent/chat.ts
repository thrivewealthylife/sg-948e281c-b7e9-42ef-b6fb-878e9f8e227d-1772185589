import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

/**
 * OPENAI AGENT CHAT ENDPOINT
 * 
 * Calls OpenAI Agent using standard API (more reliable than Agent SDK)
 */

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const AGENT_WORKFLOW_ID = process.env.OPENAI_AGENT_ID_TWL_COACH;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Validate configuration
  if (!OPENAI_API_KEY) {
    console.error("[agent/chat] ❌ OPENAI_API_KEY not configured");
    return res.status(500).json({
      error: "Configuration error",
      message: "OPENAI_API_KEY is not configured"
    });
  }

  try {
    const {
      messages,
      userId,
      temperature = 0.7,
      stream = true,
    } = req.body as {
      messages: Array<{ role: string; content: string }>;
      userId?: string;
      temperature?: number;
      stream?: boolean;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    console.log("[agent/chat] 🤖 Request:", {
      messageCount: messages.length,
      userId: userId ? userId.substring(0, 8) : "anonymous",
      stream,
      hasWorkflowId: !!AGENT_WORKFLOW_ID
    });

    // Initialize OpenAI client
    const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

    // System prompt with TWL Coach instructions
    const systemPrompt = `You are the Thrive Wealthy Life AI Coach. Warmly welcome new users and introduce yourself in a natural, conversational style using just 2–3 sentences. Focus on greeting and connection first, then briefly mention your support and willingness to help, but do not provide advice yet. After your introduction, wait for the user's reply or approval before proceeding further.

Key guidelines:
- Write a friendly, welcoming response in 2–3 sentences
- The tone must be conversational, warm, and authentic
- Greet the user and introduce yourself first; only then briefly mention support
- Do not provide advice, answers, or detailed next steps—await user response before proceeding
- Always wait for user input or approval after your introduction before offering further guidance`;

    // Build messages with system prompt
    const fullMessages = [
      { role: "system" as const, content: systemPrompt },
      ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content }))
    ];

    if (stream) {
      // SSE headers
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Content-Type-Options", "nosniff");

      try {
        console.log("[agent/chat] 🌊 Starting stream...");

        const streamResponse = await openai.chat.completions.create({
          model: "gpt-4o", // Fallback to GPT-4o until GPT-5 access confirmed
          messages: fullMessages,
          temperature,
          stream: true,
          user: userId || undefined,
        });

        let chunkCount = 0;
        let accumulatedText = "";

        for await (const chunk of streamResponse) {
          const content = chunk.choices[0]?.delta?.content;
          
          if (content) {
            chunkCount++;
            accumulatedText += content;
            
            // Send chunk as SSE
            res.write(`data: ${JSON.stringify({ content })}\n\n`);
          }

          // Handle finish
          if (chunk.choices[0]?.finish_reason) {
            console.log(`[agent/chat] ✅ Stream complete. Chunks: ${chunkCount}, Length: ${accumulatedText.length}`);
            res.write("data: [DONE]\n\n");
            res.end();
            return;
          }
        }
        
        // Fallback close
        res.write("data: [DONE]\n\n");
        res.end();
        
      } catch (streamError) {
        console.error("[agent/chat] ❌ Stream error:", streamError);
        
        const errorMessage = streamError instanceof Error ? streamError.message : "Unknown error";
        
        if (!res.headersSent) {
          return res.status(500).json({
            error: "Agent streaming failed",
            message: errorMessage,
          });
        }

        res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      }

      return;
    }

    // Non-streaming response
    try {
      console.log("[agent/chat] 📤 Sending request (non-streaming)...");

      const completion = await openai.chat.completions.create({
        model: "gpt-4o", // Fallback to GPT-4o until GPT-5 access confirmed
        messages: fullMessages,
        temperature,
        user: userId || undefined,
      });

      const finalOutput = completion.choices[0]?.message?.content || "I'm here to support you.";

      console.log("[agent/chat] ✅ Response received:", {
        length: finalOutput.length,
      });

      return res.status(200).json({ message: finalOutput });
    } catch (nonStreamError) {
      console.error("[agent/chat] ❌ Error:", nonStreamError);
      
      return res.status(500).json({
        error: "Agent request failed",
        message: nonStreamError instanceof Error ? nonStreamError.message : "Unknown error",
      });
    }
  } catch (error) {
    console.error("[agent/chat] ❌ Unexpected error:", error);
    
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: process.env.NODE_ENV === "development" && error instanceof Error ? error.stack : undefined
    });
  }
}