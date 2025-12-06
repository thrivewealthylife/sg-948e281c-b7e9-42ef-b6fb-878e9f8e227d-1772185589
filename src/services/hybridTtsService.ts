import { supabase } from "@/integrations/supabase/client";
import { isAdminRole, isHardcodedAdmin } from "@/lib/admin-whitelist";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type TTSProvider = "browser" | "openai" | "openai-hd" | "elevenlabs";
export type VoiceGender = "male" | "female" | "neutral";

export interface TTSPreferences {
  provider: "openai" | "elevenlabs" | "browser" | "openai-hd";
  voiceGender?: VoiceGender;
  voiceName?: string;
  speed?: number;
  pitch?: number; // Re-added for compatibility
  volume?: number;
  language?: 'en' | 'fr' | 'es' | 'ar';
  // Extended properties
  stability?: number;
  similarity_boost?: number;
  meditationVoiceName?: string;
  affirmationVoiceName?: string;
}

export type ContentType = "general" | "meditation" | "affirmation" | "breathing" | "visualization";

// Define interface for SSML templates to avoid inference errors
interface SSMLTemplates {
  pauseShort: string;
  pauseMedium: string;
  pauseLong: string;
  pauseBreath: string;
  emphasis: (text: string) => string;
  slow: (text: string) => string;
  calm: (text: string) => string;
}

// NEW: SSML Templates per Language
const SSML_TEMPLATES: Record<string, Record<string, SSMLTemplates>> = {
  meditation: {
    en: {
      pauseShort: '<break time="800ms"/>',
      pauseMedium: '<break time="1500ms"/>',
      pauseLong: '<break time="2500ms"/>',
      pauseBreath: '<break time="3000ms"/>',
      emphasis: (text: string) => `<emphasis level="moderate">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.85">${text}</prosody>`,
      calm: (text: string) => `<prosody rate="0.90" pitch="-5%">${text}</prosody>`
    },
    fr: {
      pauseShort: '<break time="900ms"/>',
      pauseMedium: '<break time="1700ms"/>',
      pauseLong: '<break time="2800ms"/>',
      pauseBreath: '<break time="3200ms"/>',
      emphasis: (text: string) => `<emphasis level="moderate">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.82">${text}</prosody>`,
      calm: (text: string) => `<prosody rate="0.88" pitch="-5%">${text}</prosody>`
    },
    es: {
      pauseShort: '<break time="850ms"/>',
      pauseMedium: '<break time="1600ms"/>',
      pauseLong: '<break time="2600ms"/>',
      pauseBreath: '<break time="3100ms"/>',
      emphasis: (text: string) => `<emphasis level="moderate">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.87">${text}</prosody>`,
      calm: (text: string) => `<prosody rate="0.92" pitch="-5%">${text}</prosody>`
    },
    ar: {
      pauseShort: '<break time="950ms"/>',
      pauseMedium: '<break time="1800ms"/>',
      pauseLong: '<break time="3000ms"/>',
      pauseBreath: '<break time="3500ms"/>',
      emphasis: (text: string) => `<emphasis level="moderate">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.80">${text}</prosody>`,
      calm: (text: string) => `<prosody rate="0.85" pitch="-5%">${text}</prosody>`
    }
  },
  general: {
    en: {
      pauseShort: '<break time="300ms"/>',
      pauseMedium: '<break time="500ms"/>',
      pauseLong: '<break time="800ms"/>',
      pauseBreath: '<break time="1000ms"/>',
      emphasis: (text: string) => `<emphasis level="strong">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.95">${text}</prosody>`,
      calm: (text: string) => text
    },
    fr: {
      pauseShort: '<break time="350ms"/>',
      pauseMedium: '<break time="550ms"/>',
      pauseLong: '<break time="850ms"/>',
      pauseBreath: '<break time="1000ms"/>',
      emphasis: (text: string) => `<emphasis level="strong">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.93">${text}</prosody>`,
      calm: (text: string) => text
    },
    es: {
      pauseShort: '<break time="320ms"/>',
      pauseMedium: '<break time="520ms"/>',
      pauseLong: '<break time="820ms"/>',
      pauseBreath: '<break time="1000ms"/>',
      emphasis: (text: string) => `<emphasis level="strong">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.94">${text}</prosody>`,
      calm: (text: string) => text
    },
    ar: {
      pauseShort: '<break time="400ms"/>',
      pauseMedium: '<break time="600ms"/>',
      pauseLong: '<break time="900ms"/>',
      pauseBreath: '<break time="1000ms"/>',
      emphasis: (text: string) => `<emphasis level="strong">${text}</emphasis>`,
      slow: (text: string) => `<prosody rate="0.90">${text}</prosody>`,
      calm: (text: string) => text
    }
  }
};

// NEW: Language-specific voice mapping
const VOICE_MAPPING: Record<string, Record<string, Record<string, string>>> = {
  openai: {
    en: { male: "onyx", female: "nova" },
    fr: { male: "onyx", female: "nova" },
    es: { male: "onyx", female: "nova" },
    ar: { male: "onyx", female: "nova" }
  },
  elevenlabs: {
    en: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL" },
    fr: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL" },
    es: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL" },
    ar: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL" }
  }
};

/**
 * Apply SSML enhancements based on content type and language
 */
function applySSML(
  text: string, 
  contentType: ContentType,
  language: 'en' | 'fr' | 'es' | 'ar' = 'en'
): string {
  const templateSet = contentType === 'meditation' || contentType === 'breathing' 
    ? SSML_TEMPLATES.meditation 
    : SSML_TEMPLATES.general;
  
  const templates = templateSet[language] || templateSet.en;
  
  let enhancedText = text;
  
  // Apply content-type specific enhancements
  if (contentType === 'meditation' || contentType === 'breathing') {
    // Wrap entire meditation in calm, slow prosody
    enhancedText = templates.calm(enhancedText);
    
    // Add breathing pauses at sentence endings
    enhancedText = enhancedText.replace(/\.\s+/g, `.${templates.pauseBreath} `);
    
    // Add medium pauses at commas
    enhancedText = enhancedText.replace(/,\s+/g, `,${templates.pauseMedium} `);
    
  } else if (contentType === 'affirmation') {
    // Emphasize key affirmation phrases
    enhancedText = enhancedText.replace(
      /\b(I am|I have|I create|I deserve|Je suis|J'ai|Je crée|Je mérite|Soy|Tengo|Creo|Merezco|أنا)\b/gi,
      (match) => templates.emphasis(match)
    );
    
    // Add short pauses between affirmations
    enhancedText = enhancedText.replace(/\.\s+/g, `.${templates.pauseShort} `);
    
  } else if (contentType === 'visualization') {
    // Slow pace for visualization
    enhancedText = templates.slow(enhancedText);
    
    // Add medium pauses for scene transitions
    enhancedText = enhancedText.replace(/\.\s+/g, `.${templates.pauseMedium} `);
  }
  
  // Wrap in SSML speak tag (if provider supports SSML)
  return `<speak>${enhancedText}</speak>`;
}

/**
 * Get optimal voice for language and preferences
 */
function getVoiceForLanguage(
  preferences: TTSPreferences,
  language: 'en' | 'fr' | 'es' | 'ar'
): string {
  const provider = preferences.provider === 'browser' ? 'openai' : preferences.provider;
  const gender = preferences.voiceGender || 'female';
  
  // If voice explicitly specified, use it
  if (preferences.voiceName) {
    return preferences.voiceName;
  }
  
  // Otherwise, get language-appropriate voice
  return VOICE_MAPPING[provider][language][gender];
}

type Usage = "general" | "meditation" | "affirmation";

export interface OpenAIVoice {
  id: string;
  name: string;
  gender: VoiceGender;
  description: string;
  preview?: string;
}

const OPENAI_VOICES: OpenAIVoice[] = [
  { id: "alloy", name: "Alloy", gender: "neutral", description: "Balanced, versatile voice" },
  { id: "echo", name: "Echo", gender: "male", description: "Clear, articulate male voice" },
  { id: "fable", name: "Fable", gender: "male", description: "Warm, storytelling male voice" },
  { id: "onyx", name: "Onyx", gender: "male", description: "Deep, authoritative male voice" },
  { id: "nova", name: "Nova", gender: "female", description: "Energetic, engaging female voice" },
  { id: "shimmer", name: "Shimmer", gender: "female", description: "Soft, calming female voice" }
];

export interface ElevenLabsVoice {
  id: string;
  name: string;
  gender: VoiceGender;
  description: string;
  accent: string;
  age: string;
  useCase: string;
}

const ELEVENLABS_VOICES: ElevenLabsVoice[] = [
  { id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel", gender: "female", description: "Calm, articulate American voice", accent: "American", age: "Young", useCase: "Narration" },
  { id: "AZnzlk1XvdvUeBnXmlld", name: "Domi", gender: "female", description: "Confident, strong female voice", accent: "American", age: "Young", useCase: "Narration" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Bella", gender: "female", description: "Soft, soothing female voice", accent: "American", age: "Young", useCase: "Meditation" },
  { id: "ErXwobaYiN019PkySvjV", name: "Antoni", gender: "male", description: "Well-rounded, confident male voice", accent: "American", age: "Young", useCase: "Narration" },
  { id: "VR6AewLTigWG4xSOukaG", name: "Arnold", gender: "male", description: "Crisp, authoritative male voice", accent: "American", age: "Middle-aged", useCase: "Narration" },
  { id: "pNInz6obpgDQGcFmaJgB", name: "Adam", gender: "male", description: "Deep, resonant male voice", accent: "American", age: "Middle-aged", useCase: "Narration" },
];

class HybridTTSService {
  private browserTtsService: typeof import("./ttsService").ttsService | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private audioQueue: Array<{ text: string; preferences: TTSPreferences; usage: Usage }> = [];
  private isPlaying = false;
  private elevenVoicesCache: ElevenLabsVoice[] | null = null;
  private elevenVoicesFetchedAt: number = 0;

  public isSpeaking(): boolean {
    return this.isPlaying || (this.browserTtsService ? window.speechSynthesis.speaking : false);
  }

  private async isCurrentUserAdmin(): Promise<boolean> {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user) {
        return false;
      }
      const email = data.user.email || "";
      const role = (data.user.user_metadata as any)?.role || "";
      const byEmail = isHardcodedAdmin(email);
      const byRole = isAdminRole(role);
      const isAdmin = byEmail || byRole;

      console.log("[TTS] Admin detection:", {
        email,
        role,
        byEmail,
        byRole,
        isAdmin,
      });

      if (isAdmin) {
        console.log("[TTS] 🚀 Current user is admin - should prefer non-browser TTS");
      }
      return isAdmin;
    } catch (e) {
      console.error("[TTS] Failed to detect current user admin status:", e);
      return false;
    }
  }

  private cleanTextForSpeech(text: string): string {
    let cleaned = text;
    cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, "$1");
    cleaned = cleaned.replace(/\*([^*]+)\*/g, "$1");
    cleaned = cleaned.replace(/__([^_]+)__/g, "$1");
    cleaned = cleaned.replace(/_([^_]+)_/g, "$1");
    cleaned = cleaned.replace(/^#{1,6}\s+/gm, "");
    cleaned = cleaned.replace(/^[\-\*\+]\s+/gm, "");
    cleaned = cleaned.replace(/^\d+\.\s+/gm, "");
    cleaned = cleaned.replace(/\.{3,}/g, ", ");
    cleaned = cleaned.replace(/\.{2}/g, ".");
    cleaned = cleaned.replace(/\-{2,}/g, " ");
    cleaned = cleaned.replace(/\[(.*?)\]/g, "");
    cleaned = cleaned.replace(/\((.*?)\)/g, "");
    cleaned = cleaned.replace(/\[\d+:\d+\]/g, "");
    cleaned = cleaned.replace(/"{2,}/g, "\"");
    cleaned = cleaned.replace(/'{2,}/g, "'");
    cleaned = cleaned.replace(/https?:\/\/[^\s]+/g, "");
    cleaned = cleaned.replace(/\s{2,}/g, " ");
    cleaned = cleaned.trim();
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n");
    return cleaned;
  }

  // Increased chunk size and smarter splitting to reduce number of chunks without exploding length
  private chunkText(text: string, maxChunkLength: number = 800): string[] {
    const cleanedText = this.cleanTextForSpeech(text);
    
    if (cleanedText.length <= maxChunkLength) {
      return [cleanedText];
    }
    
    const sentenceRegex = /[^.!?]+[.!?]+/g;
    const sentences = cleanedText.match(sentenceRegex) || [cleanedText];
    const chunks: string[] = [];
    let currentChunk = "";
    
    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      // If a single sentence is longer than maxChunkLength, hard-split it
      if (trimmedSentence.length > maxChunkLength) {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
          currentChunk = "";
        }
        for (let i = 0; i < trimmedSentence.length; i += maxChunkLength) {
          chunks.push(trimmedSentence.slice(i, i + maxChunkLength).trim());
        }
        continue;
      }

      if (currentChunk.length + trimmedSentence.length + 1 > maxChunkLength && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = trimmedSentence;
      } else {
        currentChunk += (currentChunk ? " " : "") + trimmedSentence;
      }
    }
    
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }
    
    return chunks.length > 0 ? chunks : [cleanedText];
  }

  async initialize() {
    if (typeof window === "undefined") return;
    const { ttsService } = await import("./ttsService");
    this.browserTtsService = ttsService;
  }

  private getCurrentAppLanguage(): "en" | "fr" | "es" | "ar" {
    try {
      if (typeof document !== "undefined") {
        const htmlLang = (document.documentElement.lang || "").toLowerCase();
        if (["en", "fr", "es", "ar"].includes(htmlLang)) return htmlLang as any;
      }
      if (typeof window !== "undefined") {
        const stored = window.localStorage.getItem("app_lang");
        if (stored && ["en", "fr", "es", "ar"].includes(stored)) return stored as any;
      }
    } catch {}
    return "en";
  }

  async fetchElevenLabsVoices(force = false, showAll = false, gender?: VoiceGender): Promise<ElevenLabsVoice[]> {
    const now = Date.now();
    if (!force && this.elevenVoicesCache && now - this.elevenVoicesFetchedAt < 5 * 60 * 1000) {
      return this.elevenVoicesCache;
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("Missing auth token");
      const lang = this.getCurrentAppLanguage();
      const params = new URLSearchParams();
      if (showAll) params.set("all", "1");
      if (lang) params.set("lang", lang);
      if (gender) params.set("gender", gender);
      const url = `/api/elevenlabs/voices${params.toString() ? `?${params.toString()}` : ""}`;
      const resp = await fetch(url, { method: "GET", headers: { "Authorization": `Bearer ${token}` } });
      if (!resp.ok) {
        const errorText = await resp.text();
        console.error("[TTS] ElevenLabs voices API error:", {
          status: resp.status,
          statusText: resp.statusText,
          body: errorText
        });
        throw new Error(`Failed to load ElevenLabs voices: ${resp.status} ${errorText}`);
      }
      const json = await resp.json();
      const voices = Array.isArray(json?.voices) ? (json.voices as ElevenLabsVoice[]) : [];
      if (voices.length > 0) {
        this.elevenVoicesCache = voices;
        this.elevenVoicesFetchedAt = now;
        return voices;
      }
      this.elevenVoicesCache = ELEVENLABS_VOICES;
      this.elevenVoicesFetchedAt = now;
      return ELEVENLABS_VOICES;
    } catch (e) {
      console.error("[TTS] Using fallback ElevenLabs voices due to fetch error:", e);
      this.elevenVoicesCache = ELEVENLABS_VOICES;
      this.elevenVoicesFetchedAt = Date.now();
      return ELEVENLABS_VOICES;
    }
  }

  isSupported(): boolean {
    return typeof window !== "undefined";
  }

  getAvailableVoices(): OpenAIVoice[] {
    return OPENAI_VOICES;
  }

  getVoicesByGender(gender: VoiceGender): OpenAIVoice[] {
    if (gender === "neutral") return OPENAI_VOICES;
    return OPENAI_VOICES.filter(v => v.gender === gender);
  }

  getElevenLabsVoices(): ElevenLabsVoice[] {
    return this.elevenVoicesCache && this.elevenVoicesCache.length > 0 ? this.elevenVoicesCache : ELEVENLABS_VOICES;
  }

  getElevenLabsVoicesByGender(gender: VoiceGender): ElevenLabsVoice[] {
    const list = this.getElevenLabsVoices();
    if (gender === "neutral") return list;
    return list.filter(v => v.gender === gender || v.gender === "neutral");
  }

  async getUserTTSPreferences(userId: string): Promise<TTSPreferences | null> {
    try {
      const { data, error } = await supabase.from("profiles").select("tts_preferences").eq("id", userId).single();
      if (error) throw error;
      const prefs = data?.tts_preferences;
      if (prefs && typeof prefs === 'object' && !Array.isArray(prefs)) {
        if ('provider' in prefs && 'voiceGender' in prefs && 'speed' in prefs) {
          return prefs as unknown as TTSPreferences;
        }
      }
      return null;
    } catch (error) {
      console.error("Error fetching TTS preferences:", error);
      return null;
    }
  }

  async updateUserTTSPreferences(userId: string, preferences: TTSPreferences): Promise<void> {
    try {
      const { error } = await supabase.from("profiles").update({ tts_preferences: preferences as unknown as Json }).eq("id", userId);
      if (error) throw error;
    } catch (error) {
      console.error("Error updating TTS preferences:", error);
      throw error;
    }
  }

  async canUseProvider(provider: TTSProvider, userTier: string, userRole?: string, userEmail?: string): Promise<boolean> {
    const normalizedRole = (userRole || "").toString().trim().toLowerCase();
    const tier = (userTier || "free").toLowerCase();
    const email = (userEmail || "").toString().trim().toLowerCase();

    const isAdminByEmail = isHardcodedAdmin(email);
    const isAdminByRole = isAdminRole(normalizedRole);
    const isAdmin = isAdminByEmail || isAdminByRole;

    console.log("[TTS] canUseProvider check:", {
      provider,
      tier,
      role: normalizedRole,
      email,
      isAdminByEmail,
      isAdminByRole,
      isAdmin,
    });

    // Admins: allow ALL providers, including ElevenLabs and OpenAI
    if (isAdmin) {
      console.log("[TTS] ✅ Admin detected - all providers allowed for:", email || normalizedRole);
      return true;
    }
    
    // Free users: Browser only
    if (tier === "free") {
      return provider === "browser";
    }
    
    // Member/Basic users: Browser + OpenAI
    if (tier === "member" || tier === "basic") {
      return provider === "browser" || provider === "openai" || provider === "openai-hd";
    }
    
    // Premium/VIP users: All providers (including ElevenLabs)
    if (tier === "premium" || tier === "vip") {
      return true;
    }
    
    // Default fallback
    return provider === "browser";
  }

  stop() {
    // Stop browser TTS
    if (this.browserTtsService) this.browserTtsService.stop();
    
    // Stop and cleanup current audio
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio.src = ""; // Clear source to fully stop
      this.currentAudio = null;
    }
    
    // Clear the entire queue to prevent pending audio from playing
    this.audioQueue = [];
    this.isPlaying = false;
    
    // Dispatch stop event
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("tts:end"));
    }
  }

  async speak(text: string, preferences: TTSPreferences | null, usage: Usage = "general"): Promise<void> {
    if (!this.isSupported() || !text.trim()) {
      console.warn("[TTS] Not supported or empty text");
      return;
    }

    await this.initialize();

    const finalPrefs: TTSPreferences = preferences || {
      provider: "browser",
      voiceGender: "female",
      speed: 1.0,
    };

    // Ensure sane defaults
    if (!finalPrefs.voiceGender) finalPrefs.voiceGender = "female";
    if (!finalPrefs.speed) finalPrefs.speed = 1.0;
    if (finalPrefs.volume === undefined) finalPrefs.volume = 1.0;

    // HARD OVERRIDE: Admins never use browser TTS
    const admin = await this.isCurrentUserAdmin();
    let effectiveProvider = finalPrefs.provider;

    if (admin && effectiveProvider === "browser") {
      console.log("[TTS] Admin override: preferring OpenAI over browser");
      effectiveProvider = "openai";
    }

    // CRITICAL FIX: For voice chat, DO NOT CHUNK - speak entire message as one piece
    // This completely prevents skipping by eliminating all chunking/queueing complexity
    const shouldChunk = usage !== "general"; // Only chunk for meditation/affirmations, NOT for voice chat
    
    const chunks = shouldChunk 
      ? this.chunkText(text, 800) 
      : [this.cleanTextForSpeech(text)]; // Single chunk = entire message
    
    console.log("[TTS] speak called", {
      requestedProvider: finalPrefs.provider,
      effectiveProvider,
      usage,
      shouldChunk,
      chunkCount: chunks.length,
      textLength: text.length,
    });

    try {
      if (!admin && effectiveProvider === "browser" && this.browserTtsService) {
        console.log("[TTS] Using browser TTS (non-admin user)");
        chunks.forEach(chunk => this.speakWithBrowser(chunk, finalPrefs));
      } else if (effectiveProvider === "openai" || effectiveProvider === "openai-hd") {
        console.log("[TTS] Using OpenAI TTS provider:", effectiveProvider);
        chunks.forEach(chunk => {
          this.speakWithOpenAI(chunk, { ...finalPrefs, provider: effectiveProvider }, usage);
        });
      } else if (effectiveProvider === "elevenlabs") {
        console.log("[TTS] Using ElevenLabs TTS provider");
        chunks.forEach(chunk => {
          this.speakWithElevenLabs(chunk, { ...finalPrefs, provider: "elevenlabs" }, usage);
        });
      } else {
        // Fallbacks
        if (this.browserTtsService) {
          console.warn("[TTS] Unsupported or unavailable provider, falling back to browser TTS", {
            effectiveProvider,
            admin,
          });
          chunks.forEach(chunk => this.speakWithBrowser(chunk, { ...finalPrefs, provider: "browser" }));
        } else {
          console.error("[TTS] No browser TTS available and provider unsupported:", effectiveProvider);
        }
      }
    } catch (error) {
      console.error("[TTS] Provider call threw, attempting fallback:", error);
      if (this.browserTtsService) {
        console.warn("[TTS] Fallback to browser TTS after error");
        chunks.forEach(chunk => this.speakWithBrowser(chunk, { ...finalPrefs, provider: "browser" }));
      }
    }
  }

  private speakWithBrowser(text: string, preferences: TTSPreferences) {
    if (!this.browserTtsService) {
      console.warn("[TTS] browserTtsService not initialized");
      return;
    }

    try {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:start"));
      }

      const voices = this.browserTtsService.getVoices();
      let selectedVoice: SpeechSynthesisVoice | undefined;

      if (preferences.voiceName) {
        selectedVoice = voices.find(v => v.name === preferences.voiceName);
      }
      if (!selectedVoice) {
        const genderKeywords: Record<VoiceGender, string[]> = {
          male: ["male", "david"],
          female: ["female", "samantha"],
          neutral: [],
        };
        const keywords = genderKeywords[preferences.voiceGender] || [];
        selectedVoice = voices.find(v =>
          keywords.some(keyword => v.name.toLowerCase().includes(keyword))
        );
      }

      console.log("[TTS] speakWithBrowser", {
        textPreview: text.slice(0, 80),
        voice: selectedVoice?.name,
        rate: preferences.speed,
        volume: preferences.volume,
      });

      this.browserTtsService.speak(text, {
        voiceName: selectedVoice?.name,
        rate: preferences.speed,
        pitch: preferences.pitch,
        volume: preferences.volume,
        onend: () => {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("tts:end"));
          }
        },
        onerror: () => {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("tts:end"));
          }
        },
      } as any);
    } catch (error) {
      console.error("[TTS] Error in speakWithBrowser:", error);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:end"));
      }
    }
  }

  private async speakWithOpenAI(text: string, preferences: TTSPreferences, usage: Usage) {
    this.audioQueue.push({ text, preferences, usage });
    if (!this.isPlaying) {
      this.playNextOpenAI().catch(e => console.error("Critical error in OpenAI loop:", e));
    }
  }

  private async speakWithElevenLabs(text: string, preferences: TTSPreferences, usage: Usage) {
    this.audioQueue.push({ text, preferences, usage });
    if (!this.isPlaying) {
      this.fetchElevenLabsVoices().catch(() => {});
      this.playNextElevenLabs().catch(e => console.error("Critical error in ElevenLabs loop:", e));
    }
  }

  private async playNextOpenAI(): Promise<void> {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:end"));
      }
      return;
    }

    this.isPlaying = true;
    const { text, preferences, usage } = this.audioQueue.shift()!;

    console.log("[TTS] 🎵 Playing OpenAI chunk:", {
      chunkPreview: text.substring(0, 50) + "...",
      chunkLength: text.length,
      remainingInQueue: this.audioQueue.length
    });

    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));

      const selectedVoice = this.getVoiceForUsage("openai", preferences, usage);
      const model = preferences.provider === "openai-hd" ? "tts-1-hd" : "tts-1";
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => {
        console.warn("[TTS] OpenAI TTS request timeout (20s), skipping chunk");
        controller.abort(new Error("TTS_TIMEOUT"));
      }, 20000);

      const response = await fetch("/api/openai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { "Authorization": `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text, voice: selectedVoice, model, speed: preferences.speed }),
        signal: controller.signal
      }).catch(err => {
        if (err.name === "AbortError" || err.message === "TTS_TIMEOUT") {
          throw new Error("TTS_TIMEOUT");
        }
        console.error("[TTS] OpenAI TTS fetch error:", err);
        throw err;
      }) as Response;

      window.clearTimeout(timeoutId);

      if (!response || !response.ok) {
        console.error("[TTS] Failed to generate OpenAI TTS audio, falling back to browser if available", {
          status: response?.status,
          statusText: response?.statusText
        });
        if (this.browserTtsService) {
          this.speakWithBrowser(text, { ...preferences, provider: "browser" });
        }
        this.isPlaying = false;
        return this.playNextOpenAI();
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      console.log("[TTS] 🔊 Starting audio playback for chunk:", {
        chunkPreview: text.substring(0, 50) + "...",
        queueLength: this.audioQueue.length,
        isFirstChunk: this.audioQueue.length === 0 && !this.isPlaying
      });

      this.currentAudio = new Audio(audioUrl);
      this.currentAudio.volume = preferences.volume || 1.0;

      this.currentAudio.onended = () => {
        console.log("[TTS] ✅ Chunk finished, moving to next");
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        setTimeout(() => {
          this.playNextOpenAI();
        }, 150);
      };

      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        console.error("[TTS] Error playing OpenAI TTS audio, skipping to next chunk");
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        this.isPlaying = false;
        this.playNextOpenAI();
      };

      await this.currentAudio.play().catch(err => {
        console.error("[TTS] Audio play error (OpenAI), skipping chunk:", err);
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        this.isPlaying = false;
        this.playNextOpenAI();
      });
    } catch (error: any) {
      if (error.message === "TTS_TIMEOUT" || error.name === "AbortError") {
        console.warn("[TTS] Chunk timed out, moving to next one immediately.");
      } else {
        console.error("[TTS] Error with OpenAI TTS:", error);
      }

      if (this.browserTtsService) {
        console.warn("[TTS] Falling back to browser TTS after OpenAI error");
        this.speakWithBrowser(text, { ...preferences, provider: "browser" });
      }

      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
      this.isPlaying = false;
      this.playNextOpenAI().catch(e => console.error("[TTS] Error processing next chunk:", e));
    }
  }

  private async playNextElevenLabs(): Promise<void> {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:end"));
      }
      return;
    }
    
    this.isPlaying = true;
    const { text, preferences, usage } = this.audioQueue.shift()!;
    
    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));
      
      const selectedVoiceId = this.getVoiceForUsage("elevenlabs", preferences, usage);
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      if (!token) throw new Error("No authentication token available");
      
      const lang = this.getCurrentAppLanguage();
      const model_id = lang === "en" ? "eleven_monolingual_v1" : "eleven_multilingual_v2";

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => {
        console.warn("[TTS] ElevenLabs TTS request timeout (20s), skipping chunk");
        // Pass explicit error object to avoid "aborted without reason"
        controller.abort(new Error("TTS_TIMEOUT"));
      }, 20000);
      
      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ text, voice_id: selectedVoiceId, model_id, stability: 0.5, similarity_boost: 0.75, lang, gender: preferences.voiceGender }),
        signal: controller.signal
      }).catch(err => {
        // Handle abort/timeout specifically
        if (err.name === 'AbortError' || err.message === 'TTS_TIMEOUT') {
          throw new Error("TTS_TIMEOUT");
        }
        console.error("[TTS] ElevenLabs TTS fetch error:", err);
        throw err;
      }) as Response;
      
      window.clearTimeout(timeoutId);
      
      if (!response || !response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Error generating ElevenLabs TTS audio, skipping chunk", {
          status: response?.status,
          statusText: response?.statusText,
          error: errorData
        });
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        this.isPlaying = false;
        return this.playNextElevenLabs();
      }
      
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      this.currentAudio = new Audio(audioUrl);
      this.currentAudio.volume = preferences.volume || 1.0;
      this.currentAudio.playbackRate = preferences.speed || 1.0;
      
      this.currentAudio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        setTimeout(() => {
          this.playNextElevenLabs();
        }, 150);
      };
      
      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        console.error("Error playing ElevenLabs TTS audio, skipping to next chunk");
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        this.isPlaying = false;
        this.playNextElevenLabs();
      };
      
      await this.currentAudio.play().catch(err => {
        console.error("[TTS] Audio play error (ElevenLabs), skipping chunk:", err);
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        this.isPlaying = false;
        this.playNextElevenLabs();
      });
    } catch (error: any) {
      // Graceful handling of timeouts
      if (error.message === "TTS_TIMEOUT" || error.name === "AbortError") {
        console.warn("[TTS] Chunk timed out, moving to next one immediately.");
      } else {
        console.error("Error with ElevenLabs TTS:", error);
      }

      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
      this.isPlaying = false;
      // Continue queue even on error
      this.playNextElevenLabs().catch(e => console.error("Error processing next chunk:", e));
    }
  }

  private getDefaultVoiceForGender(gender: VoiceGender): string {
    const defaults = { male: "echo", female: "nova", neutral: "alloy" };
    return defaults[gender];
  }

  private getDefaultElevenLabsVoiceForGender(gender: VoiceGender): string {
    const defaults = { male: "ErXwobaYiN019PkySvjV", female: "21m00Tcm4TlvDq8ikWAM", neutral: "yoZ06aMxZJJ28mfd3POQ" };
    return defaults[gender];
  }

  private getVoiceForUsage(provider: TTSProvider, preferences: TTSPreferences, usage: Usage): string {
    const general = preferences.voiceName;
    const meditation = preferences.meditationVoiceName;
    const affirmation = preferences.affirmationVoiceName;
    if (provider === "openai" || provider === "openai-hd") {
      const chosen = (usage === "meditation" ? meditation : usage === "affirmation" ? affirmation : general) || general || this.getDefaultVoiceForGender(preferences.voiceGender);
      return chosen;
    }
    if (provider === "elevenlabs") {
      const chosen = (usage === "meditation" ? meditation : usage === "affirmation" ? affirmation : general) || general || this.getDefaultElevenLabsVoiceForGender(preferences.voiceGender);
      return chosen;
    }
    return general || "";
  }

  getBrowserVoices(): SpeechSynthesisVoice[] {
    if (!this.browserTtsService) return [];
    return this.browserTtsService.getVoices();
  }

  /**
   * Enhanced speak method with SSML and language support
   */
  async speak(
    text: string, 
    preferences: TTSPreferences, 
    contentType: ContentType = "general"
  ): Promise<void> {
    const language = preferences.language || 'en';
    
    // Apply SSML enhancements
    const ssmlText = applySSML(text, contentType, language);
    
    // Get appropriate voice for language
    const voiceName = getVoiceForLanguage(preferences, language);
    
    // Update preferences with language-specific voice
    const enhancedPreferences = {
      ...preferences,
      voiceName,
      language
    };
    
    // Check cache first
    const cacheKey = `tts-${language}-${contentType}-${this.hashText(ssmlText)}`;
    const cached = await this.getCachedAudio(cacheKey);
    
    if (cached) {
      console.log("[HybridTTS] Using cached audio for", language, contentType);
      // Use playAudio method
      return this.playAudio(cached);
    }
    
    // Generate new audio with SSML
    try {
      const audioData = await this.generateAudio(ssmlText, enhancedPreferences, contentType);
      
      // Cache for future use
      await this.cacheAudio(cacheKey, audioData);
      
      return this.playAudio(audioData);
    } catch (error) {
      console.error("[HybridTTS] Error generating SSML audio:", error);
      // Fallback to standard speak if generate fails
      const usage: Usage = contentType === 'meditation' ? 'meditation' : contentType === 'affirmation' ? 'affirmation' : 'general';
      // For fallback, we strip SSML tags if possible or just pass original text
      // Here passing original text might be safer if SSML failed
      this.audioQueue.push({ text, preferences, usage });
      if (!this.isPlaying) {
        this.playNextOpenAI().catch(e => console.error("Critical error in OpenAI loop:", e));
      }
    }
  }

  /**
   * Generate audio blob from text using specified provider
   */
  async generateAudio(
    text: string,
    preferences: TTSPreferences,
    contentType: ContentType
  ): Promise<Blob> {
    const provider = preferences.provider;
    
    if (provider === 'browser') {
      throw new Error("Browser TTS does not support blob generation");
    }

    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (provider === 'openai' || provider === 'openai-hd') {
      const model = provider === "openai-hd" ? "tts-1-hd" : "tts-1";
      const voice = preferences.voiceName || "nova";
      
      const response = await fetch("/api/openai/tts", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json", 
          ...(token ? { "Authorization": `Bearer ${token}` } : {}) 
        },
        body: JSON.stringify({ 
          text, 
          voice, 
          model, 
          speed: preferences.speed 
        })
      });

      if (!response.ok) throw new Error("OpenAI TTS failed");
      return await response.blob();
    } 
    else if (provider === 'elevenlabs') {
      const voice_id = preferences.voiceName || "EXAVITQu4vr4xnSDxMaL";
      const lang = preferences.language || "en";
      const model_id = lang === "en" ? "eleven_monolingual_v1" : "eleven_multilingual_v2";
      
      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json", 
          "Authorization": `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          text, 
          voice_id, 
          model_id, 
          stability: preferences.stability || 0.5, 
          similarity_boost: preferences.similarity_boost || 0.75, 
          lang, 
          gender: preferences.voiceGender 
        })
      });

      if (!response.ok) throw new Error("ElevenLabs TTS failed");
      return await response.blob();
    }

    throw new Error("Unsupported provider for audio generation");
  }

  /**
   * Play a blob of audio
   */
  async playAudio(audioData: Blob): Promise<void> {
    return new Promise((resolve, reject) => {
      const audioUrl = URL.createObjectURL(audioData);
      
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio = null;
      }

      this.currentAudio = new Audio(audioUrl);
      this.isPlaying = true;
      
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:start"));
      }

      this.currentAudio.onended = () => {
        this.isPlaying = false;
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("tts:end"));
        }
        resolve();
      };

      this.currentAudio.onerror = (e) => {
        this.isPlaying = false;
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("tts:end"));
        }
        reject(e);
      };

      this.currentAudio.play().catch(reject);
    });
  }

  private hashText(text: string): string {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash | 0; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * NEW: Cache management
   */
  private async getCachedAudio(key: string): Promise<Blob | null> {
    try {
      if (typeof window === 'undefined' || !('caches' in window)) return null;
      
      const cache = await caches.open('tts-audio-cache');
      const response = await cache.match(key);
      
      if (response) {
        return await response.blob();
      }
    } catch (error) {
      console.warn("[HybridTTS] Cache retrieval failed:", error);
    }
    return null;
  }

  private async cacheAudio(key: string, audioData: Blob): Promise<void> {
    try {
      if (typeof window === 'undefined' || !('caches' in window)) return;
      
      const cache = await caches.open('tts-audio-cache');
      const response = new Response(audioData);
      await cache.put(key, response);
      
      console.log("[HybridTTS] Cached audio:", key);
    } catch (error) {
      console.warn("[HybridTTS] Cache storage failed:", error);
    }
  }
}

export const hybridTtsService = new HybridTTSService();
