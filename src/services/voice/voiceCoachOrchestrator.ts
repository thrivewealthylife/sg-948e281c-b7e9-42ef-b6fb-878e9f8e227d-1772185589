/**
 * Voice Coach Orchestrator
 * Delegates the full voice AI pipeline to services
 * Acts as a coordinator - doesn't implement logic itself
 */

import { voiceEventBus } from '../voiceEventBus';
import { voiceConfigService } from '../voiceConfigService';
import { SupportedLanguage } from './languageDetectionService';
import { AudioCaptureService } from './audioCaptureService';
import { TranscriptionService } from './transcriptionService';
import { AIResponseService } from './aiResponseService';
import { TTSStreamingService } from './ttsStreamingService';
import { AudioPlaybackService } from './audioPlaybackService';

export type VoiceMode = 'transcription-only' | 'full-conversation';

export class VoiceCoachOrchestrator {
  private isInitialized: boolean = false;
  private currentContext: string = 'general';
  private currentGender: 'male' | 'female' = 'female';
  private currentLanguage: SupportedLanguage = 'en';
  private initPromise: Promise<void> | null = null;
  private currentMode: VoiceMode = 'full-conversation';
  
  // Voice services (lazy initialized)
  private audioCaptureService?: AudioCaptureService;
  private transcriptionService?: TranscriptionService;
  private aiResponseService?: AIResponseService;
  private ttsStreamingService?: TTSStreamingService;
  private audioPlaybackService?: AudioPlaybackService;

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
      
      // Initialize all voice services
      this.audioCaptureService = new AudioCaptureService();
      this.transcriptionService = new TranscriptionService();
      this.aiResponseService = new AIResponseService();
      this.ttsStreamingService = new TTSStreamingService();
      this.audioPlaybackService = new AudioPlaybackService();
      
      console.log('[Orchestrator] ✅ All services initialized');
      
      // Configure voice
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
      console.log(`[Orchestrator] Fetching voice config from database: ${language}:${context}:${gender}`);
      
      // Get voice configuration from database
      const voiceId = await voiceConfigService.getVoiceId(language, context, gender);
      console.log(`[Orchestrator] Voice ID from database: ${voiceId}`);
      
      // Configure TTS service with database voice configuration
      if (this.ttsStreamingService) {
        console.log(`[Orchestrator] Configuring TTS service with: ${language}:${context}:${gender}`);
        await this.ttsStreamingService.setVoiceConfig(language, context, gender);
      }
      
      // Emit voice configuration for other services
      voiceEventBus.emit('voice.changed', { 
        persona: { voice_id: voiceId, language, context, gender }
      });
      
      console.log(`[Orchestrator] ✅ Voice configured from database: ${voiceId}`);
    } catch (error) {
      console.error('[Orchestrator] Failed to fetch voice configuration from database:', error);
      console.warn('[Orchestrator] Using fallback voice configuration');
      
      // If database fetch fails, still try to configure TTS with fallback
      if (this.ttsStreamingService) {
        try {
          await this.ttsStreamingService.setVoiceConfig(language, context, gender);
        } catch (ttsError) {
          console.error('[Orchestrator] TTS fallback configuration also failed:', ttsError);
        }
      }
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
   * Set user ID for AI context
   */
  setUserId(userId: string): void {
    if (this.aiResponseService) {
      this.aiResponseService.setUserId(userId);
    }
  }

  /**
   * Get current voice configuration
   */
  getVoiceConfig(): {
    language: SupportedLanguage;
    context: string;
    gender: 'male' | 'female';
  } {
    return {
      language: this.currentLanguage,
      context: this.currentContext,
      gender: this.currentGender
    };
  }

  /**
   * Start transcription-only mode (for voice-to-text input)
   * Captures and transcribes, then stops (no AI response or TTS)
   */
  async startTranscriptionOnly(): Promise<void> {
    await this.ensureInitialized();

    try {
      console.log('[Orchestrator] Starting transcription-only mode...');
      console.log('[Orchestrator] Voice config:', this.getVoiceConfig());
      this.currentMode = 'transcription-only';
      
      if (!this.audioCaptureService) {
        throw new Error('Audio capture service not initialized');
      }
      
      // Start recording
      await this.audioCaptureService.startRecording();
      voiceEventBus.emit('audio.capture.started');
      
      console.log('[Orchestrator] ✅ Transcription-only mode started');
    } catch (error) {
      console.error('[Orchestrator] Failed to start transcription-only:', error);
      this.currentMode = 'full-conversation';
      throw error;
    }
  }

  /**
   * Stop transcription (for transcription-only mode)
   */
  stopTranscription(): void {
    console.log('[Orchestrator] Stopping transcription...');
    
    if (this.audioCaptureService) {
      this.audioCaptureService.stopRecording();
    }
    
    this.currentMode = 'full-conversation';
  }

  /**
   * Start the full voice conversation
   * Emits event that triggers the complete pipeline
   */
  async startConversation(): Promise<void> {
    await this.ensureInitialized();

    try {
      console.log('[Orchestrator] Starting full conversation...');
      console.log('[Orchestrator] Voice config:', this.getVoiceConfig());
      this.currentMode = 'full-conversation';
      
      if (!this.audioCaptureService) {
        throw new Error('Audio capture service not initialized');
      }
      
      // Start recording
      await this.audioCaptureService.startRecording();
      voiceEventBus.emit('conversation.started');
      
      console.log('[Orchestrator] ✅ Full conversation started');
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
    
    if (this.audioCaptureService) {
      this.audioCaptureService.stopRecording();
    }
    
    if (this.audioPlaybackService) {
      this.audioPlaybackService.stop();
    }
    
    voiceEventBus.emit('conversation.ended');
    this.currentMode = 'full-conversation';
  }

  /**
   * Get current mode
   */
  getCurrentMode(): VoiceMode {
    return this.currentMode;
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
    console.log('[Orchestrator] Cleanup called');
    
    // Cleanup all services
    this.audioCaptureService?.cleanup();
    this.transcriptionService?.cleanup();
    this.aiResponseService?.cleanup();
    this.ttsStreamingService?.cleanup();
    this.audioPlaybackService?.cleanup();
    
    this.isInitialized = false;
    this.initPromise = null;
  }
}