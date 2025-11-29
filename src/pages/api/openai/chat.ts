import type { NextApiRequest, NextApiResponse } from "next";

interface OpenAIRequest {
  messages: Array<{ role: string; content: string }>;
  model?: string;
  temperature?: number;
  max_tokens?: number;
  user?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const startTime = Date.now();

  try {
    const { messages, model = "gpt-4-turbo-preview", temperature = 0.7, max_tokens = 800, user } = req.body as OpenAIRequest;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required" });
    }

      // Check for API key with detailed logging
      const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;

      console.log("[OpenAI API] Configuration check:");
      console.log("- OPENAI_API_KEY exists:", !!process.env.OPENAI_API_KEY);
      console.log("- NEXT_PUBLIC_OPENAI_API_KEY exists:", !!process.env.NEXT_PUBLIC_OPENAI_API_KEY);
      console.log("- Final apiKey exists:", !!apiKey);
      console.log("- API key starts with:", apiKey?.substring(0, 10));

      if (!apiKey || apiKey === "sk-your-actual-openai-api-key-here") {
          console.error("[OpenAI API] Missing or invalid API key");
          return res.status(503).json({
              error: "OpenAI is not configured correctly",
              details: "API key is missing or invalid",
              hasKey: !!apiKey,
              keyPrefix: apiKey?.substring(0, 10)
          });
      }

    console.log(`[OpenAI API] Request for ${messages.length} messages with model ${model}`);
    console.log("[OpenAI API] First message preview:", messages[0]?.content?.substring(0, 100));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.log("[OpenAI API] Request timeout triggered");
      controller.abort();
    }, 25000);

    console.log("[OpenAI API] Sending request to OpenAI...");
    
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens,
        user,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    console.log("[OpenAI API] Response status:", response.status);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: "Unknown error" } }));
      console.error(`[OpenAI API] Error ${response.status}:`, JSON.stringify(error, null, 2));
      
      let userFriendlyMessage = "OpenAI API error";
      
      if (response.status === 401) {
        userFriendlyMessage = "Invalid OpenAI API key. Please check your configuration.";
      } else if (response.status === 429) {
        userFriendlyMessage = "Rate limit exceeded. Please try again in a moment.";
      } else if (response.status === 500 || response.status === 503) {
        userFriendlyMessage = "OpenAI service is temporarily unavailable. Please try again.";
      }
      
      return res.status(response.status).json({ 
        error: userFriendlyMessage,
        code: error.error?.code,
        details: error.error?.message
      });
    }

    const data = await response.json();
    const duration = Date.now() - startTime;
    
    console.log(`[OpenAI API] Success in ${duration}ms (${data.usage?.total_tokens || 0} tokens)`);
    console.log("[OpenAI API] Response preview:", data.choices[0]?.message?.content?.substring(0, 100));

    res.setHeader('Cache-Control', 'no-store, must-revalidate');
    
    return res.status(200).json({
      message: data.choices[0]?.message?.content || "",
      id: data.id,
      usage: data.usage,
      model: data.model,
      duration,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[OpenAI API] Error after ${duration}ms:`, error);
    console.error("[OpenAI API] Error details:", {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    if (error instanceof Error && error.name === 'AbortError') {
      return res.status(504).json({ 
        error: "Request timeout - the AI service took too long to respond",
        timeout: true,
        duration
      });
    }
    
    // Network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return res.status(503).json({
        error: "Unable to connect to OpenAI service",
        details: "Network connection error. Please check your internet connection.",
        isNetworkError: true
      });
    }
    
    return res.status(500).json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
