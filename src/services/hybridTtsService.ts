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
  provider: TTSProvider;
  voiceGender: VoiceGender;
  voiceName?: string;
  meditationVoiceName?: string;
  affirmationVoiceName?: string;
  speed: number;
  pitch?: number;
  volume?: number;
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
      if (isAdmin) {
        console.log("[TTS] 🚀 Current user is admin - forcing non-browser TTS", { email, role });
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
      console.log("[TTS] Admin override: changing provider from 'browser' to 'openai' (faster than elevenlabs)");
      effectiveProvider = "openai"; // Changed from "elevenlabs" - OpenAI is 2-3x faster
    }

    // CRITICAL FIX: For voice chat (general usage), use LARGER chunks to prevent skipping
    // For OpenAI/ElevenLabs, use 2000 char chunks (vs 800) to minimize audio file count
    // This ensures the beginning doesn't get skipped while generating audio files
    const chunkSize = (effectiveProvider === "openai" || effectiveProvider === "elevenlabs") && usage === "general" 
      ? 2000  // Large chunks for voice chat to prevent skipping
      : 800;  // Normal chunks for other uses
    
    const chunks = this.chunkText(text, chunkSize);
    console.log("[TTS] speak called", {
      requestedProvider: finalPrefs.provider,
      effectiveProvider,
      usage,
      chunkCount: chunks.length,
      chunkSize,
      textLength: text.length,
    });

    try {
      if (!admin && effectiveProvider === "browser" && this.browserTtsService) {
        chunks.forEach(chunk => this.speakWithBrowser(chunk, finalPrefs));
      } else if (effectiveProvider === "openai" || effectiveProvider === "openai-hd") {
        // CRITICAL FIX: Process chunks sequentially, not all at once
        // Queue first chunk to start playback immediately
        if (chunks.length > 0) {
          console.log("[TTS] 🎬 Starting sequential OpenAI playback with", chunks.length, "chunks");
          this.speakWithOpenAI(chunks[0], { ...finalPrefs, provider: effectiveProvider }, usage);
          
          // Queue remaining chunks with delays to ensure proper order
          if (chunks.length > 1) {
            // Use a longer delay to ensure first chunk has time to generate
            await new Promise(resolve => setTimeout(resolve, 500));
            
            for (let i = 1; i < chunks.length; i++) {
              this.speakWithOpenAI(chunks[i], { ...finalPrefs, provider: effectiveProvider }, usage);
              // Delay between subsequent chunks
              if (i < chunks.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 200));
              }
            }
          }
        }
      } else if (effectiveProvider === "elevenlabs") {
        // CRITICAL FIX: Process chunks sequentially for ElevenLabs too
        if (chunks.length > 0) {
          console.log("[TTS] 🎬 Starting sequential ElevenLabs playback with", chunks.length, "chunks");
          this.speakWithElevenLabs(chunks[0], { ...finalPrefs, provider: "elevenlabs" }, usage);
          
          if (chunks.length > 1) {
            await new Promise(resolve => setTimeout(resolve, 500));
            
            for (let i = 1; i < chunks.length; i++) {
              this.speakWithElevenLabs(chunks[i], { ...finalPrefs, provider: "elevenlabs" }, usage);
              if (i < chunks.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 200));
              }
            }
          }
        }
      } else {
        // Fallback for admins if ElevenLabs/OpenAI fail: try OpenAI, but never browser
        if (admin) {
          console.warn("[TTS] Admin fallback: forcing OpenAI provider");
          if (chunks.length > 0) {
            this.speakWithOpenAI(chunks[0], { ...finalPrefs, provider: "openai" }, usage);
            
            if (chunks.length > 1) {
              await new Promise(resolve => setTimeout(resolve, 500));
              
              for (let i = 1; i < chunks.length; i++) {
                this.speakWithOpenAI(chunks[i], { ...finalPrefs, provider: "openai" }, usage);
                if (i < chunks.length - 1) {
                  await new Promise(resolve => setTimeout(resolve, 200));
                }
              }
            }
          }
        } else if (this.browserTtsService) {
          console.warn(`[TTS] Unsupported provider: ${effectiveProvider}, falling back to browser`);
          chunks.forEach(chunk => this.speakWithBrowser(chunk, { ...finalPrefs, provider: "browser" }));
        }
      }
    } catch (error) {
      console.error("[TTS] Provider call failed, attempting fallback:", error);
      if (admin) {
        // Admin fallback: OpenAI only
        chunks.forEach(chunk => this.speakWithOpenAI(chunk, { ...finalPrefs, provider: "openai" }, usage));
      } else if (this.browserTtsService) {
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
        console.warn("[TTS] OpenAI TTS request timeout (6s), skipping chunk");
        // Pass explicit error object to avoid "aborted without reason"
        controller.abort(new Error("TTS_TIMEOUT"));
      }, 6000); // Reduced to 6s for faster failure recovery
      
      const response = await fetch("/api/openai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { "Authorization": `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text, voice: selectedVoice, model, speed: preferences.speed }),
        signal: controller.signal
      }).catch(err => {
        // Handle abort/timeout specifically
        if (err.name === 'AbortError' || err.message === 'TTS_TIMEOUT') {
          throw new Error("TTS_TIMEOUT");
        }
        console.error("[TTS] OpenAI TTS fetch error:", err);
        throw err;
      }) as Response;
      
      window.clearTimeout(timeoutId);
      
      if (!response || !response.ok) {
        console.error("[TTS] Failed to generate OpenAI TTS audio, skipping chunk", {
          status: response?.status,
          statusText: response?.statusText
        });
        this.isPlaying = false;
        return this.playNextOpenAI();
      }
      
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      console.log("[TTS] 🔊 Starting audio playback for chunk:", {
        chunkPreview: text.substring(0, 50) + "...",
        queueLength: this.audioQueue.length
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
        console.error("Error playing OpenAI TTS audio, skipping to next chunk");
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
      // Graceful handling of timeouts
      if (error.message === "TTS_TIMEOUT" || error.name === "AbortError") {
        console.warn("[TTS] Chunk timed out, moving to next one immediately.");
      } else {
        console.error("Error with OpenAI TTS:", error);
      }
      
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tts:end"));
      this.isPlaying = false;
      // Continue queue even on error
      this.playNextOpenAI().catch(e => console.error("Error processing next chunk:", e));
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
        console.warn("[TTS] ElevenLabs TTS request timeout (6s), skipping chunk");
        // Pass explicit error object to avoid "aborted without reason"
        controller.abort(new Error("TTS_TIMEOUT"));
      }, 6000); // Reduced to 6s for faster failure recovery
      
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
}

export const hybridTtsService = new HybridTTSService();
