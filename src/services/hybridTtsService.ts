
import { supabase } from "@/integrations/supabase/client";

// Define Json type locally to fix compilation error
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
  voiceGender: VoiceGender;
  voiceName?: string;
  meditationVoiceName?: string;
  affirmationVoiceName?: string;
  speed: number;
  pitch?: number;
  volume?: number;
}

export interface TTSOptions {
  provider?: TTSProvider;
  voiceId?: string;
  modelId?: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;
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
  { id: "yoZ06aMxZJJ28mfd3POQ", name: "Sam", gender: "male", description: "Dynamic, versatile male voice", accent: "American", age: "Young", useCase: "General" },
  { id: "CYw3kZ02Hs0563khs1Fj", name: "Dave", gender: "male", description: "Conversational British voice", accent: "British", age: "Young", useCase: "General" },
  { id: "N2lVS1w4EtoT3dr4eOWO", name: "Callum", gender: "male", description: "Smooth, deep British voice", accent: "British", age: "Middle-aged", useCase: "Video Games" },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam", gender: "male", description: "Neutral, articulate voice", accent: "American", age: "Young", useCase: "Narration" },
  { id: "pqHfZKP75CvOlQylNhV4", name: "Bill", gender: "male", description: "Trustworthy, warm voice", accent: "American", age: "Middle-aged", useCase: "Documentary" },
  { id: "nPczCjzI2devNBz1zQrb", name: "Brian", gender: "male", description: "Conversational American voice", accent: "American", age: "Middle-aged", useCase: "General" },
  { id: "5Q0t7uMcjvnagumLfvZi", name: "Callum (V2)", gender: "male", description: "Transatlantic voice", accent: "Transatlantic", age: "Middle-aged", useCase: "Characters" },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", gender: "male", description: "Casual, natural Australian", accent: "Australian", age: "Middle-aged", useCase: "Conversational" },
  { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte", gender: "female", description: "Seductive, confident voice", accent: "Swedish", age: "Middle-aged", useCase: "Characters" },
  { id: "iP95p4xoKVk53GoZ742B", name: "Chris", gender: "male", description: "Casual, American voice", accent: "American", age: "Middle-aged", useCase: "Conversational" },
  { id: "onwK4e9ZLuTAKqWW03F9", name: "Daniel", gender: "male", description: "Deep, authoritative British", accent: "British", age: "Middle-aged", useCase: "News" },
  { id: "cjVigY5qzO86Huf0OWal", name: "Eric", gender: "male", description: "Friendly, conversational", accent: "American", age: "Middle-aged", useCase: "General" },
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", gender: "male", description: "Warm, mature British", accent: "British", age: "Senior", useCase: "Narration" },
  { id: "cgSgspJ2msm6clMCkdW9", name: "Jessica", gender: "female", description: "Expressive American voice", accent: "American", age: "Young", useCase: "Expressive" },
  { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura", gender: "female", description: "Upbeat, friendly voice", accent: "American", age: "Young", useCase: "Social Media" },
  { id: "jsCqWAovK2LkecY7zXl4", name: "Freya", gender: "female", description: "Expressive, young voice", accent: "American", age: "Young", useCase: "Characters" },
  { id: "XrExE9yKIg1WjnnlVkGX", name: "Matilda", gender: "female", description: "Warm, British voice", accent: "British", age: "Middle-aged", useCase: "Audiobook" }
];

class HybridTTSService {
  private browserTtsService: typeof import("./ttsService").ttsService | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private audioQueue: Array<{ text: string; preferences: TTSPreferences; usage: Usage }> = [];
  private isPlaying = false;

  // ElevenLabs dynamic voices cache
  private elevenVoicesCache: ElevenLabsVoice[] | null = null;
  private elevenVoicesFetchedAt = 0;

  /**
   * Clean text for natural speech by removing markdown and visual formatting
   * This makes TTS output sound human-like instead of reading symbols
   */
  private cleanTextForSpeech(text: string): string {
    let cleaned = text;

    // Remove markdown bold/italic markers (**text**, *text*, __text__, _text_)
    cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, "$1");
    cleaned = cleaned.replace(/\*([^*]+)\*/g, "$1");
    cleaned = cleaned.replace(/__([^_]+)__/g, "$1");
    cleaned = cleaned.replace(/_([^_]+)_/g, "$1");

    // Remove markdown headers (# ## ### etc.)
    cleaned = cleaned.replace(/^#{1,6}\s+/gm, "");

    // Remove markdown lists markers (- * + at start of line)
    cleaned = cleaned.replace(/^[\-\*\+]\s+/gm, "");

    // Remove numbered list markers (1. 2. 3. etc.)
    cleaned = cleaned.replace(/^\d+\.\s+/gm, "");

    // Replace ellipsis (...) with a comma for natural pause
    cleaned = cleaned.replace(/\.{3,}/g, ", ");

    // Remove extra dots (.. but not .)
    cleaned = cleaned.replace(/\.{2}/g, ".");

    // Remove multiple dashes (-- or ---) 
    cleaned = cleaned.replace(/\-{2,}/g, " ");

    // Remove brackets and parentheses with stage directions like [pause], (breathe), etc.
    cleaned = cleaned.replace(/\[(.*?)\]/g, "");
    cleaned = cleaned.replace(/\((.*?)\)/g, "");

    // Remove timestamps or markers like [00:30] or (2 minutes)
    cleaned = cleaned.replace(/\[\d+:\d+\]/g, "");

    // Clean up quotation marks (keep the content, remove excess quotes)
    cleaned = cleaned.replace(/"{2,}/g, "\"");
    cleaned = cleaned.replace(/'{2,}/g, "'");

    // Remove URLs
    cleaned = cleaned.replace(/https?:\/\/[^\s]+/g, "");

    // Replace multiple spaces with single space
    cleaned = cleaned.replace(/\s{2,}/g, " ");

    // Remove leading/trailing whitespace
    cleaned = cleaned.trim();

    // Replace multiple line breaks with single line break
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n");

    return cleaned;
  }

  /**
   * Split long text into sentence-based chunks for better TTS handling
   * Prevents voice cutting and ensures smooth playback
   */
  private chunkText(text: string, maxChunkLength: number = 200): string[] {
    // CRITICAL: Clean text BEFORE chunking
    const cleanedText = this.cleanTextForSpeech(text);

    // If text is short enough, return as-is
    if (cleanedText.length <= maxChunkLength) {
      return [cleanedText];
    }

    // Split by sentence boundaries (. ! ?) while preserving the punctuation
    const sentenceRegex = /[^.!?]+[.!?]+/g;
    const sentences = cleanedText.match(sentenceRegex) || [cleanedText];
    
    const chunks: string[] = [];
    let currentChunk = "";

    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      
      // If adding this sentence would exceed max length, save current chunk and start new one
      if (currentChunk.length + trimmedSentence.length > maxChunkLength && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = trimmedSentence;
      } else {
        // Add sentence to current chunk
        currentChunk += (currentChunk ? " " : "") + trimmedSentence;
      }
    }

    // Add the last chunk if it exists
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    // If we ended up with no chunks (shouldn't happen), return original text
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

  // Fetch and cache ElevenLabs voices from API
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
      const resp = await fetch(url, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (!resp.ok) {
        throw new Error("Failed to load ElevenLabs voices");
      }

      const json = await resp.json();
      const voices = Array.isArray(json?.voices) ? (json.voices as ElevenLabsVoice[]) : [];
      if (voices.length > 0) {
        this.elevenVoicesCache = voices;
        this.elevenVoicesFetchedAt = now;
        return voices;
      }

      // Fallback to curated list if API returned none
      this.elevenVoicesCache = ELEVENLABS_VOICES;
      this.elevenVoicesFetchedAt = now;
      return ELEVENLABS_VOICES;
    } catch (e) {
      console.warn("Using fallback ElevenLabs voices due to fetch error:", e);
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
    // Prefer dynamic cache; fallback to curated
    return this.elevenVoicesCache && this.elevenVoicesCache.length > 0
      ? this.elevenVoicesCache
      : ELEVENLABS_VOICES;
  }

  getElevenLabsVoicesByGender(gender: VoiceGender): ElevenLabsVoice[] {
    const list = this.getElevenLabsVoices();
    if (gender === "neutral") return list;
    return list.filter(v => v.gender === gender || v.gender === "neutral");
  }

  async getUserTTSPreferences(userId: string): Promise<TTSPreferences | null> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("tts_preferences")
        .eq("id", userId)
        .single();

      if (error) throw error;
      
      const prefs = data?.tts_preferences;
      if (prefs && typeof prefs === 'object' && !Array.isArray(prefs)) {
        // Basic type guard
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
      const { error } = await supabase
        .from("profiles")
        .update({ tts_preferences: preferences as unknown as Json })
        .eq("id", userId);

      if (error) throw error;
    } catch (error) {
      console.error("Error updating TTS preferences:", error);
      throw error;
    }
  }

  async canUseProvider(provider: TTSProvider, userTier: string): Promise<boolean> {
    // Free tier: browser only
    if (userTier === "free") return provider === "browser";
    
    // Premium tier: browser + openai standard
    if (userTier === "premium") return provider === "browser" || provider === "openai" || provider === "elevenlabs";
    
    // VIP tier: all providers
    if (userTier === "vip") return true;
    
    return false;
  }

  stop() {
    // Stop browser TTS
    if (this.browserTtsService) {
      this.browserTtsService.stop();
    }
    
    // Stop OpenAI audio playback
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    
    // Clear queue
    this.audioQueue = [];
    this.isPlaying = false;
  }
  
  private getPreferredProvider(): TTSProvider {
    // This is a placeholder. In a real app, you'd get this from user preferences.
    return "browser";
  }

  private getDefaultVoice(provider: TTSProvider): string {
    if (provider === 'elevenlabs') {
        return this.getDefaultElevenLabsVoiceForGender('female');
    }
    return this.getDefaultVoiceForGender('female');
  }

  private async generateAudioUrl(text: string, options: Required<TTSOptions>): Promise<string> {
    const { provider, voiceId, modelId, ...restOptions } = options;

    let apiUrl = "";
    let body: any = {};
    const headers: any = { "Content-Type": "application/json" };

    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if(token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    if (provider === 'openai' || provider === 'openai-hd') {
        apiUrl = "/api/openai/tts";
        body = {
            text,
            voice: voiceId,
            model: provider === 'openai-hd' ? 'tts-1-hd' : 'tts-1',
        };
    } else if (provider === 'elevenlabs') {
        apiUrl = "/api/elevenlabs/tts";
        body = {
            text,
            voice_id: voiceId,
            model_id: modelId,
            voice_settings: {
                stability: restOptions.stability,
                similarity_boost: restOptions.similarityBoost,
                style: restOptions.style,
                use_speaker_boost: restOptions.useSpeakerBoost,
            }
        };
    } else {
        throw new Error(`Unsupported TTS provider: ${provider}`);
    }

    const response = await fetch(apiUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Failed to generate audio from ${provider}: ${errorData.error || response.statusText}`);
    }

    const audioBlob = await response.blob();
    return URL.createObjectURL(audioBlob);
  }

  async speak(text: string, options: TTSOptions = {}): Promise<void> {
    const finalOptions: Required<TTSOptions> = {
      provider: options.provider || this.getPreferredProvider(),
      voiceId: options.voiceId || this.getDefaultVoice(options.provider || this.getPreferredProvider()),
      modelId: options.modelId || "eleven_turbo_v2_5",
      stability: options.stability ?? 0.5,
      similarityBoost: options.similarityBoost ?? 0.75,
      style: options.style ?? 0.0,
      useSpeakerBoost: options.useSpeakerBoost ?? true,
    };

    if (!text?.trim()) {
      console.warn("[HybridTTS] Empty text provided");
      return;
    }

    try {
      // Dispatch TTS start event
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:start"));
      }

      const audioUrl = await this.generateAudioUrl(text, finalOptions);
      await this.playAudio(audioUrl);
      
      // Dispatch TTS end event after audio finishes
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:end"));
      }
    } catch (error) {
      console.error("[HybridTTS] Speak error:", error);
      // Ensure TTS end event is dispatched even on error
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tts:end"));
      }
      throw error;
    }
  }

  async playAudio(audioUrl: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const audio = new Audio(audioUrl);
      
      audio.onended = () => {
        resolve();
      };
      
      audio.onerror = (error) => {
        console.error("[HybridTTS] Audio playback error:", error);
        reject(new Error("Audio playback failed"));
      };
      
      audio.play().catch((error) => {
        console.error("[HybridTTS] Audio play() error:", error);
        reject(error);
      });
    });
  }

  private speakWithBrowser(text: string, preferences: TTSPreferences) {
    if (!this.browserTtsService) return;

    const voices = this.browserTtsService.getVoices();
    let selectedVoice: SpeechSynthesisVoice | undefined;

    if (preferences.voiceName) {
      selectedVoice = voices.find(v => v.name === preferences.voiceName);
    }

    if (!selectedVoice) {
      const genderKeywords = {
        male: ["male", "david", "james", "alex", "daniel"],
        female: ["female", "samantha", "karen", "victoria", "susan"],
        neutral: []
      };

      const keywords = genderKeywords[preferences.voiceGender];
      selectedVoice = voices.find(v => 
        keywords.some(keyword => v.name.toLowerCase().includes(keyword))
      );
    }

    this.browserTtsService.speak(text, {
      voiceName: selectedVoice?.name,
      rate: preferences.speed,
      pitch: preferences.pitch,
      volume: preferences.volume
    });
  }

  private async speakWithOpenAI(text: string, preferences: TTSPreferences, usage: Usage) {
    this.audioQueue.push({ text, preferences, usage });
    if (!this.isPlaying) {
      this.playNextOpenAI();
    }
  }

  private async speakWithElevenLabs(text: string, preferences: TTSPreferences, usage: Usage) {
    this.audioQueue.push({ text, preferences, usage });
    if (!this.isPlaying) {
      // Ensure voices are prefetched to improve UX if user changes voice mid-queue
      this.fetchElevenLabsVoices().catch(() => {});
      this.playNextElevenLabs();
    }
  }

  private async playNextOpenAI() {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      return;
    }

    this.isPlaying = true;
    const { text, preferences, usage } = this.audioQueue.shift()!;

    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));
      
      const selectedVoice = this.getVoiceForUsage("openai", preferences, usage);
      const model = preferences.provider === "openai-hd" ? "tts-1-hd" : "tts-1";

      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const response = await fetch("/api/openai/tts", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          text,
          voice: selectedVoice,
          model,
          speed: preferences.speed
        })
      });

      if (!response.ok) {
        throw new Error("Failed to generate TTS audio");
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      this.currentAudio = new Audio(audioUrl);
      this.currentAudio.volume = preferences.volume || 1.0;

      this.currentAudio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        this.playNextOpenAI();
      };

      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        console.error("Error playing OpenAI TTS audio");
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        this.playNextOpenAI();
      };

      await this.currentAudio.play();
    } catch (error) {
      console.error("Error with OpenAI TTS:", error);
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
      this.playNextOpenAI();
    }
  }

  private async playNextElevenLabs() {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      return;
    }

    this.isPlaying = true;
    const { text, preferences, usage } = this.audioQueue.shift()!;

    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:start"));

      const selectedVoiceId = this.getVoiceForUsage("elevenlabs", preferences, usage);

      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        throw new Error("No authentication token available");
      }

      const lang = this.getCurrentAppLanguage();
      const model_id = lang === "en" ? "eleven_monolingual_v1" : "eleven_multilingual_v2";

      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          text,
          voice_id: selectedVoiceId,
          model_id,
          stability: 0.5,
          similarity_boost: 0.75,
          lang,
          gender: preferences.voiceGender
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to generate ElevenLabs TTS audio");
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      this.currentAudio = new Audio(audioUrl);
      this.currentAudio.volume = preferences.volume || 1.0;
      this.currentAudio.playbackRate = preferences.speed || 1.0;

      this.currentAudio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        this.playNextElevenLabs();
      };

      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        console.error("Error playing ElevenLabs TTS audio");
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
        this.playNextElevenLabs();
      };

      await this.currentAudio.play();
    } catch (error) {
      console.error("Error with ElevenLabs TTS:", error);
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
      this.playNextElevenLabs();
    }
  }

  private getDefaultVoiceForGender(gender: VoiceGender): string {
    const defaults = {
      male: "echo",
      female: "nova",
      neutral: "alloy"
    };
    return defaults[gender];
  }

  private getDefaultElevenLabsVoiceForGender(gender: VoiceGender): string {
    const defaults = {
      male: "ErXwobaYiN019PkySvjV",
      female: "21m00Tcm4TlvDq8ikWAM",
      neutral: "yoZ06aMxZJJ28mfd3POQ"
    };
    return defaults[gender];
  }

  private getVoiceForUsage(provider: TTSProvider, preferences: TTSPreferences, usage: Usage): string {
    const general = preferences.voiceName;
    const meditation = preferences.meditationVoiceName;
    const affirmation = preferences.affirmationVoiceName;

    if (provider === "openai" || provider === "openai-hd") {
      const chosen =
        (usage === "meditation" ? meditation : usage === "affirmation" ? affirmation : general) ||
        general ||
        this.getDefaultVoiceForGender(preferences.voiceGender);
      return chosen;
    }

    if (provider === "elevenlabs") {
      const chosen =
        (usage === "meditation" ? meditation : usage === "affirmation" ? affirmation : general) ||
        general ||
        this.getDefaultElevenLabsVoiceForGender(preferences.voiceGender);
      return chosen;
    }

    // Fallback for browser provider (not usage-specific)
    return general || "";
  }

  getBrowserVoices(): SpeechSynthesisVoice[] {
    if (!this.browserTtsService) return [];
    return this.browserTtsService.getVoices();
  }
}

export const hybridTtsService = new HybridTTSService();
