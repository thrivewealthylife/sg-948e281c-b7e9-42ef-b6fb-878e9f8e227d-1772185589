/**
 * Voice Coach Orchestrator
 * Wires all voice services together and manages the overall lifecycle
 */

import { AudioCaptureService } from './audioCaptureService';
import { TranscriptionService } from './transcriptionService';
import { AIResponseService } from './aiResponseService';
import { TTSStreamingService } from './ttsStreamingService';
import { AudioPlaybackService } from './audioPlaybackService';
import { voiceEventBus } from '../voiceEventBus';

export class VoiceCoachOrchestrator {
  private audioCapture: AudioCaptureService;
  private transcription: TranscriptionService;
  private aiResponse: AIResponseService;
  private tts: TTSStreamingService;
  private playback: AudioPlaybackService;
  private isInitialized: boolean = false;

  constructor() {
    // Initialize all services
    // They automatically subscribe to the event bus
    this.audioCapture = new AudioCaptureService();
    this.transcription = new TranscriptionService();
    this.aiResponse = new AIResponseService();
    this.tts = new TTSStreamingService();
    this.playback = new AudioPlaybackService();

    this.setupErrorHandling();
    this.isInitialized = true;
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
    this.playback.pause(); // Or stop()
    voiceEventBus.emit('conversation.ended');
  }

  /**
   * Set the context/persona for the AI
   */
  setContext(context: string): void {
    this.aiResponse.setSystemContext(context);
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
    this.isInitialized = false;
  }
}