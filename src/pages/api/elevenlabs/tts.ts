import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";
import { isSuperAdmin } from "@/lib/super-admin";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

function parseAllowlist(val?: string): string[] {
  return (val || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function getLangParam(req: NextApiRequest, bodyLang?: string): string {
  const q = Array.isArray(req.query.lang) ? req.query.lang[0] : req.query.lang;
  const raw = (bodyLang || q || "en").toString().toLowerCase();
  return raw === "ar" ? "ar" : raw === "fr" ? "fr" : "en";
}

function getGender(bodyGender?: string): "male" | "female" | "neutral" {
  const g = (bodyGender || "neutral").toString().toLowerCase();
  return g === "male" ? "male" : g === "female" ? "female" : "neutral";
}

function getAllowedIdsBase(): string[] {
  return parseAllowlist(process.env.ELEVENLABS_ALLOWED_VOICE_IDS);
}

function getAllowedIdsForLang(lang: string): string[] {
  const map: Record<string, string | undefined> = {
    en: process.env.ELEVENLABS_ALLOWED_VOICE_IDS_EN,
    fr: process.env.ELEVENLABS_ALLOWED_VOICE_IDS_FR,
    ar: process.env.ELEVENLABS_ALLOWED_VOICE_IDS_AR
  };
  const base = process.env.ELEVENLABS_ALLOWED_VOICE_IDS;
  const chosen = (lang === "en" ? (map.en || base) : (map[lang] || base || ""));
  return parseAllowlist(chosen);
}

function getAllowedIdsForLangAndGender(lang: string, gender: "male" | "female" | "neutral"): string[] {
  const keyMap: Record<string, string | undefined> = {
    "en:male": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_EN_MALE,
    "en:female": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_EN_FEMALE,
    "en:neutral": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_EN_NEUTRAL,
    "fr:male": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_FR_MALE,
    "fr:female": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_FR_FEMALE,
    "fr:neutral": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_FR_NEUTRAL,
    "ar:male": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_AR_MALE,
    "ar:female": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_AR_FEMALE,
    "ar:neutral": process.env.ELEVENLABS_ALLOWED_VOICE_IDS_AR_NEUTRAL
  };
  const specific = keyMap[`${lang}:${gender}`];
  const chosenSpecific = parseAllowlist(specific);
  if (chosenSpecific.length > 0) return chosenSpecific;
  const langOnly = getAllowedIdsForLang(lang);
  if (langOnly.length > 0) return langOnly;
  return getAllowedIdsBase();
}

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
      .select("plan, role, email")
      .eq("id", user.id)
      .single();

    const userTier = profile?.plan || "free";
    
    const isSuperAdminUser = isSuperAdmin(profile?.email || user.email);
    
    if (isSuperAdminUser) {
      console.log("🚀 SUPER ADMIN BYPASS: Unlimited ElevenLabs access granted for:", user.email);
    } else if (userTier === "free") {
      return res.status(403).json({ 
        error: "ElevenLabs TTS requires Premium or VIP subscription",
        upgrade_required: true
      });
    }

    const {
      text,
      voice_id = "21m00Tcm4TlvDq8ikWAM",
      model_id,
      stability = 0.71,
      similarity_boost = 0.85,
      style = 0.0,
      speed = 1.0,
      use_speaker_boost = true,
      lang: bodyLang,
      gender: bodyGender
    } = req.body || {};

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

    const lang = getLangParam(req, bodyLang);
    const gender = getGender(bodyGender);

    const prioritizedLists: string[][] = [
      getAllowedIdsForLangAndGender(lang, gender),
      getAllowedIdsForLangAndGender(lang, "neutral"),
      getAllowedIdsForLang(lang),
      getAllowedIdsBase()
    ];

    let usedVoiceId: string = voice_id || "21m00Tcm4TlvDq8ikWAM";
    const hasAnyAllowlist = prioritizedLists.some((arr) => arr.length > 0);

    if (hasAnyAllowlist) {
      const inAny = prioritizedLists.some((arr) => arr.includes(usedVoiceId));
      if (!inAny) {
        const firstNonEmpty = prioritizedLists.find((arr) => arr.length > 0);
        if (firstNonEmpty && firstNonEmpty.length > 0) {
          usedVoiceId = firstNonEmpty[0];
        }
      }
    }

    const modelToUse: string =
      model_id ||
      (lang === "en" ? "eleven_monolingual_v1" : "eleven_multilingual_v2");

    console.log('[ElevenLabs TTS] 🎙️ Generating audio:', {
      voiceId: usedVoiceId,
      model: modelToUse,
      textLength: text.length,
      settings: { stability, similarity_boost, style, speed, use_speaker_boost }
    });

    console.log('[ElevenLabs TTS] 🎯 SPEED DEBUG - Full trace:', {
      receivedSpeed: speed,
      speedType: typeof speed,
      speedValue: speed,
      requestBodySpeed: req.body.speed,
      requestBodySpeedType: typeof req.body.speed,
      willSendToAPI: speed,
      fallbackApplied: req.body.speed === undefined || req.body.speed === null
    });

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
          model_id: modelToUse,
          voice_settings: {
            stability,
            similarity_boost,
            style,
            use_speaker_boost
          },
          speed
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

    console.log('[ElevenLabs TTS] ✅ Audio generated:', {
      voiceId: usedVoiceId,
      modelUsed: modelToUse,
      bufferSize: buffer.length,
      contentType: 'audio/mpeg'
    });

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", buffer.length.toString());
    res.setHeader("Cache-Control", "no-cache");
    res.status(200).send(buffer);
  } catch (error: unknown) {
    console.error("ElevenLabs TTS error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: "Failed to generate TTS audio", details: errorMessage });
  }
}