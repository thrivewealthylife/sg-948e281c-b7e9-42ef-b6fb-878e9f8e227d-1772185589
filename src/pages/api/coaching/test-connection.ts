import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  console.log("[OpenAI Test] Testing connection...");
  console.log("[OpenAI Test] API Key present:", !!process.env.OPENAI_API_KEY);
  console.log("[OpenAI Test] API Key length:", process.env.OPENAI_API_KEY?.length || 0);
  console.log("[OpenAI Test] API Key prefix:", process.env.OPENAI_API_KEY?.substring(0, 10) || "N/A");

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ 
      error: "OPENAI_API_KEY not configured",
      details: "API key is missing from environment variables"
    });
  }

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    console.log("[OpenAI Test] Client created, testing with simple completion...");

    // Simple test call
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Say 'Connection successful!' if you can read this." }
      ],
      max_tokens: 50,
    });

    const response = completion.choices[0]?.message?.content || "No response";

    console.log("[OpenAI Test] ✅ Success! Response:", response);

    return res.status(200).json({
      success: true,
      message: "OpenAI connection successful",
      model: "gpt-4o-mini",
      response,
      keyLength: process.env.OPENAI_API_KEY.length,
      keyPrefix: process.env.OPENAI_API_KEY.substring(0, 10)
    });

  } catch (error: any) {
    console.error("[OpenAI Test] ❌ Error:", error);

    return res.status(500).json({
      error: "OpenAI connection failed",
      message: error?.message || "Unknown error",
      status: error?.status || "unknown",
      type: error?.type || "unknown",
      code: error?.code || "unknown",
      keyLength: process.env.OPENAI_API_KEY?.length || 0,
      keyPrefix: process.env.OPENAI_API_KEY?.substring(0, 10) || "N/A"
    });
  }
}