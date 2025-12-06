/**
 * React Hook for Content Library Audio
 * 
 * Simplifies audio playback for content library items with:
 * - Automatic language detection
 * - TTS generation with SSML
 * - Caching and preloading
 * - Loading states
 */

import { useState, useEffect, useCallback } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { contentLibraryTtsService, ContentLibraryItem } from "@/services/contentLibraryTtsService";
import { hybridTtsService, TTSPreferences } from "@/services/hybridTtsService";

export function useContentLibraryAudio(item: ContentLibraryItem | null) {
  const { language, t } = useI18n();
  const { user, profile } = useUniversalAuth();
  
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  /**
   * Load audio for current item and language
   */
  const loadAudio = useCallback(async () => {
    if (!item) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Get user's TTS preferences
      const preferences = await getUserTTSPreferences();
      
      // Get audio URL (pre-recorded or generated)
      const url = await contentLibraryTtsService.getContentAudio(
        item,
        language as 'en' | 'fr' | 'es' | 'ar',
        t,
        preferences
      );
      
      setAudioUrl(url);
    } catch (err) {
      console.error("[useContentLibraryAudio] Error loading audio:", err);
      setError(err instanceof Error ? err.message : "Failed to load audio");
    } finally {
      setLoading(false);
    }
  }, [item, language, t]);
  
  /**
   * Play audio
   */
  const play = useCallback(async () => {
    if (!audioUrl) {
      await loadAudio();
    }
    
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.play();
      setIsPlaying(true);
      
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setIsPlaying(false);
        setError("Audio playback failed");
      };
    }
  }, [audioUrl, loadAudio]);
  
  /**
   * Stop audio
   */
  const stop = useCallback(() => {
    // TODO: Implement audio stop functionality
    setIsPlaying(false);
  }, []);
  
  /**
   * Get user's TTS preferences
   */
  const getUserTTSPreferences = async (): Promise<TTSPreferences> => {
    if (!user?.id) {
      return {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
        language: language as 'en' | 'fr' | 'es' | 'ar'
      };
    }
    
    // Use hybrid TTS service to get user preferences
    const userPrefs = await hybridTtsService.getUserTTSPreferences(user.id);
    
    if (userPrefs) {
        return {
            ...userPrefs,
            language: (language as 'en' | 'fr' | 'es' | 'ar') || 'en'
        };
    }

    // Default fallback if null
    return {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
        language: (language as 'en' | 'fr' | 'es' | 'ar') || 'en'
    };
  };
  
  // Reload audio when language changes
  useEffect(() => {
    if (item && audioUrl) {
      loadAudio();
    }
  }, [language]);
  
  return {
    audioUrl,
    loading,
    error,
    isPlaying,
    play,
    stop,
    reload: loadAudio
  };
}