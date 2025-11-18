import { supabase } from "@/integrations/supabase/client";
import { Json } from "@/integrations/supabase/types";

export type TTSProvider = "browser" | "openai" | "openai-hd";
export type VoiceGender = "male" | "female" | "neutral";

export interface TTSPreferences {
  provider: TTSProvider;
  voiceGender: VoiceGender;
  voiceName?: string;
  speed: number;
  pitch?: number;
  volume?: number;
}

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

class HybridTTSService {
  private browserTtsService: typeof import("./ttsService").ttsService | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private audioQueue: Array<{ text: string; preferences: TTSPreferences }> = [];
  private isPlaying = false;

  async initialize() {
    if (typeof window === "undefined") return;
    const { ttsService } = await import("./ttsService");
    this.browserTtsService = ttsService;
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
    if (userTier === "premium") return provider === "browser" || provider === "openai";
    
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

  async speak(text: string, preferences?: Partial<TTSPreferences>) {
    if (!this.browserTtsService) {
      await this.initialize();
    }

    const defaultPreferences: TTSPreferences = {
      provider: "browser",
      voiceGender: "female",
      speed: 1.0,
      volume: 1.0
    };

    const finalPreferences = { ...defaultPreferences, ...preferences };

    if (finalPreferences.provider === "browser") {
      return this.speakWithBrowser(text, finalPreferences);
    } else {
      return this.speakWithOpenAI(text, finalPreferences);
    }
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

  private async speakWithOpenAI(text: string, preferences: TTSPreferences) {
    this.audioQueue.push({ text, preferences });
    if (!this.isPlaying) {
      this.playNextOpenAI();
    }
  }

  private async playNextOpenAI() {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      return;
    }

    this.isPlaying = true;
    const { text, preferences } = this.audioQueue.shift()!;

    try {
      const selectedVoice = preferences.voiceName || this.getDefaultVoiceForGender(preferences.voiceGender);
      const model = preferences.provider === "openai-hd" ? "tts-1-hd" : "tts-1";

      const response = await fetch("/api/openai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        this.playNextOpenAI();
      };

      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        console.error("Error playing OpenAI TTS audio");
        this.playNextOpenAI();
      };

      await this.currentAudio.play();
    } catch (error) {
      console.error("Error with OpenAI TTS:", error);
      this.playNextOpenAI();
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

  getBrowserVoices(): SpeechSynthesisVoice[] {
    if (!this.browserTtsService) return [];
    return this.browserTtsService.getVoices();
  }
}

export const hybridTtsService = new HybridTTSService();
