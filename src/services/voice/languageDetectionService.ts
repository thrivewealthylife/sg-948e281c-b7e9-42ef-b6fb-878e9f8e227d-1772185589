/**
 * Language Detection Service
 * Automatically detects user's language and switches AI context + voice accordingly
 */

import { voiceEventBus } from '../voiceEventBus';

export type SupportedLanguage = 'en' | 'fr' | 'es' | 'ar';

export interface LanguageConfig {
  code: SupportedLanguage;
  name: string;
  whisperCode: string; // Whisper API language code
  elevenLabsVoices: {
    male: string[];
    female: string[];
    neutral: string[];
  };
  greetings: string[];
  systemPromptEnhancement: string;
}

const LANGUAGE_CONFIGS: Record<SupportedLanguage, LanguageConfig> = {
  en: {
    code: 'en',
    name: 'English',
    whisperCode: 'en',
    elevenLabsVoices: {
      male: ['21m00Tcm4TlvDq8ikWAM'], // Default male voice
      female: ['EXAVITQu4vr4xnSDxMaL'], // Default female voice
      neutral: ['21m00Tcm4TlvDq8ikWAM'],
    },
    greetings: ['hello', 'hi', 'hey', 'good morning', 'good afternoon'],
    systemPromptEnhancement: "Respond in clear, conversational English. Use American English spelling and idioms.",
  },
  
  fr: {
    code: 'fr',
    name: 'French',
    whisperCode: 'fr',
    elevenLabsVoices: {
      male: ['21m00Tcm4TlvDq8ikWAM'], // Use multilingual model
      female: ['EXAVITQu4vr4xnSDxMaL'],
      neutral: ['21m00Tcm4TlvDq8ikWAM'],
    },
    greetings: ['bonjour', 'salut', 'bonsoir'],
    systemPromptEnhancement: "Répondez en français clair et conversationnel. Utilisez un ton chaleureux et bienveillant.",
  },
  
  es: {
    code: 'es',
    name: 'Spanish',
    whisperCode: 'es',
    elevenLabsVoices: {
      male: ['21m00Tcm4TlvDq8ikWAM'],
      female: ['EXAVITQu4vr4xnSDxMaL'],
      neutral: ['21m00Tcm4TlvDq8ikWAM'],
    },
    greetings: ['hola', 'buenos días', 'buenas tardes'],
    systemPromptEnhancement: "Responde en español claro y conversacional. Usa un tono cálido y comprensivo.",
  },
  
  ar: {
    code: 'ar',
    name: 'Arabic',
    whisperCode: 'ar',
    elevenLabsVoices: {
      male: ['21m00Tcm4TlvDq8ikWAM'],
      female: ['EXAVITQu4vr4xnSDxMaL'],
      neutral: ['21m00Tcm4TlvDq8ikWAM'],
    },
    greetings: ['مرحبا', 'السلام عليكم', 'صباح الخير'],
    systemPromptEnhancement: "رد باللغة العربية الواضحة والمحادثة. استخدم نبرة دافئة وداعمة.",
  },
};

export class LanguageDetectionService {
  private currentLanguage: SupportedLanguage = 'en';
  private languageHistory: Array<{ language: SupportedLanguage; confidence: number }> = [];
  private readonly HISTORY_SIZE = 3;
  private detectionEnabled: boolean = true;

  constructor(initialLanguage: SupportedLanguage = 'en') {
    this.currentLanguage = initialLanguage;
    
    // Listen for transcription results (contains language hints)
    voiceEventBus.on('transcription.completed', this.detectLanguage.bind(this));
  }

  /**
   * Detect language from transcribed text
   */
  private async detectLanguage({ text, language }: { text: string; language?: string }): Promise<void> {
    if (!this.detectionEnabled) return;

    try {
      // If Whisper provided language, use it
      if (language) {
        const detected = this.mapWhisperLanguage(language);
        if (detected && detected !== this.currentLanguage) {
          await this.switchLanguage(detected, 0.90);
        }
        return;
      }

      // Otherwise, use simple heuristics
      const detected = this.detectFromText(text);
      
      if (detected.language !== this.currentLanguage && detected.confidence > 0.70) {
        await this.switchLanguage(detected.language, detected.confidence);
      }
    } catch (error) {
      console.error('[Language Detection] Error:', error);
    }
  }

  /**
   * Detect language from text using simple heuristics
   */
  private detectFromText(text: string): { language: SupportedLanguage; confidence: number } {
    const lowerText = text.toLowerCase();
    
    // Check for language-specific greetings and patterns
    for (const [langCode, config] of Object.entries(LANGUAGE_CONFIGS)) {
      for (const greeting of config.greetings) {
        if (lowerText.includes(greeting.toLowerCase())) {
          return {
            language: langCode as SupportedLanguage,
            confidence: 0.85,
          };
        }
      }
    }

    // Check for Arabic characters (Unicode range)
    if (/[\u0600-\u06FF]/.test(text)) {
      return { language: 'ar', confidence: 0.95 };
    }

    // Check for French-specific patterns
    const frenchPatterns = ['ça', 'français', 'je suis', 'mon', 'ma', 'mes', 'le', 'la', 'les'];
    if (frenchPatterns.some(pattern => lowerText.includes(pattern))) {
      return { language: 'fr', confidence: 0.75 };
    }

    // Check for Spanish-specific patterns
    const spanishPatterns = ['está', 'español', 'yo soy', 'mi', 'mis', 'el', 'la', 'los', 'las', 'qué'];
    if (spanishPatterns.some(pattern => lowerText.includes(pattern))) {
      return { language: 'es', confidence: 0.75 };
    }

    // Default to English
    return { language: 'en', confidence: 0.60 };
  }

  /**
   * Map Whisper API language codes to our supported languages
   */
  private mapWhisperLanguage(whisperLang: string): SupportedLanguage | null {
    const mapping: Record<string, SupportedLanguage> = {
      'en': 'en',
      'english': 'en',
      'fr': 'fr',
      'french': 'fr',
      'es': 'es',
      'spanish': 'es',
      'ar': 'ar',
      'arabic': 'ar',
    };

    return mapping[whisperLang.toLowerCase()] || null;
  }

  /**
   * Switch to a new language
   */
  private async switchLanguage(newLanguage: SupportedLanguage, confidence: number): Promise<void> {
    const oldLanguage = this.currentLanguage;
    this.currentLanguage = newLanguage;

    // Add to history
    this.languageHistory.push({ language: newLanguage, confidence });
    if (this.languageHistory.length > this.HISTORY_SIZE) {
      this.languageHistory.shift();
    }

    // Emit language change event
    voiceEventBus.emit('language.detected', { 
      language: newLanguage, 
      confidence 
    });

    console.log(`[Language Detection] Switched from ${oldLanguage} to ${newLanguage} (confidence: ${confidence.toFixed(2)})`);
  }

  /**
   * Get current language configuration
   */
  getCurrentLanguage(): LanguageConfig {
    return LANGUAGE_CONFIGS[this.currentLanguage];
  }

  /**
   * Get language code
   */
  getCurrentLanguageCode(): SupportedLanguage {
    return this.currentLanguage;
  }

  /**
   * Get appropriate voice for current language and gender preference
   */
  getVoiceForLanguage(gender: 'male' | 'female' | 'neutral' = 'neutral'): string {
    const config = this.getCurrentLanguage();
    const voices = config.elevenLabsVoices[gender];
    return voices[0] || config.elevenLabsVoices.neutral[0];
  }

  /**
   * Get system prompt enhancement for current language
   */
  getLanguagePromptEnhancement(): string {
    return this.getCurrentLanguage().systemPromptEnhancement;
  }

  /**
   * Set language manually
   */
  setLanguage(language: SupportedLanguage): void {
    if (language !== this.currentLanguage) {
      this.switchLanguage(language, 1.0);
    }
  }

  /**
   * Enable/disable automatic detection
   */
  setDetectionEnabled(enabled: boolean): void {
    this.detectionEnabled = enabled;
  }

  /**
   * Get language detection confidence trend
   */
  getDetectionTrend(): {
    stable: boolean;
    averageConfidence: number;
  } {
    if (this.languageHistory.length === 0) {
      return { stable: true, averageConfidence: 1.0 };
    }

    const avgConfidence = 
      this.languageHistory.reduce((sum, item) => sum + item.confidence, 0) / 
      this.languageHistory.length;

    // Check if all recent detections are the same language
    const stable = this.languageHistory.every(
      item => item.language === this.currentLanguage
    );

    return {
      stable,
      averageConfidence: avgConfidence,
    };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    voiceEventBus.off('transcription.completed', this.detectLanguage.bind(this));
    this.languageHistory = [];
  }
}

export const languageDetectionService = new LanguageDetectionService();
