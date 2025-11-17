
import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

interface OpenAIChatRequest {
  messages: Array<{ role: string; content: string }>;
  model?: string;
  temperature?: number;
  max_tokens?: number;
  user?: string;
}

interface OpenAIChatResponse {
  message: string;
  id: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  error?: string;
}

/**
 * API endpoint to communicate with OpenAI
 * - Handles chat completions
 * - Server-side API key management
 * - Error handling and retry logic
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<OpenAIChatResponse>
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "",
      id: "",
      model: "",
      error: "Method not allowed"
    });
  }

  try {
    const { messages, model = "gpt-4-turbo-preview", temperature = 0.7, max_tokens = 1000, user }: OpenAIChatRequest = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        message: "",
        id: "",
        model: "",
        error: "Missing or invalid messages array"
      });
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      console.error("[OpenAI Chat] OPENAI_API_KEY not configured");
      return res.status(500).json({
        message: "",
        id: "",
        model: "",
        error: "OpenAI API not configured"
      });
    }

    // Initialize OpenAI client
    const openai = new OpenAI({
      apiKey: openaiApiKey,
    });

    console.log("[OpenAI Chat] Sending request to OpenAI...");

    // Call OpenAI API with retry logic
    const maxRetries = 2;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const completion = await openai.chat.completions.create({
          model,
          messages: messages as Array<{ role: "system" | "user" | "assistant"; content: string }>,
          temperature,
          max_tokens,
          user,
        });

        const responseMessage = completion.choices[0]?.message?.content || "";

        console.log("[OpenAI Chat] Success");
        
        return res.status(200).json({
          message: responseMessage,
          id: completion.id,
          model: completion.model,
          usage: {
            promptTokens: completion.usage?.prompt_tokens || 0,
            completionTokens: completion.usage?.completion_tokens || 0,
            totalTokens: completion.usage?.total_tokens || 0,
          }
        });

      } catch (error: unknown) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Check if it's a rate limit error (429) or server error (500, 502, 503)
        if (error instanceof OpenAI.APIError) {
          if ([429, 500, 502, 503].includes(error.status || 0) && attempt < maxRetries) {
            const waitTime = Math.pow(2, attempt) * 1000; // Exponential backoff
            console.log(`[OpenAI Chat] Error ${error.status}, retrying in ${waitTime}ms...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            continue;
          }

          // Return specific error for client
          return res.status(error.status || 500).json({
            message: "",
            id: "",
            model: "",
            error: error.message || "OpenAI API error"
          });
        }

        // For other errors, retry if we have attempts left
        if (attempt < maxRetries) {
          const waitTime = Math.pow(2, attempt) * 1000;
          console.log(`[OpenAI Chat] Error, retrying in ${waitTime}ms...`, lastError);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
      }
    }

    // If we exhausted all retries
    console.error("[OpenAI Chat] All retry attempts exhausted", lastError);
    return res.status(500).json({
      message: "",
      id: "",
      model: "",
      error: "Unable to reach OpenAI service after multiple attempts. Please try again."
    });

  } catch (error: unknown) {
    console.error("[OpenAI Chat] Unexpected error:", error);
    return res.status(500).json({
      message: "",
      id: "",
      model: "",
      error: error instanceof Error ? error.message : "Internal server error"
    });
  }
}
