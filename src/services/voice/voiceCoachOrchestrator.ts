/**
 * Voice Coach Orchestrator
 * Wires all voice services together and manages the overall lifecycle
 */

import { AudioCaptureService } from './audioCaptureService';
import { TranscriptionService } from './transcriptionService';
import { AIResponseService } from './aiResponseService';
import { TTSStreamingService } from './ttsStreamingService';
import { AudioPlaybackService } from './audioPlaybackService';
import { EmotionDetectionService } from './emotionDetectionService';
import { LanguageDetectionService, SupportedLanguage } from './languageDetectionService';
import { voiceEventBus } from '../voiceEventBus';
import { voiceConfigService } from '../voiceConfigService';

export class VoiceCoachOrchestrator {
  private audioCapture: AudioCaptureService;
  private transcription: TranscriptionService;
  private aiResponse: AIResponseService;
  private tts: TTSStreamingService;
  private playback: AudioPlaybackService;
  private emotionDetection: EmotionDetectionService;
  private languageDetection: LanguageDetectionService;
  private isInitialized: boolean = false;
  private currentContext: string = 'general'; // meditation, affirmation, visualization, etc.
  private currentGender: 'male' | 'female' = 'female';
  private initPromise: Promise<void> | null = null;

  constructor(initialLanguage: SupportedLanguage = 'en', initialGender: 'male' | 'female' = 'female') {
    // Initialize all services
    // They automatically subscribe to the event bus
    this.audioCapture = new AudioCaptureService();
    this.transcription = new TranscriptionService();
    this.aiResponse = new AIResponseService();
    this.tts = new TTSStreamingService();
    this.playback = new AudioPlaybackService();
    this.emotionDetection = new EmotionDetectionService();
    this.languageDetection = new LanguageDetectionService(initialLanguage);
    this.currentGender = initialGender;

    this.setupIntegrations();
    this.setupErrorHandling();
    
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
   * Setup integrations between emotion/language detection and AI responses
   */
  private setupIntegrations(): void {
    // Enhance AI prompts with emotion awareness
    voiceEventBus.on('emotion.detected', (emotion) => {
      const emotionPrompt = this.emotionDetection.getEmotionAwarePrompt();
      this.aiResponse.setEmotionContext(emotionPrompt);
    });

    // Enhance AI prompts with language awareness
    voiceEventBus.on('language.detected', async (data) => {
      const languagePrompt = this.languageDetection.getLanguagePromptEnhancement();
      this.aiResponse.setLanguageContext(languagePrompt);
      
      // Update voice for new language
      await this.updateVoiceConfiguration(data.language, this.currentContext, this.currentGender);
    });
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
      await this.tts.setVoiceConfig(language, context, gender);
      console.log(`[Orchestrator] Voice updated successfully`);
    } catch (error) {
      console.error('[Orchestrator] Failed to update voice configuration:', error);
      console.warn('[Orchestrator] Continuing with fallback voice');
      // Don't throw - allow initialization to continue with fallback voice
    }
  }

  /**
   * Set the context for voice selection (meditation, general, etc.)
   */
  async setContext(context: string): Promise<void> {
    await this.ensureInitialized();
    this.currentContext = context;
    this.aiResponse.setSystemContext(context);
    
    // Update voice for new context
    const currentLanguage = this.languageDetection.getCurrentLanguageCode();
    await this.updateVoiceConfiguration(currentLanguage, context, this.currentGender);
  }

  /**
   * Set gender preference for coach voice
   */
  async setGender(gender: 'male' | 'female'): Promise<void> {
    await this.ensureInitialized();
    this.currentGender = gender;
    
    // Update voice for new gender
    const currentLanguage = this.languageDetection.getCurrentLanguageCode();
    await this.updateVoiceConfiguration(currentLanguage, this.currentContext, gender);
  }

  /**
   * Start the voice conversation
   */
  async startConversation(): Promise<void> {
    await this.ensureInitialized();

    try {
      voiceEventBus.emit('conversation.started');
      await this.audioCapture.startRecording();
    } catch (error) {
      console.error('[Orchestrator] Failed to start conversation:', error);
      throw error;
    }
  }

  /**
   * Stop the voice conversation
   */
  stopConversation(): void {
    this.audioCapture.stopRecording();
    this.playback.pause();
    voiceEventBus.emit('conversation.ended');
  }

  /**
   * Set language manually (overrides auto-detection)
   */
  setLanguage(language: SupportedLanguage): void {
    this.languageDetection.setLanguage(language);
  }

  /**
   * Enable/disable language auto-detection
   */
  setLanguageDetection(enabled: boolean): void {
    this.languageDetection.setDetectionEnabled(enabled);
  }

  /**
   * Get current emotion state
   */
  getCurrentEmotion() {
    return this.emotionDetection.getCurrentEmotion();
  }

  /**
   * Get current language
   */
  getCurrentLanguage(): SupportedLanguage {
    return this.languageDetection.getCurrentLanguageCode();
  }

  /**
   * Get emotion trend over recent interactions
   */
  getEmotionTrend() {
    return this.emotionDetection.getEmotionTrend();
  }

  /**
   * Get language detection confidence
   */
  getLanguageDetectionTrend() {
    return this.languageDetection.getDetectionTrend();
  }

  /**
   * Setup global error handling and logging
   */
  private setupErrorHandling(): void {
    // Transcription errors
    voiceEventBus.on('transcription.error', (error) => {
      console.error('[Orchestrator] Transcription error:', error);
      // Could trigger a UI notification or fallback to text mode
    });

    // AI errors
    voiceEventBus.on('ai.error', (error) => {
      console.error('[Orchestrator] AI error:', error);
      // Could play an error sound or message
    });

    // TTS errors
    voiceEventBus.on('tts.error', (error) => {
      console.error('[Orchestrator] TTS error:', error);
    });

    // Playback errors
    voiceEventBus.on('playback.error', (error) => {
      console.error('[Orchestrator] Playback error:', error);
    });
  }

  /**
   * Cleanup all resources
   */
  cleanup(): void {
    this.audioCapture.cleanup();
    this.transcription.cleanup();
    this.aiResponse.cleanup();
    this.tts.cleanup();
    this.playback.cleanup();
    this.emotionDetection.cleanup();
    this.languageDetection.cleanup();
    this.isInitialized = false;
    this.initPromise = null;
  }
}