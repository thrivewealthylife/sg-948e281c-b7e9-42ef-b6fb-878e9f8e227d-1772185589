import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

/**
 * TEST CONNECTION ENDPOINT
 * 
 * Quick test to verify:
 * - OpenAI API key is valid
 * - GPT-5 model access works
 * - Streaming is functional
 */

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    console.log("[Test Connection] Starting OpenAI connection test...");

    // 1. Check API key exists
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "OPENAI_API_KEY not found in environment variables"
      });
    }

    console.log("[Test Connection] ✅ API key found");

    // 2. Initialize OpenAI client
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    console.log("[Test Connection] ✅ OpenAI client initialized");

    // 3. Test GPT-5 with a simple request
    console.log("[Test Connection] Testing GPT-5 model...");
    
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a helpful AI assistant. Respond in one sentence."
        },
        {
          role: "user",
          content: "Say 'Connection test successful!' if you can read this."
        }
      ],
      max_completion_tokens: 50,
      // Note: GPT-5 only supports temperature: 1 (default), so we omit it
    });

    console.log("[Test Connection] ✅ GPT-5 response received");

    const messageContent = response.choices[0]?.message?.content;

    if (!messageContent) {
      return res.status(500).json({
        success: false,
        error: "No response content from GPT-5"
      });
    }

    console.log("[Test Connection] ✅ Response content:", messageContent);

    // 4. Test streaming
    console.log("[Test Connection] Testing streaming...");
    
    const streamResponse = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "user",
          content: "Count to 3 slowly."
        }
      ],
      max_completion_tokens: 50,
      // Note: GPT-5 only supports temperature: 1 (default), so we omit it
      stream: true,
    });

    let streamedContent = "";
    for await (const chunk of streamResponse) {
      const content = chunk.choices[0]?.delta?.content || "";
      streamedContent += content;
    }

    console.log("[Test Connection] ✅ Streaming test complete");
    console.log("[Test Connection] Streamed content:", streamedContent);

    // Success response
    return res.status(200).json({
      success: true,
      message: "All tests passed! ✅",
      tests: {
        apiKey: "✅ Valid",
        gpt5Access: "✅ Accessible",
        basicResponse: messageContent,
        streaming: "✅ Working",
        streamedExample: streamedContent
      },
      note: "GPT-5 uses default temperature (1) - custom values not supported",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("[Test Connection] ❌ Error:", error);

    let errorMessage = "Unknown error";
    let errorDetails = {};

    if (error instanceof Error) {
      errorMessage = error.message;
      
      // Parse OpenAI API errors
      if (error.message.includes("403")) {
        errorMessage = "403 Forbidden: Your API key doesn't have access to GPT-5";
        errorDetails = {
          solution: "Switch to gpt-4o or contact OpenAI to enable GPT-5 access",
          fallbackModel: "gpt-4o"
        };
      } else if (error.message.includes("401")) {
        errorMessage = "401 Unauthorized: Invalid API key";
        errorDetails = {
          solution: "Check your OPENAI_API_KEY in .env.local"
        };
      } else if (error.message.includes("429")) {
        errorMessage = "429 Rate Limit: Too many requests";
        errorDetails = {
          solution: "Wait a moment and try again"
        };
      } else if (error.message.includes("max_completion_tokens")) {
        errorMessage = "Model parameter error: Check token configuration";
        errorDetails = {
          solution: "Verify max_completion_tokens is used (not max_tokens)"
        };
      } else if (error.message.includes("temperature")) {
        errorMessage = "Temperature parameter error: GPT-5 only supports default temperature (1)";
        errorDetails = {
          solution: "Remove temperature parameter or set to 1",
          note: "GPT-5 restriction - cannot customize temperature"
        };
      }
    }

    return res.status(500).json({
      success: false,
      error: errorMessage,
      details: errorDetails,
      timestamp: new Date().toISOString()
    });
  }
}