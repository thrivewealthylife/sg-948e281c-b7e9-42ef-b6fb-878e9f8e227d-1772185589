
    import type { NextApiRequest, NextApiResponse } from "next";
    import { createClient } from "@supabase/supabase-js";

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    function parseAllowlist(val?: string): string[] {
      return (val || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }

    function getLangParam(req: NextApiRequest): string {
      const raw = Array.isArray(req.query.lang) ? req.query.lang[0] : req.query.lang;
      const lang = (raw || "en").toString().toLowerCase();
      return lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en";
    }

    function getGenderParam(req: NextApiRequest): "male" | "female" | "neutral" {
      const raw = Array.isArray(req.query.gender) ? req.query.gender[0] : req.query.gender;
      const g = (raw || "neutral").toString().toLowerCase();
      return g === "male" ? "male" : g === "female" ? "female" : "neutral";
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
      const langOnly = getAllowedIdsForLang(lang);
      const base = parseAllowlist(process.env.ELEVENLABS_ALLOWED_VOICE_IDS);
      const chosen = parseAllowlist(specific) || [];
      if (chosen.length > 0) return chosen;
      if (langOnly.length > 0) return langOnly;
      return base;
    }

    export default async function handler(req: NextApiRequest, res: NextApiResponse) {
      if (req.method !== "GET") {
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

        const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
        if (!elevenLabsApiKey) {
          return res.status(500).json({
            error: "ElevenLabs API key not configured",
            setup_required: true
          });
        }

        const resp = await fetch("https://api.elevenlabs.io/v1/voices", {
          method: "GET",
          headers: {
            "Accept": "application/json",
            "xi-api-key": elevenLabsApiKey
          }
        });

        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          return res.status(resp.status).json({ error: "Failed to fetch voices", details: err });
        }

        const data = await resp.json();
        const voices = Array.isArray(data?.voices) ? data.voices : [];

        const safeVoices = voices.map((v: any) => {
          const labels = v?.labels || {};
          const genderRaw = (labels?.gender || "").toString().toLowerCase();
          const gender = genderRaw === "male" ? "male" : genderRaw === "female" ? "female" : "neutral";

          const accent = (labels?.accent || v?.category || v?.labels?.accent || "Unknown").toString();
          const age = (labels?.age || labels?.age_range || "Unknown").toString();
          const useCase = (labels?.use_case || "General").toString();

          return {
            id: v?.voice_id || v?.id,
            name: v?.name || "Unnamed",
            gender,
            description: v?.description || "",
            accent,
            age,
            useCase
          };
        }).filter((v: any) => v?.id && v?.name);

        const showAll = req.query.all === "1" || req.query.all === "true";
        const lang = getLangParam(req);
        const gender = getGenderParam(req);

        const allowedIds = getAllowedIdsForLangAndGender(lang, gender);
        const allowedSet = new Set(allowedIds);

        let filteredVoices = safeVoices;

        if (!showAll) {
          if (allowedSet.size > 0) {
            filteredVoices = filteredVoices.filter((v: any) => allowedSet.has(v.id));
          }
          if (gender !== "neutral") {
            filteredVoices = filteredVoices.filter((v: any) => v.gender === gender);
          }
        }

        return res.status(200).json({ voices: filteredVoices });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return res.status(500).json({ error: "Unexpected server error", details: message });
      }
    }
