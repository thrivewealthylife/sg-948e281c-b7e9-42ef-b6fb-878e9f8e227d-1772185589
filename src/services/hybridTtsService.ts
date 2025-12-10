import { supabase } from "@/integrations/supabase/client";
import { isAdminRole, isHardcodedAdmin } from "@/lib/admin-whitelist";
import { ttsTextReshaper, TTSMode } from './ttsTextReshaper';
import { voiceConfigService } from './voiceConfigService';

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
  provider: TTSProvider;
  voiceGender?: VoiceGender;
  voiceName?: string;
  speed?: number;
  pitch?: number;
  volume?: number;
  language?: 'en' | 'fr' | 'es' | 'ar';
  // Extended properties
  stability?: number;
  similarity_boost?: number;
  meditationVoiceName?: string;
  affirmationVoiceName?: string;
}

export type ContentType = "general" | "meditation" | "affirmation" | "breathing" | "visualization";

// SSML Templates per Language
interface SSMLTemplates {
  pauseShort: string;
  pauseMedium: string;
  pauseLong: string;
  pauseBreath: string;
  emphasis: (text: string) => string;
  slow: (text: string) => string;
  calm: (text: string) => string;
}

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

// Language-specific voice mapping
const VOICE_MAPPING: Record<string, Record<string, Record<string, string>>> = {
  openai: {
    en: { male: "onyx", female: "nova", neutral: "alloy" },
    fr: { male: "onyx", female: "nova", neutral: "alloy" },
    es: { male: "onyx", female: "nova", neutral: "alloy" },
    ar: { male: "onyx", female: "nova", neutral: "alloy" }
  },
  "openai-hd": {
    en: { male: "onyx", female: "nova", neutral: "alloy" },
    fr: { male: "onyx", female: "nova", neutral: "alloy" },
    es: { male: "onyx", female: "nova", neutral: "alloy" },
    ar: { male: "onyx", female: "nova", neutral: "alloy" }
  },
  elevenlabs: {
    en: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL", neutral: "yoZ06aMxZJJ28mfd3POQ" },
    fr: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL", neutral: "yoZ06aMxZJJ28mfd3POQ" },
    es: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL", neutral: "yoZ06aMxZJJ28mfd3POQ" },
    ar: { male: "pNInz6obpgDQGcFmaJgB", female: "EXAVITQu4vr4xnSDxMaL", neutral: "yoZ06aMxZJJ28mfd3POQ" }
  },
  browser: {
    en: { male: "Google US English", female: "Google US English", neutral: "Google US English" },
    fr: { male: "Google Français", female: "Google Français", neutral: "Google Français" },
    es: { male: "Google Español", female: "Google Español", neutral: "Google Español" },
    ar: { male: "Google العربية", female: "Google العربية", neutral: "Google العربية" }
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
  
  if (contentType === 'meditation' || contentType === 'breathing') {
    enhancedText = templates.calm(enhancedText);
    enhancedText = enhancedText.replace(/\.\s+/g, `.${templates.pauseBreath} `);
    enhancedText = enhancedText.replace(/,\s+/g, `,${templates.pauseMedium} `);
  } else if (contentType === 'affirmation') {
    enhancedText = enhancedText.replace(
      /\b(I am|I have|I create|I deserve|Je suis|J'ai|Je crée|Je mérite|Soy|Tengo|Creo|Merezco|أنا)\b/gi,
      (match) => templates.emphasis(match)
    );
    enhancedText = enhancedText.replace(/\.\s+/g, `.${templates.pauseShort} `);
  } else if (contentType === 'visualization') {
    enhancedText = templates.slow(enhancedText);
    enhancedText = enhancedText.replace(/\.\s+/g, `.${templates.pauseMedium} `);
  }
  
  return `<speak>${enhancedText}</speak>`;
}

/**
 * Get optimal voice for language and preferences
 */
function getVoiceForLanguage(
  preferences: TTSPreferences,
  language: 'en' | 'fr' | 'es' | 'ar'
): string {
  const provider = preferences.provider;
  const gender = preferences.voiceGender || 'female';
  
  if (preferences.voiceName) {
    return preferences.voiceName;
  }
  
  try {
    // Safe access with fallbacks
    const providerMap = VOICE_MAPPING[provider] || VOICE_MAPPING['openai'];
    const langMap = providerMap[language] || providerMap['en'];
    return langMap[gender] || langMap['female'];
  } catch (e) {
    console.warn("Voice mapping error, falling back to default:", e);
    return "nova"; // Safe default
  }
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
  private audioQueue: Array<{ text: string; preferences: TTSPreferences; usage: Usage; contextSettings?: any }> = [];
  private isPlaying = false;
  private elevenVoicesCache: ElevenLabsVoice[] | null = null;
  private elevenVoicesFetchedAt: number = 0;

  public isSpeaking(): boolean {
    return this.isPlaying || (this.browserTtsService ? window.speechSynthesis.speaking : false);
  }

  private async isCurrentUserAdmin(): Promise<boolean> {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user) return false;
      const email = data.user.email || "";
      const role = (data.user.user_metadata as any)?.role || "";
      return isHardcodedAdmin(email) || isAdminRole(role);
    } catch (e) {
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

  private chunkText(text: string, maxChunkLength: number = 800): string[] {
    const cleanedText = this.cleanTextForSpeech(text);
    if (cleanedText.length <= maxChunkLength) return [cleanedText];
    
    const sentenceRegex = /[^.!?]+[.!?]+/g;
    const sentences = cleanedText.match(sentenceRegex) || [cleanedText];
    const chunks: string[] = [];
    let currentChunk = "";
    
    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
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
    
    if (currentChunk.trim()) chunks.push(currentChunk.trim());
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
      if (!resp.ok) throw new Error(`Failed to load ElevenLabs voices: ${resp.status}`);
      const json = await resp.json();
      const voices = Array.isArray(json?.voices) ? (json.voices as ElevenLabsVoice[]) : [];
      if (voices.length > 0) {
        this.elevenVoicesCache = voices;
        this.elevenVoicesFetchedAt = now;
        return voices;
      }
      return ELEVENLABS_VOICES;
    } catch (e) {
      console.error("[TTS] Using fallback ElevenLabs voices due to fetch error:", e);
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
    const isAdmin = isHardcodedAdmin(email) || isAdminRole(normalizedRole);

    if (isAdmin) return true;
    if (tier === "free") return provider === "browser";
    if (tier === "member" || tier === "basic") return provider === "browser" || provider === "openai" || provider === "openai-hd";
    if (tier === "premium" || tier === "vip") return true;
    return provider === "browser";
  }

  stop() {
    if (this.browserTtsService) this.browserTtsService.stop();
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio.src = "";
      this.currentAudio = null;
    }
    this.audioQueue = [];
    this.isPlaying = false;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("tts:end"));
    }
  }

  // 🎯 NEW: Map ContentType to TTSMode for text reshaping
  private mapContentTypeToTTSMode(contentType: ContentType): TTSMode {
    switch (contentType) {
      case 'meditation':
      case 'breathing':
      case 'visualization':
        return 'meditation';
      case 'affirmation':
        return 'coaching';
      case 'general':
      default:
        return 'conversation';
    }
  }

  // Enhanced speak method with text reshaping and context settings
  async speak(text: string, preferences: TTSPreferences | null, contentType: ContentType = "general"): Promise<void> {
    if (!this.isSupported() || !text.trim()) return;
    await this.initialize();

    const finalPrefs: TTSPreferences = preferences || { provider: "browser", voiceGender: "female", speed: 1.0 };
    if (!finalPrefs.voiceGender) finalPrefs.voiceGender = "female";
    if (!finalPrefs.speed) finalPrefs.speed = 1.0;
    if (finalPrefs.volume === undefined) finalPrefs.volume = 1.0;

    const language = finalPrefs.language || 'en';
    
    // 🎯 NEW: Load context settings based on content type
    const contextMode = this.mapContentTypeToTTSMode(contentType);
    const contextSettings = await voiceConfigService.getContextSettings(contextMode);
    
    console.log(`[HybridTTS] Content type: ${contentType} → Mode: ${contextMode}`);
    console.log(`[HybridTTS] Context settings loaded:`, {
      stability: contextSettings.stability,
      style: contextSettings.style,
      speed: contextSettings.speed,
      use_speaker_boost: contextSettings.use_speaker_boost
    });
    
    // 🎯 NEW: Reshape text based on mode
    const reshaped = ttsTextReshaper.reshape(text, { 
      mode: contextMode,
      language 
    });
    
    console.log(`[HybridTTS] Text reshaped:`, {
      originalLength: reshaped.originalLength,
      reshapedLength: reshaped.reshapedLength,
      transformations: reshaped.transformations
    });
    
    // Use reshaped text for TTS
    const ttsText = reshaped.text;
    
    // Check cache first (using reshaped text hash)
    const rawTextHash = this.hashText(ttsText + contentType + language);
    const cacheKey = `tts-${language}-${contentType}-${rawTextHash}`;
    const cached = await this.getCachedAudio(cacheKey);
    
    if (cached) {
      console.log("[HybridTTS] Using cached audio");
      return this.playAudio(cached);
    }

    const admin = await this.isCurrentUserAdmin();
    let effectiveProvider = finalPrefs.provider;
    if (admin && effectiveProvider === "browser") effectiveProvider = "openai";

    const shouldChunk = contentType === "general"; // Only chunk general chat
    const chunks = shouldChunk ? this.chunkText(ttsText, 800) : [this.cleanTextForSpeech(ttsText)];

    try {
      if (!admin && effectiveProvider === "browser" && this.browserTtsService) {
        chunks.forEach(chunk => this.speakWithBrowser(chunk, finalPrefs));
      } else if (effectiveProvider === "openai" || effectiveProvider === "openai-hd" || effectiveProvider === "elevenlabs") {
        const voiceName = getVoiceForLanguage(finalPrefs, language);
        const enhancedPrefs = { 
          ...finalPrefs, 
          voiceName, 
          language, 
          provider: effectiveProvider,
          // 🎯 NEW: Merge context settings into preferences
          stability: contextSettings.stability,
          similarity_boost: contextSettings.similarity_boost,
          style: contextSettings.style,
          speed: contextSettings.speed,
          use_speaker_boost: contextSettings.use_speaker_boost
        };
        
        // For non-chunked content (meditation), try generating full audio first
        if (!shouldChunk) {
           try {
             const audioBlob = await this.generateAudio(ttsText, enhancedPrefs, contentType, contextSettings);
             await this.cacheAudio(cacheKey, audioBlob);
             return this.playAudio(audioBlob);
           } catch (e) {
             console.warn("Audio generation failed, falling back to chunked", e);
           }
        }

        chunks.forEach(chunk => {
          if (effectiveProvider === "elevenlabs") {
            this.speakWithElevenLabs(chunk, enhancedPrefs, contentType === "general" ? "general" : "meditation", contextSettings);
          } else {
            this.speakWithOpenAI(chunk, enhancedPrefs, contentType === "general" ? "general" : "meditation");
          }
        });
      } else {
        if (this.browserTtsService) {
          chunks.forEach(chunk => this.speakWithBrowser(chunk, { ...finalPrefs, provider: "browser" }));
        }
      }
    } catch (error) {
      console.error("[TTS] Error:", error);
      if (this.browserTtsService) {
        chunks.forEach(chunk => this.speakWithBrowser(chunk, { ...finalPrefs, provider: "browser" }));
      }
    }
  }

  async generateAudio(text: string, preferences: TTSPreferences, contentType: ContentType, contextSettings?: any): Promise<Blob> {
    const provider = preferences.provider;
    if (provider === 'browser') throw new Error("Browser TTS does not support blob generation");

    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (provider === 'openai' || provider === 'openai-hd') {
      const model = provider === "openai-hd" ? "tts-1-hd" : "tts-1";
      const voice = preferences.voiceName || "nova";
      const response = await fetch("/api/openai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { "Authorization": `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text, voice, model, speed: contextSettings?.speed || preferences.speed })
      });
      if (!response.ok) throw new Error("OpenAI TTS failed");
      return await response.blob();
    } 
    else if (provider === 'elevenlabs') {
      const voice_id = preferences.voiceName || "EXAVITQu4vr4xnSDxMaL";
      const lang = preferences.language || "en";
      const model_id = lang === "en" ? "eleven_monolingual_v1" : "eleven_multilingual_v2";
      
      // 🎯 NEW: Use context settings if provided
      const stability = contextSettings?.stability ?? preferences.stability ?? 0.5;
      const similarity_boost = contextSettings?.similarity_boost ?? preferences.similarity_boost ?? 0.75;
      const style = contextSettings?.style ?? 0.0;
      const use_speaker_boost = contextSettings?.use_speaker_boost ?? true;
      
      console.log(`[HybridTTS] Generating ElevenLabs audio with settings:`, {
        voice_id,
        model_id,
        stability,
        similarity_boost,
        style,
        use_speaker_boost
      });
      
      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ 
          text, 
          voice_id, 
          model_id, 
          stability,
          similarity_boost,
          style,
          use_speaker_boost,
          lang, 
          gender: preferences.voiceGender 
        })
      });
      if (!response.ok) throw new Error("ElevenLabs TTS failed");
      return await response.blob();
    }
    throw new Error("Unsupported provider");
  }

  async playAudio(audioData: Blob): Promise<void> {
    return new Promise((resolve, reject) => {
      const audioUrl = URL.createObjectURL(audioData);
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio = null;
      }
      this.currentAudio = new Audio(audioUrl);
      this.isPlaying = true;
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));

      this.currentAudio.onended = () => {
        this.isPlaying = false;
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        resolve();
      };
      this.currentAudio.onerror = (e) => {
        this.isPlaying = false;
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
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
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  private async getCachedAudio(key: string): Promise<Blob | null> {
    try {
      if (typeof window === 'undefined' || !('caches' in window)) return null;
      const cache = await caches.open('tts-audio-cache');
      const response = await cache.match(key);
      if (response) return await response.blob();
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
    } catch (error) {
      console.warn("[HybridTTS] Cache storage failed:", error);
    }
  }

  private speakWithBrowser(text: string, preferences: TTSPreferences) {
    if (!this.browserTtsService) return;
    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));
      const voices = this.browserTtsService.getVoices();
      let selectedVoice = voices.find(v => v.name === preferences.voiceName);
      
      if (!selectedVoice && preferences.voiceGender) {
        const genderKeywords: Record<VoiceGender, string[]> = {
          male: ["male", "david"],
          female: ["female", "samantha"],
          neutral: [],
        };
        const keywords = genderKeywords[preferences.voiceGender] || [];
        selectedVoice = voices.find(v => keywords.some(keyword => v.name.toLowerCase().includes(keyword)));
      }

      this.browserTtsService.speak(text, {
        voiceName: selectedVoice?.name,
        rate: preferences.speed,
        pitch: preferences.pitch,
        volume: preferences.volume,
        onend: () => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end")); },
        onerror: () => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end")); },
      } as any);
    } catch (error) {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
    }
  }

  private async speakWithOpenAI(text: string, preferences: TTSPreferences, usage: Usage) {
    this.audioQueue.push({ text, preferences, usage });
    if (!this.isPlaying) this.playNextOpenAI();
  }

  private async speakWithElevenLabs(text: string, preferences: TTSPreferences, usage: Usage, contextSettings?: any) {
    this.audioQueue.push({ text, preferences, usage, contextSettings });
    if (!this.isPlaying) {
      this.fetchElevenLabsVoices().catch(() => {});
      this.playNextElevenLabs();
    }
  }

  private async playNextOpenAI(): Promise<void> {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
      return;
    }
    this.isPlaying = true;
    const { text, preferences, usage } = this.audioQueue.shift()!;
    const voiceName = getVoiceForLanguage(preferences, preferences.language || 'en');
    const updatedPrefs = { ...preferences, voiceName }; // Ensure we use language-specific voice

    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));
      // For queue playback, generate on the fly without caching for now (or add caching here too)
      // To keep it simple, using existing endpoint call
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const model = updatedPrefs.provider === "openai-hd" ? "tts-1-hd" : "tts-1";
      
      const response = await fetch("/api/openai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { "Authorization": `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text, voice: updatedPrefs.voiceName || "nova", model, speed: updatedPrefs.speed })
      });

      if (!response.ok) throw new Error("OpenAI failed");
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      this.currentAudio = new Audio(audioUrl);
      this.currentAudio.volume = updatedPrefs.volume || 1.0;
      this.currentAudio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        setTimeout(() => this.playNextOpenAI(), 150);
      };
      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        this.isPlaying = false;
        this.playNextOpenAI();
      };
      await this.currentAudio.play();
    } catch (error) {
      this.isPlaying = false;
      this.playNextOpenAI();
    }
  }

  private async playNextElevenLabs(): Promise<void> {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
      return;
    }
    this.isPlaying = true;
    const { text, preferences, usage, contextSettings } = this.audioQueue.shift()!;
    const voiceName = getVoiceForLanguage(preferences, preferences.language || 'en');
    const updatedPrefs = { ...preferences, voiceName };

    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const lang = this.getCurrentAppLanguage();
      const model_id = lang === "en" ? "eleven_monolingual_v1" : "eleven_multilingual_v2";
      
      // 🎯 NEW: Use context settings if provided, otherwise fallback to defaults
      const stability = contextSettings?.stability ?? updatedPrefs.stability ?? 0.5;
      const similarity_boost = contextSettings?.similarity_boost ?? updatedPrefs.similarity_boost ?? 0.75;
      const style = contextSettings?.style ?? 0.0;
      const use_speaker_boost = contextSettings?.use_speaker_boost ?? true;
      
      console.log(`[HybridTTS] Queue playback with settings:`, {
        voice_id: updatedPrefs.voiceName,
        stability,
        similarity_boost,
        style,
        use_speaker_boost
      });
      
      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ 
          text, 
          voice_id: updatedPrefs.voiceName, 
          model_id, 
          stability,
          similarity_boost,
          style,
          use_speaker_boost,
          lang, 
          gender: updatedPrefs.voiceGender 
        })
      });

      if (!response.ok) throw new Error("ElevenLabs failed");
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      this.currentAudio = new Audio(audioUrl);
      this.currentAudio.volume = updatedPrefs.volume || 1.0;
      this.currentAudio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        setTimeout(() => this.playNextElevenLabs(), 150);
      };
      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        this.isPlaying = false;
        this.playNextElevenLabs();
      };
      await this.currentAudio.play();
    } catch (error) {
      this.isPlaying = false;
      this.playNextElevenLabs();
    }
  }
}

export const hybridTtsService = new HybridTTSService();