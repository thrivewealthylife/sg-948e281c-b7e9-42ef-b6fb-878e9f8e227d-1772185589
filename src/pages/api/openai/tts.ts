
import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { createTTSWithRetry } from "@/lib/openai-retry";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// SERVER-SIDE ONLY: OpenAI client with protected API key
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: "Missing authorization header" });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({ error: "Invalid token" });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", user.id)
      .single();

    const userTier = profile?.plan || "free";

    if (userTier === "free") {
      return res.status(403).json({ 
        error: "OpenAI TTS requires Premium or VIP subscription",
        upgrade_required: true
      });
    }

    const { text, voice = "nova", model = "tts-1", speed = 1.0 } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Missing required field: text" });
    }

    if (model === "tts-1-hd" && userTier !== "lifetime") {
      return res.status(403).json({ 
        error: "HD quality TTS requires a Lifetime plan",
        upgrade_required: true,
      });
    }

    const validVoices = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];
    if (!validVoices.includes(voice)) {
      return res.status(400).json({ error: "Invalid voice" });
    }

    console.log("[TTS] Generating audio with OpenAI TTS");

    let audioResponse;
    try {
      // Use retry logic for improved reliability
      audioResponse = await createTTSWithRetry(openai, {
        model: model as "tts-1" | "tts-1-hd",
        voice: voice as any,
        input: text,
        speed: speed || 1.0,
      });
    } catch (ttsError: any) {
      console.error("OpenAI TTS error:", ttsError);
      const errorMessage = ttsError instanceof Error ? ttsError.message : "Unknown error";
      res.status(500).json({ error: "Failed to generate TTS audio", details: errorMessage });
      return;
    }

    const buffer = Buffer.from(await audioResponse.arrayBuffer());

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", buffer.length);
    res.status(200).send(buffer);
  } catch (error: unknown) {
    console.error("OpenAI TTS error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: "Failed to generate TTS audio", details: errorMessage });
  }
}
