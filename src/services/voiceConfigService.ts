import { supabase } from "@/integrations/supabase/client";

export interface VoiceConfiguration {
  id: string;
  language: string;
  context: string;
  gender: string;
  voice_id: string;
  voice_name: string;
  voice_description: string | null;
  is_default: boolean;
  is_active: boolean;
}

/**
 * Voice Configuration Service
 * Manages dynamic voice configurations from database
 */
class VoiceConfigService {
  private cache: Map<string, VoiceConfiguration> = new Map();
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes
  private lastCacheTime: number = 0;

  /**
   * Get voice configuration for specific combination
   */
  async getVoice(
    language: string,
    context: string,
    gender: string
  ): Promise<VoiceConfiguration | null> {
    const cacheKey = `${language}:${context}:${gender}`;

    // Check cache first
    if (this.isCacheValid() && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      // Fetch from database
      const { data, error } = await supabase
        .from("voice_configurations")
        .select("*")
        .eq("language", language)
        .eq("context", context)
        .eq("gender", gender)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        this.cache.set(cacheKey, data as VoiceConfiguration);
        this.lastCacheTime = Date.now();
        return data as VoiceConfiguration;
      }

      // Fallback: Try to get default for this language + context
      const fallback = await this.getDefaultVoice(language, context);
      if (fallback) {
        this.cache.set(cacheKey, fallback);
        return fallback;
      }

      return null;
    } catch (error) {
      console.error("[VoiceConfig] Error fetching voice:", error);
      return null;
    }
  }

  /**
   * Get default voice for language + context (any gender)
   */
  async getDefaultVoice(
    language: string,
    context: string
  ): Promise<VoiceConfiguration | null> {
    try {
      const { data, error } = await supabase
        .from("voice_configurations")
        .select("*")
        .eq("language", language)
        .eq("context", context)
        .eq("is_default", true)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;
      return data as VoiceConfiguration | null;
    } catch (error) {
      console.error("[VoiceConfig] Error fetching default voice:", error);
      return null;
    }
  }

  /**
   * Get voice ID for specific combination (convenience method)
   */
  async getVoiceId(
    language: string,
    context: string,
    gender: string
  ): Promise<string> {
    try {
      console.log(`[VoiceConfig] 🔍 Fetching voice for: ${language}:${context}:${gender}`);
      
      const voice = await this.getVoice(language, context, gender);
      
      if (voice) {
        console.log(`[VoiceConfig] ✅ Found in database: ${voice.voice_name} (${voice.voice_id})`);
        return voice.voice_id;
      }

      // Ultimate fallback - use ElevenLabs default
      console.warn(`[VoiceConfig] ⚠️ No voice found in database for ${language}:${context}:${gender}`);
      console.warn(`[VoiceConfig] Using fallback voice ID: EXAVITQu4vr4xnSDxMaL`);
      return "EXAVITQu4vr4xnSDxMaL"; // Default ElevenLabs voice
    } catch (error) {
      console.error(`[VoiceConfig] ❌ Error in getVoiceId:`, error);
      // Always return a valid voice ID even if database fails
      console.warn(`[VoiceConfig] Database error, using fallback voice: EXAVITQu4vr4xnSDxMaL`);
      return "EXAVITQu4vr4xnSDxMaL";
    }
  }

  /**
   * Get all voices for a specific language
   */
  async getVoicesForLanguage(language: string): Promise<VoiceConfiguration[]> {
    try {
      const { data, error } = await supabase
        .from("voice_configurations")
        .select("*")
        .eq("language", language)
        .eq("is_active", true)
        .order("context", { ascending: true })
        .order("gender", { ascending: true });

      if (error) throw error;
      return (data || []) as VoiceConfiguration[];
    } catch (error) {
      console.error("[VoiceConfig] Error fetching voices for language:", error);
      return [];
    }
  }

  /**
   * Get all voices for a specific context
   */
  async getVoicesForContext(context: string): Promise<VoiceConfiguration[]> {
    try {
      const { data, error } = await supabase
        .from("voice_configurations")
        .select("*")
        .eq("context", context)
        .eq("is_active", true)
        .order("language", { ascending: true })
        .order("gender", { ascending: true });

      if (error) throw error;
      return (data || []) as VoiceConfiguration[];
    } catch (error) {
      console.error("[VoiceConfig] Error fetching voices for context:", error);
      return [];
    }
  }

  /**
   * Refresh cache (call after admin updates)
   */
  refreshCache(): void {
    this.cache.clear();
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