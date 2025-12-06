/**
 * Content Library TTS Service
 * 
 * Handles multilingual audio generation for content library items
 * (meditations, affirmations, visualizations, breathing exercises)
 * 
 * Features:
 * - SSML-enhanced audio with language-specific pacing
 * - Intelligent caching strategy
 * - Seamless streaming for long content
 * - Fallback to browser TTS
 */

import { hybridTtsService, TTSPreferences, ContentType } from "./hybridTtsService";

export interface ContentLibraryItem {
  id: string;
  category: 'meditation' | 'affirmation' | 'visualization' | 'breathing';
  duration: number;
  
  // Translation key for localized content
  titleKey: string;  // e.g., "exercises:meditation.items.innerPeace.title"
  descriptionKey: string;
  transcriptKey: string;
  
  // Optional: pre-recorded audio URLs (for premium content)
  audioUrls?: {
    en?: string;
    fr?: string;
    es?: string;
    ar?: string;
  };
}

export class ContentLibraryTtsService {
  /**
   * Get audio for content library item in user's language
   */
  async getContentAudio(
    item: ContentLibraryItem,
    language: 'en' | 'fr' | 'es' | 'ar',
    t: (key: string) => string,
    preferences: TTSPreferences
  ): Promise<string> {
    // Try pre-recorded audio first (if available)
    if (item.audioUrls && item.audioUrls[language]) {
      console.log("[ContentLibraryTTS] Using pre-recorded audio for", item.id, language);
      return item.audioUrls[language]!;
    }
    
    // Generate with AI TTS + SSML enhancements
    console.log("[ContentLibraryTTS] Generating AI audio for", item.id, language);
    
    const transcript = t(item.transcriptKey);
    const contentType = this.mapCategoryToContentType(item.category);
    
    // Update preferences with language
    const enhancedPreferences: TTSPreferences = {
      ...preferences,
      language
    };
    
    // Generate audio with SSML enhancements
    const audioBlob = await hybridTtsService.generateAudio(
      transcript,
      enhancedPreferences,
      contentType
    );
    
    // Convert blob to URL
    return URL.createObjectURL(audioBlob);
  }
  
  /**
   * Preload and cache popular content
   */
  async preloadContent(
    items: ContentLibraryItem[],
    language: 'en' | 'fr' | 'es' | 'ar',
    t: (key: string) => string,
    preferences: TTSPreferences
  ): Promise<void> {
    console.log("[ContentLibraryTTS] Preloading", items.length, "items for", language);
    
    // Preload in background (don't block UI)
    for (const item of items) {
      try {
        await this.getContentAudio(item, language, t, preferences);
      } catch (error) {
        console.warn("[ContentLibraryTTS] Failed to preload", item.id, error);
      }
    }
  }
  
  /**
   * Clear cache for specific language
   */
  async clearLanguageCache(language: 'en' | 'fr' | 'es' | 'ar'): Promise<void> {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    
    try {
      const cache = await caches.open('tts-audio-cache');
      const keys = await cache.keys();
      
      for (const request of keys) {
        if (request.url.includes(`-${language}-`)) {
          await cache.delete(request);
        }
      }
      
      console.log("[ContentLibraryTTS] Cleared cache for", language);
    } catch (error) {
      console.error("[ContentLibraryTTS] Cache clear failed:", error);
    }
  }
  
  /**
   * Map content category to TTS content type
   */
  private mapCategoryToContentType(category: string): ContentType {
    switch (category) {
      case 'meditation':
        return 'meditation';
      case 'affirmation':
        return 'affirmation';
      case 'visualization':
        return 'visualization';
      case 'breathing':
        return 'breathing';
      default:
        return 'general';
    }
  }
  
  /**
   * Get cache statistics
   */
  async getCacheStats(): Promise<{
    totalSize: number;
    itemCount: number;
    byLanguage: Record<string, number>;
  }> {
    if (typeof window === 'undefined' || !('caches' in window)) {
      return { totalSize: 0, itemCount: 0, byLanguage: {} };
    }
    
    try {
      const cache = await caches.open('tts-audio-cache');
      const keys = await cache.keys();
      
      let totalSize = 0;
      const byLanguage: Record<string, number> = { en: 0, fr: 0, es: 0, ar: 0 };
      
      for (const request of keys) {
        const response = await cache.match(request);
        if (response) {
          const blob = await response.blob();
          totalSize += blob.size;
          
          // Extract language from cache key
          const match = request.url.match(/-(\w{2})-/);
          if (match) {
            const lang = match[1];
            byLanguage[lang] = (byLanguage[lang] || 0) + 1;
          }
        }
      }
      
      return {
        totalSize,
        itemCount: keys.length,
        byLanguage
      };
    } catch (error) {
      console.error("[ContentLibraryTTS] Failed to get cache stats:", error);
      return { totalSize: 0, itemCount: 0, byLanguage: {} };
    }
  }
}

// Export singleton
export const contentLibraryTtsService = new ContentLibraryTtsService();