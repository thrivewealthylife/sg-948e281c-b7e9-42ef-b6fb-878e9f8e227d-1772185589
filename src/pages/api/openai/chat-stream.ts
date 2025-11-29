import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { getCourseContextForPillar, buildGroundingSystemPrompt } from "@/services/aiGroundingService";
import { pillarAgentService } from "@/services/pillarAgentService";
import { supabase } from "@/integrations/supabase/client";

interface OpenAIStreamRequest {
  messages: Array<{ role: string; content: string }>;
  model?: string;
  temperature?: number;
  stream?: boolean;
  user?: string;
  max_tokens?: number;
  pillarName?: string;
  enforceGrounding?: boolean;
}

/**
 * API endpoint for streaming OpenAI responses
 * - Real-time token-by-token responses
 * - Server-sent events (SSE)
 * - Better user experience for long responses
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages, model = "gpt-4-turbo-preview", temperature = 0.7, max_tokens = 1000, user, pillarName } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required" });
    }

      const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
      if (!apiKey || apiKey === "sk-your-actual-openai-api-key-here") {
          return res.status(503).json({ error: "OpenAI is not configured" });
      }

    // If pillarName is provided, load grounded context
    let groundedMessages = messages;
    if (pillarName) {
      try {
        const { data: pillars } = await supabase
          .from("pillars")
          .select("id, name, slug")
          .or(`name.ilike.%${pillarName}%,slug.eq.${pillarName}`)
          .limit(1);
        
        if (pillars && pillars.length > 0) {
          const pillar = pillars[0];
          const agent = await pillarAgentService.getAgentForPillar(pillar.id);
          
          if (agent) {
            const groundedPrompt = await pillarAgentService.buildGroundedSystemPrompt(
              agent,
              user || "User",
              pillar.id
            );
            
            groundedMessages = [
              { role: "system", content: groundedPrompt },
              ...messages.filter((m: any) => m.role !== "system")
            ];
            
            console.log("[OpenAI Stream] Using grounded prompt for pillar:", pillar.name);
          }
        }
      } catch (error) {
        console.error("[OpenAI Stream] Error loading grounded context:", error);
      }
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: groundedMessages,
        temperature,
        max_tokens,
        user,
        stream: true
      })
    });

    if (!response.ok) {
      const error = await response.json();
      return res.status(response.status).json({ error: error.error?.message || "OpenAI API error" });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const reader = response.body?.getReader();
    if (!reader) {
      return res.status(500).json({ error: "Failed to read response stream" });
    }

    const decoder = new TextDecoder();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(line => line.trim() !== "");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") {
              res.write("data: [DONE]\n\n");
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                res.write(`data: ${JSON.stringify({ content })}\n\n`);
              }
            } catch {
              // Ignore parsing errors
            }
          }
        }
      }
    } finally {
      res.end();
    }
  } catch (error) {
    console.error("[OpenAI Stream] Error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
