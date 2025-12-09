/**
 * Voice Coach Orchestrator
 * Delegates the full voice AI pipeline to services
 * Acts as a coordinator - doesn't implement logic itself
 */

import { voiceEventBus } from '../voiceEventBus';
import { voiceConfigService } from '../voiceConfigService';
import { SupportedLanguage } from './languageDetectionService';

export class VoiceCoachOrchestrator {
  private isInitialized: boolean = false;
  private currentContext: string = 'general';
  private currentGender: 'male' | 'female' = 'female';
  private currentLanguage: SupportedLanguage = 'en';
  private initPromise: Promise<void> | null = null;

  constructor(initialLanguage: SupportedLanguage = 'en', initialGender: 'male' | 'female' = 'female') {
    this.currentGender = initialGender;
    this.currentLanguage = initialLanguage;
    
    // Initialize asynchronously
    this.initPromise = this.initialize(initialLanguage, initialGender);
  }

  /**
   * Async initialization method
   */
  private async initialize(initialLanguage: SupportedLanguage, initialGender: 'male' | 'female'): Promise<void> {
    try {
      console.log('[Orchestrator] Starting initialization...');
      await this.updateVoiceConfiguration(initialLanguage, 'general', initialGender);
      this.isInitialized = true;
      console.log('[Orchestrator] Initialization complete');
    } catch (error) {
      console.error('[Orchestrator] Initialization failed:', error);
      // Set initialized anyway with fallback voice - don't block the entire feature
      this.isInitialized = true;
      console.warn('[Orchestrator] Continuing with fallback voice configuration');
    }
  }

  /**
   * Ensure orchestrator is initialized before use
   */
  private async ensureInitialized(): Promise<void> {
    if (this.initPromise) {
      try {
        await this.initPromise;
      } catch (error) {
        console.error('[Orchestrator] Initialization promise rejected:', error);
        throw new Error(`Orchestrator initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
    if (!this.isInitialized) {
      throw new Error('Orchestrator failed to initialize - check console for details');
    }
  }

  /**
   * Update voice configuration based on language, context, and gender
   */
  private async updateVoiceConfiguration(
    language: SupportedLanguage, 
    context: string, 
    gender: 'male' | 'female'
  ): Promise<void> {
    try {
      console.log(`[Orchestrator] Updating voice config: ${language}:${context}:${gender}`);
      const voiceId = await voiceConfigService.getVoiceId(language, context, gender);
      console.log(`[Orchestrator] Voice configured: ${voiceId}`);
      
      // Emit voice configuration for TTS service to pick up
      voiceEventBus.emit('voice.changed', { 
        persona: { voice_id: voiceId, language, context, gender }
      });
    } catch (error) {
      console.error('[Orchestrator] Failed to update voice configuration:', error);
      console.warn('[Orchestrator] Continuing with fallback voice');
    }
  }

  /**
   * Set the context for voice selection (meditation, general, etc.)
   */
  async setContext(context: string): Promise<void> {
    await this.ensureInitialized();
    this.currentContext = context;
    
    // Update voice for new context
    await this.updateVoiceConfiguration(this.currentLanguage, context, this.currentGender);
  }

  /**
   * Set gender preference for coach voice
   */
  async setGender(gender: 'male' | 'female'): Promise<void> {
    await this.ensureInitialized();
    this.currentGender = gender;
    
    // Update voice for new gender
    await this.updateVoiceConfiguration(this.currentLanguage, this.currentContext, gender);
  }

  /**
   * Set language manually
   */
  setLanguage(language: SupportedLanguage): void {
    this.currentLanguage = language;
    this.updateVoiceConfiguration(language, this.currentContext, this.currentGender);
  }

  /**
   * Start the voice conversation
   * Emits event that AudioCaptureService will listen to
   */
  async startConversation(): Promise<void> {
    await this.ensureInitialized();

    try {
      console.log('[Orchestrator] Starting conversation...');
      voiceEventBus.emit('conversation.started');
    } catch (error) {
      console.error('[Orchestrator] Failed to start conversation:', error);
      throw error;
    }
  }

  /**
   * Stop the voice conversation
   */
  stopConversation(): void {
    console.log('[Orchestrator] Stopping conversation...');
    voiceEventBus.emit('conversation.ended');
  }

  /**
   * Get current language
   */
  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  /**
   * Cleanup all resources
   */
  cleanup(): void {
    this.isInitialized = false;
    this.initPromise = null;
  }
}