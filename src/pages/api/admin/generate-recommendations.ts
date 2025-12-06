import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Verify admin access
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authHeader.substring(7);
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({ error: "Invalid token" });
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && profile?.role !== "super_admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { type, title, description, transcript } = req.body;

    if (!type || !title || !description) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    let result: any = {};

    // Generate tags
    if (type === "tags") {
      const content = `Title: ${title}\nDescription: ${description}${transcript ? `\nContent: ${transcript.slice(0, 500)}` : ''}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a content tagging expert. Generate relevant tags for wellness and meditation content. Return only a JSON object with a 'tags' array."
          },
          {
            role: "user",
            content: `Generate 5-10 relevant tags for this content:\n\n${content}\n\nReturn format: {"tags": ["tag1", "tag2", ...]}`
          }
        ],
        temperature: 0.3,
        response_format: { type: "json_object" }
      });

      const parsed = JSON.parse(completion.choices[0]?.message?.content || '{"tags":[]}');
      const tags = Array.isArray(parsed.tags) ? parsed.tags : [];

      result = {
        tags: tags.map((tag: string) => ({
          tag: tag.toLowerCase(),
          confidence: 0.85,
          source: 'ai'
        }))
      };
    }

    // Suggest category
    if (type === "category") {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a wellness content categorization expert. Suggest the most appropriate category from: Stress Relief, Sleep, Focus, Confidence, Gratitude, Abundance, Health, Relationships, Success, Mindfulness, Breathing, Relaxation."
          },
          {
            role: "user",
            content: `Categorize this content:\n\nTitle: ${title}\nDescription: ${description}\n\nReturn only the category name.`
          }
        ],
        temperature: 0.2,
        max_tokens: 20
      });

      result = {
        category: completion.choices[0]?.message?.content?.trim() || null
      };
    }

    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error("Generate recommendations error:", error);
    return res.status(500).json({
      error: "Failed to generate recommendations",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}