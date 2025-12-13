/**
 * Voice Selection Service
 * Manages voice personas and user preferences
 */

import { voiceEventBus } from '../voiceEventBus';

export interface VoicePersona {
  id: string;
  name: string;
  description: string;
  voiceId: string; // ElevenLabs voice ID
  gender: 'male' | 'female' | 'neutral';
  language: 'en' | 'fr' | 'es' | 'ar';
  tone: 'calm' | 'energetic' | 'warm' | 'professional' | 'friendly';
  use_case: string[];
}

// Predefined voice personas for different coaching scenarios
export const VOICE_PERSONAS: Record<string, VoicePersona> = {
  'sarah-calm': {
    id: 'sarah-calm',
    name: 'Sarah',
    description: 'Calm and reassuring voice, perfect for meditation and stress relief',
    voiceId: 'EXAVITQu4vr4xnSDxMaL', // Replace with actual ElevenLabs voice ID
    gender: 'female',
    language: 'en',
    tone: 'calm',
    use_case: ['meditation', 'stress-relief', 'bedtime'],
  },
  
  'marcus-energetic': {
    id: 'marcus-energetic',
    name: 'Marcus',
    description: 'Energetic and motivating voice for goal-setting and morning routines',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    gender: 'male',
    language: 'en',
    tone: 'energetic',
    use_case: ['motivation', 'morning-routine', 'goal-setting'],
  },
  
  'emma-warm': {
    id: 'emma-warm',
    name: 'Emma',
    description: 'Warm and empathetic voice for emotional support and journaling',
    voiceId: 'EXAVITQu4vr4xnSDxMaL',
    gender: 'female',
    language: 'en',
    tone: 'warm',
    use_case: ['emotional-support', 'journaling', 'gratitude'],
  },
  
  'david-professional': {
    id: 'david-professional',
    name: 'David',
    description: 'Professional and focused voice for productivity and habits',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    gender: 'male',
    language: 'en',
    tone: 'professional',
    use_case: ['productivity', 'habits', 'business'],
  },
  
  'sophie-friendly': {
    id: 'sophie-friendly',
    name: 'Sophie',
    description: 'Friendly and conversational voice for general coaching',
    voiceId: 'EXAVITQu4vr4xnSDxMaL',
    gender: 'female',
    language: 'en',
    tone: 'friendly',
    use_case: ['general', 'conversation', 'exploration'],
  },
  
  // French voices
  'amelie-calm-fr': {
    id: 'amelie-calm-fr',
    name: 'Amélie',
    description: 'Voix calme et apaisante en français',
    voiceId: '21m00Tcm4TlvDq8ikWAM', // Use multilingual model
    gender: 'female',
    language: 'fr',
    tone: 'calm',
    use_case: ['meditation', 'stress-relief'],
  },
  
  // Spanish voices
  'sofia-warm-es': {
    id: 'sofia-warm-es',
    name: 'Sofía',
    description: 'Voz cálida y empática en español',
    voiceId: 'EXAVITQu4vr4xnSDxMaL',
    gender: 'female',
    language: 'es',
    tone: 'warm',
    use_case: ['emotional-support', 'journaling'],
  },
  
  // Arabic voices
  'layla-warm-ar': {
    id: 'layla-warm-ar',
    name: 'Layla',
    description: 'صوت دافئ ومتعاطف بالعربية',
    voiceId: 'EXAVITQu4vr4xnSDxMaL',
    gender: 'female',
    language: 'ar',
    tone: 'warm',
    use_case: ['emotional-support', 'journaling'],
  },
};

export class VoiceSelectionService {
  private currentPersona: VoicePersona;
  private userPreferences: {
    favoriteVoices: string[];
    lastUsedVoice: string;
    autoSwitchByContext: boolean;
  };

  constructor(initialPersonaId: string = 'sarah-calm') {
    this.currentPersona = VOICE_PERSONAS[initialPersonaId] || VOICE_PERSONAS['sarah-calm'];
    this.userPreferences = {
      favoriteVoices: [],
      lastUsedVoice: initialPersonaId,
      autoSwitchByContext: true,
    };

    this.setupContextualSwitching();
  }

  /**
   * Setup automatic voice switching based on context
   */
  private setupContextualSwitching(): void {
    // Switch voice based on detected emotion
    voiceEventBus.on('emotion.detected', ({ emotion, confidence }) => {
      if (!this.userPreferences.autoSwitchByContext || confidence < 0.7) return;

      // Suggest calmer voice for stress/anxiety
      if ((emotion === 'stressed' || emotion === 'anxious') && this.currentPersona.tone !== 'calm') {
        const calmVoice = this.findVoiceByTone('calm');
        if (calmVoice) {
          this.switchVoice(calmVoice.id);
          voiceEventBus.emit('voice.auto-switched', {
            reason: `Detected ${emotion}, switching to calming voice`,
            newVoice: calmVoice.name,
          });
        }
      }

      // Match energy for excitement
      if (emotion === 'excited' && this.currentPersona.tone !== 'energetic') {
        const energeticVoice = this.findVoiceByTone('energetic');
        if (energeticVoice) {
          this.switchVoice(energeticVoice.id);
          voiceEventBus.emit('voice.auto-switched', {
            reason: `Detected excitement, matching your energy`,
            newVoice: energeticVoice.name,
          });
        }
      }
    });

    // Switch voice based on language detection
    voiceEventBus.on('language.detected', ({ language }) => {
      if (!this.userPreferences.autoSwitchByContext) return;

      if (this.currentPersona.language !== language) {
        const voiceForLanguage = this.findVoiceByLanguage(language);
        if (voiceForLanguage) {
          this.switchVoice(voiceForLanguage.id);
          voiceEventBus.emit('voice.auto-switched', {
            reason: `Detected ${language}, switching to native speaker`,
            newVoice: voiceForLanguage.name,
          });
        }
      }
    });
  }

  /**
   * Switch to a different voice persona
   */
  switchVoice(personaId: string): void {
    const newPersona = VOICE_PERSONAS[personaId];
    if (!newPersona) {
      console.warn(`[Voice Selection] Unknown persona: ${personaId}`);
      return;
    }

    this.currentPersona = newPersona;
    this.userPreferences.lastUsedVoice = personaId;

    // Emit voice change event
    voiceEventBus.emit('voice.changed', {
      persona: newPersona,
    });

    console.log(`[Voice Selection] Switched to ${newPersona.name} (${newPersona.description})`);
  }

  /**
   * Get current voice persona
   */
  getCurrentPersona(): VoicePersona {
    return this.currentPersona;
  }

  /**
   * Get all available voices
   */
  getAllVoices(): VoicePersona[] {
    return Object.values(VOICE_PERSONAS);
  }

  /**
   * Get voices filtered by criteria
   */
  getVoicesBy(criteria: {
    language?: string;
    gender?: string;
    tone?: string;
    use_case?: string;
  }): VoicePersona[] {
    return this.getAllVoices().filter((voice) => {
      if (criteria.language && voice.language !== criteria.language) return false;
      if (criteria.gender && voice.gender !== criteria.gender) return false;
      if (criteria.tone && voice.tone !== criteria.tone) return false;
      if (criteria.use_case && !voice.use_case.includes(criteria.use_case)) return false;
      return true;
    });
  }

  /**
   * Find voice by tone
   */
  private findVoiceByTone(tone: string): VoicePersona | null {
    const voices = this.getVoicesBy({ 
      tone, 
      language: this.currentPersona.language 
    });
    return voices[0] || null;
  }

  /**
   * Find voice by language
   */
  private findVoiceByLanguage(language: string): VoicePersona | null {
    const voices = this.getVoicesBy({ 
      language,
      tone: this.currentPersona.tone 
    });
    return voices[0] || this.getVoicesBy({ language })[0] || null;
  }

  /**
   * Add voice to favorites
   */
  addToFavorites(personaId: string): void {
    if (!this.userPreferences.favoriteVoices.includes(personaId)) {
      this.userPreferences.favoriteVoices.push(personaId);
    }
  }

  /**
   * Remove voice from favorites
   */
  removeFromFavorites(personaId: string): void {
    this.userPreferences.favoriteVoices = this.userPreferences.favoriteVoices.filter(
      (id) => id !== personaId
    );
  }

  /**
   * Get favorite voices
   */
  getFavoriteVoices(): VoicePersona[] {
    return this.userPreferences.favoriteVoices
      .map((id) => VOICE_PERSONAS[id])
      .filter(Boolean);
  }

  /**
   * Enable/disable automatic context switching
   */
  setAutoSwitching(enabled: boolean): void {
    this.userPreferences.autoSwitchByContext = enabled;
  }

  /**
   * Get voice preferences
   */
  getPreferences() {
    return { ...this.userPreferences };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    voiceEventBus.off('emotion.detected', this.setupContextualSwitching);
    voiceEventBus.off('language.detected', this.setupContextualSwitching);
  }
}

export const voiceSelectionService = new VoiceSelectionService();
