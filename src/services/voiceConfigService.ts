import { supabase } from "@/integrations/supabase/client";

export interface VoiceProfile {
  id: string;
  language: string;
  gender: string;
  voice_id: string;
  voice_name: string;
  voice_description: string | null;
  is_active: boolean;
  agent_id: string | null;
}

export interface TTSContextSettings {
  id: string;
  context: string;
  stability: number;          // 0.0-1.0: Higher = more consistent (calm)
  similarity_boost: number;   // 0.0-1.0: How closely to match original voice
  style: number;              // 0.0-1.0: Higher = more expressive (energetic)
  speed: number;              // 0.25-4.0: Voice speed multiplier (default 1.0)
  use_speaker_boost: boolean;
  tone_instruction: string | null; // Text prefix for tone guidance
  preview_text: string | null;     // Custom text for testing this context
  description: string | null;
}

// 🎯 Voice Context Settings - Behavioral modes for different interaction types
const VOICE_CONTEXT_PRESETS: Record<string, TTSContextSettings> = {
  // CONVERSATION MODE - Natural, responsive dialogue
  conversation: {
    id: 'conversation',
    context: 'conversation',
    stability: 0.50,
    similarity_boost: 0.75,
    style: 0.40,
    speed: 1.0,
    use_speaker_boost: true,
    tone_instruction: "Speak naturally and conversationally, as if talking with a friend. Be warm, responsive, and engaging.",
    preview_text: "Hi there! I'm here to chat and help you with whatever's on your mind.",
    description: "Natural, responsive dialogue"
  },
  
  // COACHING MODE - Encouraging, motivational guidance
  coaching: {
    id: 'coaching',
    context: 'coaching',
    stability: 0.60,
    similarity_boost: 0.75,
    style: 0.50,
    speed: 0.95,
    use_speaker_boost: true,
    tone_instruction: "Speak with warmth and encouragement. Project confidence and motivation. Make the listener feel supported and capable.",
    preview_text: "You're doing great! Keep pushing forward, you have so much potential.",
    description: "Encouraging, motivational guidance"
  },
  
  // MEDITATION MODE - Calm, slow, soothing
  meditation: {
    id: 'meditation',
    context: 'meditation',
    stability: 0.70,
    similarity_boost: 0.75,
    style: 0.30,
    speed: 0.85,
    use_speaker_boost: false,
    tone_instruction: "Speak with a soft, soothing, almost whisper-like quality. Emphasize calmness and serenity. Let your words flow like a gentle stream with spacious pauses.",
    preview_text: "Take a deep breath in... hold... and slowly exhale. Feel the tension leaving your body.",
    description: "Calm, slow, soothing"
  },

  // EXERCISE MODE - Motivational, energetic
  exercise: {
    id: 'exercise',
    context: 'exercise',
    stability: 0.55,
    similarity_boost: 0.75,
    style: 0.55,
    speed: 1.1,
    use_speaker_boost: true,
    tone_instruction: "Speak with energy and enthusiasm. Encourage and motivate the listener to push through their workout.",
    preview_text: "Let's go! Give it everything you've got! You're stronger than you think!",
    description: "Motivational, energetic"
  },

  // SLEEP MODE - Calm, soothing
  sleep: {
    id: 'sleep',
    context: 'sleep',
    stability: 0.65,
    similarity_boost: 0.75,
    style: 0.35,
    speed: 0.9,
    use_speaker_boost: false,
    tone_instruction: "Speak with a soft, gentle tone. Help the listener relax and drift off to sleep.",
    preview_text: "Let go of the day... relax your mind... drift into peaceful sleep.",
    description: "Calm, soothing"
  }
};

/**
 * Voice Configuration Service - Improved Architecture
 * 
 * NEW APPROACH:
 * - One voice per language+gender (stored in voice_profiles table)
 * - Context-specific TTS settings (stored in tts_context_settings table)
 * - Same voice, different tone/speed based on context
 * 
 * Example:
 * - Voice: "en:female" → Diana (voice_id: KoVIHoyLDrQyd4pGalbs)
 * - Context: "meditation" → Slow (0.85x), calm tone, high stability (0.8)
 * - Context: "general" → Normal (1.0x), conversational tone, medium stability (0.5)
 */
class VoiceConfigService {
  private voiceCache: Map<string, VoiceProfile> = new Map();
  private settingsCache: Map<string, TTSContextSettings> = new Map();
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes
  private lastCacheTime: number = 0;

  /**
   * Get voice profile for language + gender (NO context)
   */
  async getVoiceProfile(
    language: string,
    gender: string
  ): Promise<VoiceProfile | null> {
    const cacheKey = `${language}:${gender}`;

    // Check cache first
    if (this.isCacheValid() && this.voiceCache.has(cacheKey)) {
      return this.voiceCache.get(cacheKey)!;
    }

    try {
      const { data, error } = await supabase
        .from("voice_profiles")
        .select("*")
        .eq("language", language)
        .eq("gender", gender)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        this.voiceCache.set(cacheKey, data as VoiceProfile);
        this.lastCacheTime = Date.now();
        return data as VoiceProfile;
      }

      return null;
    } catch (error) {
      console.error("[VoiceConfig] Error fetching voice profile:", error);
      return null;
    }
  }

  /**
   * Get voice ID for language + gender (convenience method)
   */
  async getVoiceId(
    language: string,
    gender: string
  ): Promise<string> {
    try {
      console.log(`[VoiceConfig] 🔍 Fetching voice for: ${language}:${gender}`);
      
      const profile = await this.getVoiceProfile(language, gender);
      
      if (profile) {
        console.log(`[VoiceConfig] ✅ Found: ${profile.voice_name} (${profile.voice_id})`);
        return profile.voice_id;
      }

      // Fallback to Sarah (English Female) - Updated fallback
      console.warn(`[VoiceConfig] ⚠️ No voice found for ${language}:${gender}`);
      console.warn(`[VoiceConfig] Using fallback voice: Sarah (Atp5cNFg1Wj5gyKD7HWV)`);
      return "Atp5cNFg1Wj5gyKD7HWV";
    } catch (error) {
      console.error(`[VoiceConfig] ❌ Error in getVoiceId:`, error);
      return "Atp5cNFg1Wj5gyKD7HWV"; // Always return valid voice ID (Sarah)
    }
  }

  /**
   * Get ElevenLabs agent ID for language + gender
   */
  async getAgentId(
    language: string,
    gender: string
  ): Promise<string | null> {
    try {
      console.log(`[VoiceConfig] 🔍 Fetching agent ID for: ${language}, ${gender}`);
      
      const { data, error } = await supabase
        .from("voice_profiles")
        .select("agent_id")
        .eq("language", language)
        .eq("gender", gender)
        .eq("is_active", true)
        .single();

      if (error) {
        console.error(`[VoiceConfig] ❌ Database error in getAgentId:`, error);
        return null;
      }

      if (!data) {
        console.warn(`[VoiceConfig] ⚠️ No active voice profile found for ${language}/${gender}`);
        return null;
      }

      console.log(`[VoiceConfig] ✅ Agent ID found:`, data.agent_id || "Not configured");
      return data.agent_id || null;
    } catch (error) {
      console.error(`[VoiceConfig] ❌ Error in getAgentId:`, error);
      return null;
    }
  }

  /**
   * Get TTS settings for specific context
   */
  async getContextSettings(context: string): Promise<TTSContextSettings> {
    // Check cache first
    if (this.isCacheValid() && this.settingsCache.has(context)) {
      const cached = this.settingsCache.get(context)!;
      console.log(`[VoiceConfig] 📦 Returning cached settings for ${context}:`, {
        speed: cached.speed,
        stability: cached.stability,
        style: cached.style
      });
      return cached;
    }

    try {
      console.log(`[VoiceConfig] 🔍 Fetching context settings from DB: ${context}`);
      
      const { data, error } = await supabase
        .from("tts_context_settings")
        .select("*")
        .eq("context", context)
        .maybeSingle();

      if (error) {
        console.error(`[VoiceConfig] ❌ Error fetching settings:`, error);
        throw error;
      }

      if (data) {
        console.log(`[VoiceConfig] ✅ Settings loaded from DB:`, {
          context: data.context,
          speed: data.speed,
          speedType: typeof data.speed,
          speedIsNull: data.speed === null,
          stability: data.stability,
          style: data.style
        });
        
        // Cast data and ensure speed has a default value
        // Updated fallback: 0.85 for meditation, 1.0 for others
        const settings = {
          ...data,
          speed: data.speed ?? (context === 'meditation' ? 0.85 : 1.0)
        } as TTSContextSettings;
        
        console.log(`[VoiceConfig] 📊 Final settings with fallback applied:`, {
          speed: settings.speed,
          usingFallback: data.speed === null || data.speed === undefined
        });
        
        this.settingsCache.set(context, settings);
        this.lastCacheTime = Date.now();
        return settings;
      }

      console.warn(`[VoiceConfig] ⚠️ No settings found for context: ${context}, using defaults`);
      return this.getDefaultSettings();
    } catch (error) {
      console.error("[VoiceConfig] ❌ Error fetching context settings:", error);
      return this.getDefaultSettings();
    }
  }

  /**
   * Get default TTS settings
   */
  private getDefaultSettings(): TTSContextSettings {
    return {
      id: 'default',
      context: 'general',
      stability: 0.50,  // REDUCED: Lower stability = more natural variation (less robotic)
      similarity_boost: 0.75,  // REDUCED: Allows more natural flow
      style: 0.40,  // INCREASED: Adds expressiveness and emotion (less flat)
      speed: 1.0,
      use_speaker_boost: true,  // Enhanced clarity
      tone_instruction: 'Speak warmly and naturally, like a supportive friend having a conversation',
      preview_text: null,
      description: 'Default settings optimized for natural speech'
    };
  }

  /**
   * Get all voice profiles for a language
   */
  async getVoicesForLanguage(language: string): Promise<VoiceProfile[]> {
    try {
      const { data, error } = await supabase
        .from("voice_profiles")
        .select("*")
        .eq("language", language)
        .eq("is_active", true)
        .order("gender", { ascending: true });

      if (error) throw error;
      return (data || []) as VoiceProfile[];
    } catch (error) {
      console.error("[VoiceConfig] Error fetching voices for language:", error);
      return [];
    }
  }

  /**
   * Get all available contexts with their settings
   */
  async getAllContextSettings(): Promise<TTSContextSettings[]> {
    try {
      const { data, error } = await supabase
        .from("tts_context_settings")
        .select("*")
        .order("context", { ascending: true });

      if (error) throw error;
      // Cast data to ensure it matches interface
      return (data || []) as unknown as TTSContextSettings[];
    } catch (error) {
      console.error("[VoiceConfig] Error fetching context settings:", error);
      return [];
    }
  }

  /**
   * Refresh cache (call after admin updates)
   */
  refreshCache(): void {
    this.voiceCache.clear();
    this.settingsCache.clear();
    this.lastCacheTime = 0;
  }

  /**
   * Check if cache is still valid
   */
  private isCacheValid(): boolean {
    return Date.now() - this.lastCacheTime < this.cacheExpiry;
  }
}

export const voiceConfigService = new VoiceConfigService();