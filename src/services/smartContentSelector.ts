/**
 * Smart Content Selector
 * 
 * Intelligently selects the best content delivery method:
 * 1. Pre-recorded audio (highest priority)
 * 2. Translated transcript with TTS (if user language doesn't match)
 * 3. Default description with TTS (fallback)
 * 
 * Features:
 * - Automatic language detection
 * - Translation support
 * - TTS provider selection
 * - Audio caching
 * - Quality optimization
 */

import { hybridTtsService, TTSPreferences, ContentType } from './hybridTtsService';
import { contentLibraryTtsService } from './contentLibraryTtsService';
import type { MeditationItem } from './contentLibraryService';

export interface ContentSource {
  type: 'audio' | 'tts-transcript' | 'tts-description';
  url?: string;
  text?: string;
  language: 'en' | 'fr' | 'es' | 'ar';
  quality: 'high' | 'medium' | 'low';
  reasoning: string;
}

export interface ContentSelectionOptions {
  preferredLanguage?: 'en' | 'fr' | 'es' | 'ar';
  ttsPreferences?: TTSPreferences;
  forceRegenerateAudio?: boolean;
}

class SmartContentSelector {
  
  /**
   * Select best content source for meditation
   */
  async selectBestSource(
    meditation: MeditationItem,
    options: ContentSelectionOptions = {}
  ): Promise<ContentSource> {
    
    const userLanguage = options.preferredLanguage || this.detectUserLanguage();
    
    console.log('[SmartContent] Selecting source for:', meditation.title);
    console.log('[SmartContent] User language:', userLanguage);
    console.log('[SmartContent] Has audio_url:', !!meditation.audio_url);
    console.log('[SmartContent] Has transcript:', !!meditation.transcript);
    console.log('[SmartContent] Has translations:', !!meditation.translations);
    
    // PRIORITY 1: Pre-recorded audio (always best quality)
    if (meditation.audio_url && !options.forceRegenerateAudio) {
      console.log('[SmartContent] ✅ Using pre-recorded audio');
      return {
        type: 'audio',
        url: meditation.audio_url,
        language: 'en', // Assume audio is English unless specified
        quality: 'high',
        reasoning: 'Using high-quality pre-recorded audio'
      };
    }
    
    // PRIORITY 2: Translated transcript with TTS (if user language available)
    if (meditation.translations && userLanguage !== 'en') {
      const translation = (meditation.translations as any)[userLanguage];
      
      if (translation?.transcript) {
        console.log('[SmartContent] ✅ Using translated transcript for', userLanguage);
        return {
          type: 'tts-transcript',
          text: translation.transcript,
          language: userLanguage,
          quality: 'high',
          reasoning: `Using ${userLanguage} translation with TTS`
        };
      }
    }
    
    // PRIORITY 3: English transcript with TTS (if available)
    if (meditation.transcript) {
      console.log('[SmartContent] ✅ Using English transcript');
      return {
        type: 'tts-transcript',
        text: meditation.transcript,
        language: 'en',
        quality: 'medium',
        reasoning: 'Using English transcript with TTS'
      };
    }
    
    // PRIORITY 4: Description with TTS (fallback)
    console.log('[SmartContent] ⚠️ Falling back to description');
    return {
      type: 'tts-description',
      text: meditation.description || meditation.title,
      language: 'en',
      quality: 'low',
      reasoning: 'Using description as fallback (transcript recommended)'
    };
  }
  
  /**
   * Get audio for meditation (handles all logic)
   */
  async getAudioForMeditation(
    meditation: MeditationItem,
    options: ContentSelectionOptions = {}
  ): Promise<{
    audioUrl?: string;
    needsTTS: boolean;
    ttsText?: string;
    source: ContentSource;
  }> {
    const source = await this.selectBestSource(meditation, options);
    
    // If we have pre-recorded audio, use it directly
    if (source.type === 'audio' && source.url) {
      return {
        audioUrl: source.url,
        needsTTS: false,
        source
      };
    }
    
    // If we need TTS, return the text to be spoken
    if (source.text) {
      return {
        needsTTS: true,
        ttsText: source.text,
        source
      };
    }
    
    // Fallback (shouldn't happen, but just in case)
    return {
      needsTTS: true,
      ttsText: meditation.title,
      source
    };
  }
  
  /**
   * Play meditation with smart source selection
   */
  async playMeditation(
    meditation: MeditationItem,
    options: ContentSelectionOptions = {}
  ): Promise<void> {
    const result = await this.getAudioForMeditation(meditation, options);
    
    console.log('[SmartContent] Play result:', {
      needsTTS: result.needsTTS,
      hasAudioUrl: !!result.audioUrl,
      sourceType: result.source.type,
      quality: result.source.quality
    });
    
    if (result.needsTTS && result.ttsText) {
      // Generate and play TTS
      const ttsPrefs = options.ttsPreferences || await this.getDefaultTTSPreferences();
      
      // Update language preference
      ttsPrefs.language = result.source.language;
      
      // Speak with meditation context
      await hybridTtsService.speak(result.ttsText, ttsPrefs, 'meditation');
    } else if (result.audioUrl) {
      // Audio URL will be used by ImmersiveMediaPlayer
      console.log('[SmartContent] Audio URL ready:', result.audioUrl);
    }
  }
  
  /**
   * Get content quality score (0-100)
   */
  getContentQuality(meditation: MeditationItem, userLanguage: 'en' | 'fr' | 'es' | 'ar' = 'en'): {
    score: number;
    issues: string[];
    suggestions: string[];
  } {
    const issues: string[] = [];
    const suggestions: string[] = [];
    let score = 0;
    
    // Check for audio (50 points)
    if (meditation.audio_url) {
      score += 50;
    } else {
      issues.push('No pre-recorded audio');
      suggestions.push('Upload audio file for best quality');
    }
    
    // Check for transcript (30 points)
    if (meditation.transcript) {
      score += 30;
    } else {
      issues.push('No transcript available');
      suggestions.push('Add transcript for better TTS quality');
    }
    
    // Check for translations (20 points)
    if (meditation.translations) {
      const translation = (meditation.translations as any)[userLanguage];
      if (translation?.transcript) {
        score += 20;
      } else if (userLanguage !== 'en') {
        issues.push(`No ${userLanguage} translation`);
        suggestions.push(`Add ${userLanguage} translation for multilingual support`);
      }
    } else if (userLanguage !== 'en') {
      issues.push('No translations available');
      suggestions.push('Add translations for multilingual users');
    }
    
    return {
      score,
      issues,
      suggestions
    };
  }
  
  /**
   * Check if meditation is ready for all languages
   */
  isMultilingualReady(meditation: MeditationItem): {
    ready: boolean;
    languages: Array<'en' | 'fr' | 'es' | 'ar'>;
    missing: Array<'en' | 'fr' | 'es' | 'ar'>;
  } {
    const supportedLanguages: Array<'en' | 'fr' | 'es' | 'ar'> = ['en', 'fr', 'es', 'ar'];
    const availableLanguages: Array<'en' | 'fr' | 'es' | 'ar'> = [];
    const missingLanguages: Array<'en' | 'fr' | 'es' | 'ar'> = [];
    
    for (const lang of supportedLanguages) {
      if (lang === 'en') {
        // English needs either audio or transcript
        if (meditation.audio_url || meditation.transcript) {
          availableLanguages.push('en');
        } else {
          missingLanguages.push('en');
        }
      } else {
        // Other languages need translations
        const translation = meditation.translations ? (meditation.translations as any)[lang] : null;
        if (translation?.transcript) {
          availableLanguages.push(lang);
        } else {
          missingLanguages.push(lang);
        }
      }
    }
    
    return {
      ready: missingLanguages.length === 0,
      languages: availableLanguages,
      missing: missingLanguages
    };
  }
  
  /**
   * Detect user's language preference
   */
  private detectUserLanguage(): 'en' | 'fr' | 'es' | 'ar' {
    if (typeof document !== 'undefined') {
      const htmlLang = document.documentElement.lang?.toLowerCase();
      if (['en', 'fr', 'es', 'ar'].includes(htmlLang)) {
        return htmlLang as any;
      }
    }
    
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem('app_lang');
      if (stored && ['en', 'fr', 'es', 'ar'].includes(stored)) {
        return stored as any;
      }
    }
    
    return 'en';
  }
  
  /**
   * Get default TTS preferences
   */
  private async getDefaultTTSPreferences(): Promise<TTSPreferences> {
    return {
      provider: 'browser',
      voiceGender: 'female',
      speed: 1.0,
      volume: 1.0,
      language: 'en'
    };
  }
}

export const smartContentSelector = new SmartContentSelector();