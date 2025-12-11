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

interface TranslationItem {
  id: string;
  title: string;
  description: string;
  transcript: string;
}

interface TranslationRequest {
  items: TranslationItem[];
  targetLanguages: string[];
}

const LANGUAGE_NAMES: { [key: string]: string } = {
  fr: "French",
  es: "Spanish",
  ar: "Arabic"
};

async function translateContent(
  item: TranslationItem,
  targetLang: string
): Promise<{
  title: string;
  description: string;
  transcript: string;
}> {
  const languageName = LANGUAGE_NAMES[targetLang] || targetLang;

  const systemPrompt = `You are a professional translator specializing in wellness and meditation content. 
Translate the following content into ${languageName}. 
Maintain the tone, style, and spiritual essence of the original text.
For meditation scripts, preserve the pacing, pauses, and calming language.
Return the translation as valid JSON with keys: title, description, transcript.`;

  const userPrompt = `Translate this meditation content into ${languageName}:

Title: ${item.title}
Description: ${item.description}
Transcript: ${item.transcript}

Return ONLY valid JSON with format:
{
  "title": "translated title",
  "description": "translated description",
  "transcript": "translated transcript"
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.3,
      response_format: { type: "json_object" }
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No translation generated");
    }

    const translation = JSON.parse(content);
    return {
      title: translation.title || item.title,
      description: translation.description || item.description,
      transcript: translation.transcript || item.transcript
    };
  } catch (error) {
    console.error(`Translation error for ${targetLang}:`, error);
    throw error;
  }
}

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
      return res.status(401).json({ error: "Invalid token", details: authError?.message });
    }

    // Check if user is admin
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      return res.status(500).json({ error: "Failed to fetch profile", details: profileError.message });
    }

    if (profile?.role !== "admin" && profile?.role !== "super_admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { items, targetLanguages } = req.body as TranslationRequest;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Items array is required" });
    }

    if (!targetLanguages || !Array.isArray(targetLanguages) || targetLanguages.length === 0) {
      return res.status(400).json({ error: "Target languages array is required" });
    }

    // Translate all items for all target languages
    const translationResults = await Promise.all(
      items.map(async (item) => {
        const itemTranslations: { [lang: string]: any } = {};

        // Translate to each target language
        for (const lang of targetLanguages) {
          try {
            const translation = await translateContent(item, lang);
            itemTranslations[lang] = translation;
          } catch (error) {
            console.error(`Failed to translate item ${item.id} to ${lang}:`, error);
            // Use original content as fallback
            itemTranslations[lang] = {
              title: item.title,
              description: item.description,
              transcript: item.transcript
            };
          }
        }

        return {
          itemId: item.id,
          originalTitle: item.title,
          translations: itemTranslations
        };
      })
    );

    return res.status(200).json({
      success: true,
      translations: translationResults
    });
  } catch (error) {
    console.error("Bulk translation error:", error);
    return res.status(500).json({
      error: "Translation failed",
      details: error instanceof Error ? error.message : "Unknown error",
      stack: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.stack : undefined) : undefined
    });
  }
}