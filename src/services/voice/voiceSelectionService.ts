/**
 * Voice Selection Service
 * Manages voice personas from database (voice_profiles table)
 */

import { voiceEventBus } from '../voiceEventBus';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

// Use voice_profiles table that's configured in admin
type VoiceProfileRow = Database['public']['Tables']['voice_profiles']['Row'];

export interface VoicePersona {
  id: string;
  name: string;
  description: string;
  voiceId: string; // ElevenLabs voice ID from database
  gender: 'male' | 'female' | 'neutral';
  language: 'en' | 'fr' | 'es' | 'ar';
  tone: 'calm' | 'energetic' | 'warm' | 'professional' | 'friendly';
  use_case: string[];
  is_default?: boolean;
}

// Cache for loaded voices
let VOICE_PERSONAS_CACHE: Record<string, VoicePersona> | null = null;

/**
 * Load voice personas from database (voice_profiles table)
 */
async function loadVoicePersonas(): Promise<Record<string, VoicePersona>> {
  // Return cache if available
  if (VOICE_PERSONAS_CACHE) {
    return VOICE_PERSONAS_CACHE;
  }

  try {
    console.log('[Voice Selection] 📥 Loading voices from voice_profiles table...');
    
    const { data, error } = await supabase
      .from('voice_profiles')
      .select('*')
      .eq('is_active', true);

    if (error) {
      console.error('[Voice Selection] ❌ Database error:', error);
      return getFallbackVoices();
    }

    if (!data || data.length === 0) {
      console.warn('[Voice Selection] ⚠️ No voices found in voice_profiles, using fallback');
      return getFallbackVoices();
    }

    console.log('[Voice Selection] ✅ Loaded', data.length, 'voices from voice_profiles');

    // Convert to persona format
    const personas: Record<string, VoicePersona> = {};
    
    data.forEach((voice: VoiceProfileRow) => {
      // Create a unique ID using language-gender-name
      const personaId = `${voice.language}-${voice.gender}-${voice.voice_name?.toLowerCase().replace(/\s+/g, '-')}`;
      
      const persona: VoicePersona = {
        id: personaId,
        name: voice.voice_name || 'Unnamed Voice',
        description: voice.voice_description || '',
        voiceId: voice.voice_id,
        gender: voice.gender as 'male' | 'female' | 'neutral',
        language: voice.language as 'en' | 'fr' | 'es' | 'ar',
        tone: 'friendly', // Default tone, can be extended later
        use_case: [], // Can be extended later
        is_default: false
      };
      
      personas[personaId] = persona;
      
      console.log('[Voice Selection] 🎤 Loaded voice:', {
        id: persona.id,
        name: persona.name,
        voiceId: persona.voiceId,
        language: persona.language,
        gender: persona.gender
      });
    });

    // Set first voice of each language as default
    Object.keys(personas).forEach(id => {
      const persona = personas[id];
      const isFirstOfLanguage = !Object.values(personas).some(
        p => p.language === persona.language && p.is_default
      );
      if (isFirstOfLanguage) {
        persona.is_default = true;
      }
    });

    // Cache the loaded personas
    VOICE_PERSONAS_CACHE = personas;
    
    return personas;
  } catch (error) {
    console.error('[Voice Selection] ❌ Error loading voices:', error);
    return getFallbackVoices();
  }
}

/**
 * Fallback voices if database load fails
 */
function getFallbackVoices(): Record<string, VoicePersona> {
  console.log('[Voice Selection] 🔄 Using fallback voices');
  
  return {
    'en-female-sarah': {
      id: 'en-female-sarah',
      name: 'Sarah (Fallback)',
      description: 'Default fallback voice',
      voiceId: 'EXAVITQu4vr4xnSDxMaL',
      gender: 'female',
      language: 'en',
      tone: 'calm',
      use_case: ['general'],
    }
  };
}

/**
 * Get default voice for language and gender
 */
async function getDefaultVoice(language: string, gender: string): Promise<VoicePersona | null> {
  const personas = await loadVoicePersonas();
  
  // First try: Find voice matching language and gender
  const languageMatch = Object.values(personas).find(
    v => v.language === language && v.gender === gender
  );
  
  if (languageMatch) {
    console.log('[Voice Selection] ✅ Found voice:', languageMatch.name);
    return languageMatch;
  }
  
  // Second try: Find any voice matching language
  const anyLanguageMatch = Object.values(personas).find(
    v => v.language === language
  );
  
  if (anyLanguageMatch) {
    console.log('[Voice Selection] ✅ Found language match:', anyLanguageMatch.name);
    return anyLanguageMatch;
  }
  
  // Third try: Find first default voice
  const anyDefault = Object.values(personas).find(v => v.is_default);
  
  if (anyDefault) {
    console.log('[Voice Selection] ⚠️ Using fallback default:', anyDefault.name);
    return anyDefault;
  }
  
  // Last resort: First voice in list
  const firstVoice = Object.values(personas)[0];
  console.log('[Voice Selection] ⚠️ Using first available voice:', firstVoice?.name);
  return firstVoice || null;
}

export class VoiceSelectionService {
  private currentPersona: VoicePersona | null = null;
  private voicePersonas: Record<string, VoicePersona> = {};
  private initPromise: Promise<void>;
  private isInitialized: boolean = false;
  
  private userPreferences: {
    favoriteVoices: string[];
    lastUsedVoice: string;
    autoSwitchByContext: boolean;
  };

  constructor(initialPersonaId?: string, language: string = 'en', gender: 'male' | 'female' = 'female') {
    this.userPreferences = {
      favoriteVoices: [],
      lastUsedVoice: initialPersonaId || '',
      autoSwitchByContext: true,
    };

    // Load voices asynchronously
    this.initPromise = this.initialize(initialPersonaId, language, gender);
  }

  private async initialize(initialPersonaId: string | undefined, language: string, gender: 'male' | 'female'): Promise<void> {
    console.log('[Voice Selection] 🎬 Initializing with:', { initialPersonaId, language, gender });
    
    try {
      // Load voices from database
      this.voicePersonas = await loadVoicePersonas();
      
      // Set initial persona
      if (initialPersonaId && this.voicePersonas[initialPersonaId]) {
        this.currentPersona = this.voicePersonas[initialPersonaId];
        console.log('[Voice Selection] ✅ Using specified persona:', this.currentPersona.name);
      } else {
        // Get default voice for language/gender
        this.currentPersona = await getDefaultVoice(language, gender);
        
        if (!this.currentPersona) {
          console.error('[Voice Selection] ❌ No voices available!');
          throw new Error('No voice personas available');
        }
        
        console.log('[Voice Selection] ✅ Using default persona:', this.currentPersona.name);
      }

      this.setupContextualSwitching();
      this.isInitialized = true;
      console.log('[Voice Selection] ✅ Initialization complete');
    } catch (error) {
      console.error('[Voice Selection] ❌ Initialization error:', error);
      
      // Set fallback voice to prevent hanging
      this.voicePersonas = getFallbackVoices();
      this.currentPersona = Object.values(this.voicePersonas)[0];
      this.isInitialized = true; // Mark as initialized with fallback
      
      console.warn('[Voice Selection] ⚠️ Using fallback voice due to error:', this.currentPersona?.name);
    }
  }

  /**
   * Wait for initialization to complete
   */
  async waitForInit(): Promise<void> {
    await this.initPromise;
    if (!this.isInitialized) {
      throw new Error('Voice service failed to initialize');
    }
  }

  /**
   * Check if service is ready
   */
  isReady(): boolean {
    return this.isInitialized && this.currentPersona !== null;
  }

  /**
   * Setup automatic voice switching based on context
   */
  private setupContextualSwitching(): void {
    // Switch voice based on detected emotion
    voiceEventBus.on('emotion.detected', ({ emotion, confidence }) => {
      if (!this.userPreferences.autoSwitchByContext || confidence < 0.7) return;

      // Suggest calmer voice for stress/anxiety
      if ((emotion === 'stressed' || emotion === 'anxious') && this.currentPersona?.tone !== 'calm') {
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
      if (emotion === 'excited' && this.currentPersona?.tone !== 'energetic') {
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
    voiceEventBus.on('language.detected', async ({ language }) => {
      if (!this.userPreferences.autoSwitchByContext || !this.currentPersona) return;

      if (this.currentPersona.language !== language) {
        const voiceForLanguage = await this.findVoiceByLanguage(language);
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
    const newPersona = this.voicePersonas[personaId];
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

    console.log(`[Voice Selection] ✅ Switched to ${newPersona.name} (${newPersona.description})`);
  }

  /**
   * Get current voice persona
   */
  getCurrentPersona(): VoicePersona {
    if (!this.isInitialized) {
      throw new Error('Voice service not initialized. Call waitForInit() first.');
    }
    if (!this.currentPersona) {
      throw new Error('No voice persona available');
    }
    return this.currentPersona;
  }

  /**
   * Get all available voices
   */
  getAllVoices(): VoicePersona[] {
    return Object.values(this.voicePersonas);
  }

  /**
   * Refresh voices from database (clears cache)
   */
  async refreshVoices(): Promise<void> {
    console.log('[Voice Selection] 🔄 Refreshing voices from database...');
    VOICE_PERSONAS_CACHE = null;
    this.voicePersonas = await loadVoicePersonas();
    console.log('[Voice Selection] ✅ Voices refreshed');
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
      language: this.currentPersona?.language 
    });
    return voices[0] || null;
  }

  /**
   * Find voice by language
   */
  private async findVoiceByLanguage(language: string): Promise<VoicePersona | null> {
    const voices = this.getVoicesBy({ 
      language,
      tone: this.currentPersona?.tone 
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
      .map((id) => this.voicePersonas[id])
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

// Create singleton instance with async initialization
let voiceSelectionServiceInstance: VoiceSelectionService | null = null;

export async function getVoiceSelectionService(
  personaId?: string,
  language: string = 'en', 
  gender: 'male' | 'female' = 'female'
): Promise<VoiceSelectionService> {
  if (!voiceSelectionServiceInstance) {
    voiceSelectionServiceInstance = new VoiceSelectionService(personaId, language, gender);
    await voiceSelectionServiceInstance.waitForInit();
  }
  return voiceSelectionServiceInstance;
}

// Export singleton for backward compatibility
export const voiceSelectionService = new VoiceSelectionService(undefined, 'en', 'female');

// 🎯 FIX: Ensure singleton is initialized on first import
voiceSelectionService.waitForInit().catch(error => {
  console.error('[Voice Selection] ❌ Singleton initialization failed:', error);
  // Don't throw - allow fallback behavior
});
