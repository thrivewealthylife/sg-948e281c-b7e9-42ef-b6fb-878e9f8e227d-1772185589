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

export class VoiceCoachOrchestrator {
  private audioCapture: AudioCaptureService;
  private transcription: TranscriptionService;
  private aiResponse: AIResponseService;
  private tts: TTSStreamingService;
  private playback: AudioPlaybackService;
  private emotionDetection: EmotionDetectionService;
  private languageDetection: LanguageDetectionService;
  private isInitialized: boolean = false;

  constructor(initialLanguage: SupportedLanguage = 'en') {
    // Initialize all services
    // They automatically subscribe to the event bus
    this.audioCapture = new AudioCaptureService();
    this.transcription = new TranscriptionService();
    this.aiResponse = new AIResponseService();
    this.tts = new TTSStreamingService();
    this.playback = new AudioPlaybackService();
    this.emotionDetection = new EmotionDetectionService();
    this.languageDetection = new LanguageDetectionService(initialLanguage);

    this.setupIntegrations();
    this.setupErrorHandling();
    this.isInitialized = true;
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
    voiceEventBus.on('language.detected', (data) => {
      const languagePrompt = this.languageDetection.getLanguagePromptEnhancement();
      this.aiResponse.setLanguageContext(languagePrompt);
      
      // Update TTS voice for new language
      const voice = this.languageDetection.getVoiceForLanguage();
      this.tts.setVoiceId(voice);
    });
  }

  /**
   * Start the voice conversation
   */
  async startConversation(): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Orchestrator not initialized');
    }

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
   * Set the base context/persona for the AI
   */
  setContext(context: string): void {
    this.aiResponse.setSystemContext(context);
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
  }
}