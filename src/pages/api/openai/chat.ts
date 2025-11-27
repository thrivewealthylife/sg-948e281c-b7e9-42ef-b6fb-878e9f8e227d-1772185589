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

    const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    if (!apiKey || apiKey === "sk-your-actual-openai-api-key-here") {
      return res.status(503).json({ error: "OpenAI is not configured" });
    }

    console.log(`[OpenAI API] Request for ${messages.length} messages with model ${model}`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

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

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: "Unknown error" } }));
      console.error(`[OpenAI API] Error ${response.status}:`, error);
      return res.status(response.status).json({ 
        error: error.error?.message || "OpenAI API error",
        code: error.error?.code
      });
    }

    const data = await response.json();
    const duration = Date.now() - startTime;
    
    console.log(`[OpenAI API] Success in ${duration}ms (${data.usage?.total_tokens || 0} tokens)`);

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
    
    if (error instanceof Error && error.name === 'AbortError') {
      return res.status(504).json({ 
        error: "Request timeout - the AI service took too long to respond",
        timeout: true
      });
    }
    
    return res.status(500).json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
