import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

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
        error: "ElevenLabs TTS requires Premium or VIP subscription",
        upgrade_required: true
      });
    }

    const { text, voice_id = "21m00Tcm4TlvDq8ikWAM", model_id = "eleven_monolingual_v1", stability = 0.5, similarity_boost = 0.75 } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Missing required field: text" });
    }

    const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
    if (!elevenLabsApiKey) {
      return res.status(500).json({ 
        error: "ElevenLabs API key not configured",
        setup_required: true
      });
    }

    const allowedEnv = process.env.ELEVENLABS_ALLOWED_VOICE_IDS || "";
    const allowedIds = allowedEnv.split(",").map(s => s.trim()).filter(Boolean);
    const allowedSet = new Set(allowedIds);

    let usedVoiceId: string = voice_id || "21m00Tcm4TlvDq8ikWAM";
    if (allowedSet.size > 0 && !allowedSet.has(usedVoiceId)) {
      usedVoiceId = allowedIds[0] || "21m00Tcm4TlvDq8ikWAM";
    }

    const elevenLabsResponse = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${usedVoiceId}`,
      {
        method: "POST",
        headers: {
          "Accept": "audio/mpeg",
          "Content-Type": "application/json",
          "xi-api-key": elevenLabsApiKey
        },
        body: JSON.stringify({
          text,
          model_id,
          voice_settings: {
            stability,
            similarity_boost
          }
        })
      }
    );

    if (!elevenLabsResponse.ok) {
      const errorData = await elevenLabsResponse.json().catch(() => ({}));
      console.error("ElevenLabs API error:", errorData);
      return res.status(elevenLabsResponse.status).json({ 
        error: "ElevenLabs API error",
        details: errorData
      });
    }

    const audioBuffer = await elevenLabsResponse.arrayBuffer();
    const buffer = Buffer.from(audioBuffer);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", buffer.length);
    res.status(200).send(buffer);
  } catch (error: unknown) {
    console.error("ElevenLabs TTS error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: "Failed to generate TTS audio", details: errorMessage });
  }
}
