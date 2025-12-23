import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    console.log("[Test Connection] Starting OpenAI connection test...");

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "OPENAI_API_KEY not found in environment variables"
      });
    }

    console.log("[Test Connection] ✅ API key found");

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    console.log("[Test Connection] ✅ OpenAI client initialized");

    console.log("[Test Connection] Testing gpt-4o model...");

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a helpful AI assistant. Respond in one sentence."
        },
        {
          role: "user",
          content: "Say 'Connection test successful with GPT-4o!' if you can read this."
        }
      ],
      max_tokens: 50
    });

    console.log("[Test Connection] ✅ gpt-4o response received");

    const messageContent = response.choices[0]?.message?.content;

    if (!messageContent) {
      return res.status(500).json({
        success: false,
        error: "No response content from gpt-4o"
      });
    }

    console.log("[Test Connection] ✅ Response content:", messageContent);

    console.log("[Test Connection] Testing streaming with gpt-4o...");

    const streamResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: "Count to 3 slowly."
        }
      ],
      max_tokens: 50,
      stream: true
    });

    let streamedContent = "";
    for await (const chunk of streamResponse) {
      const content = chunk.choices[0]?.delta?.content || "";
      streamedContent += content;
    }

    console.log("[Test Connection] ✅ Streaming test complete");
    console.log("[Test Connection] Streamed content:", streamedContent);

    return res.status(200).json({
      success: true,
      message: "All GPT-4o tests passed! ✅",
      tests: {
        apiKey: "✅ Valid",
        gpt4oAccess: "✅ Accessible",
        basicResponse: messageContent,
        streaming: "✅ Working",
        streamedExample: streamedContent
      },
      note: "GPT-4o configured successfully.",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("[Test Connection] ❌ Error:", error);

    let errorMessage = "Unknown error";
    const errorDetails: Record<string, string> = {};

    if (error instanceof Error) {
      errorMessage = error.message;

      if (error.message.includes("403")) {
        errorMessage = "403 Forbidden: API key doesn't have access to GPT-5";
        errorDetails.solution = "Check your OpenAI API key permissions and confirm GPT-5 access in the OpenAI dashboard. If GPT-5 is not enabled, either request access or temporarily use gpt-4o.";
      } else if (error.message.includes("401")) {
        errorMessage = "401 Unauthorized: Invalid API key";
        errorDetails.solution = "Verify OPENAI_API_KEY in .env.local and restart the dev server.";
      } else if (error.message.includes("429")) {
        errorMessage = "429 Rate Limit: Too many requests or quota exceeded";
        errorDetails.solution = "Wait a bit and retry; you might be hitting rate limits or quota for GPT-5.";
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