/**
 * TTS Streaming Service
 * Converts text chunks to speech using ElevenLabs with intelligent buffering
 */

import { voiceEventBus } from '../voiceEventBus';
import { voiceConfigService } from '../voiceConfigService';

export class TTSStreamingService {
  private textBuffer: string = '';
  private isSynthesizing: boolean = false;
  private readonly MIN_CHUNK_SIZE = 50; // Minimum characters before synthesizing
  private readonly MAX_CHUNK_SIZE = 200; // Maximum characters per synthesis
  private synthesisQueue: string[] = [];
  private isProcessingQueue: boolean = false;
  private currentVoiceId: string = 'EXAVITQu4vr4xnSDxMaL'; // Fallback default
  private currentLanguage: string = 'en';
  private currentContext: string = 'general';
  private currentGender: string = 'female';

  constructor() {
    // Listen for AI text chunks
    voiceEventBus.on('ai.chunk', this.handleAIChunk.bind(this));
    
    // Listen for cancellation
    voiceEventBus.on('tts.cancelled', this.handleCancellation.bind(this));
  }

  /**
   * Handle AI text chunk
   */
  private async handleAIChunk({
    text,
    isComplete,
  }: {
    text: string;
    isComplete: boolean;
  }): Promise<void> {
    this.textBuffer += text;

    // Synthesize when buffer reaches threshold OR AI is complete
    const shouldSynthesize =
      this.textBuffer.length >= this.MIN_CHUNK_SIZE ||
      (isComplete && this.textBuffer.trim().length > 0);

    if (shouldSynthesize) {
      await this.synthesizeBuffer();
    }

    // Process remaining buffer when AI completes
    if (isComplete && this.textBuffer.trim().length > 0) {
      await this.synthesizeBuffer();
    }
  }

  /**
   * Synthesize text buffer
   */
  private async synthesizeBuffer(): Promise<void> {
    if (this.isSynthesizing || !this.textBuffer.trim()) {
      return;
    }

    try {
      this.isSynthesizing = true;

      // Extract text to synthesize (up to MAX_CHUNK_SIZE)
      let textToSynthesize = this.textBuffer;
      
      if (textToSynthesize.length > this.MAX_CHUNK_SIZE) {
        // Find a good break point (sentence end)
        const breakPoint = this.findBreakPoint(textToSynthesize, this.MAX_CHUNK_SIZE);
        textToSynthesize = textToSynthesize.substring(0, breakPoint);
        this.textBuffer = this.textBuffer.substring(breakPoint);
      } else {
        this.textBuffer = '';
      }

      if (!textToSynthesize.trim()) {
        return;
      }

      // Add to synthesis queue
      this.synthesisQueue.push(textToSynthesize);

      // Process queue if not already processing
      if (!this.isProcessingQueue) {
        await this.processQueue();
      }
    } finally {
      this.isSynthesizing = false;
    }
  }

  /**
   * Set voice configuration (language, context, gender)
   * Automatically fetches the correct voice ID from database
   */
  async setVoiceConfig(language: string, context: string, gender: string): Promise<void> {
    try {
      this.currentLanguage = language;
      this.currentContext = context;
      this.currentGender = gender;
      
      console.log(`[TTS] Fetching voice ID from database for: ${language}:${context}:${gender}`);
      
      // Fetch voice ID from database via voiceConfigService
      const voiceId = await voiceConfigService.getVoiceId(language, context, gender);
      this.currentVoiceId = voiceId;
      
      console.log(`[TTS] ✅ Voice configured from database: ${language}:${context}:${gender} → ${voiceId}`);
    } catch (error) {
      console.error(`[TTS] Error fetching voice config from database:`, error);
      // Use fallback voice ID if database fetch fails
      console.warn(`[TTS] Using fallback voice ID: ${this.currentVoiceId}`);
    }
  }

  /**
   * Set the voice ID directly (legacy method)
   */
  setVoiceId(voiceId: string): void {
    this.currentVoiceId = voiceId;
  }

  /**
   * Process synthesis queue
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.synthesisQueue.length === 0) {
      return;
    }

    this.isProcessingQueue = true;

    while (this.synthesisQueue.length > 0) {
      const text = this.synthesisQueue.shift()!;

      try {
        voiceEventBus.emit('tts.started');

        const response = await fetch('/api/elevenlabs/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            voice_id: this.currentVoiceId, // Use configured voice
          }),
        });

        if (!response.ok) {
          throw new Error(`TTS synthesis failed: ${response.statusText}`);
        }

        const audioBuffer = await response.arrayBuffer();

        // Emit audio chunk for playback
        voiceEventBus.emit('tts.chunk', audioBuffer);
        voiceEventBus.emit('tts.completed');
      } catch (error) {
        console.error('[TTS] Synthesis error:', error);
        voiceEventBus.emit('tts.error', error as Error);
      }
    }

    this.isProcessingQueue = false;
  }

  /**
   * Find a good break point in text (sentence boundary)
   */
  private findBreakPoint(text: string, maxLength: number): number {
    // Look for sentence-ending punctuation
    const sentenceEnd = /[.!?]\s/g;
    let lastMatch = 0;
    let match;

    while ((match = sentenceEnd.exec(text)) !== null) {
      if (match.index >= maxLength) {
        break;
      }
      lastMatch = match.index + match[0].length;
    }

    // If no sentence boundary found, break at word boundary
    if (lastMatch === 0) {
      const wordEnd = text.lastIndexOf(' ', maxLength);
      return wordEnd > 0 ? wordEnd : maxLength;
    }

    return lastMatch;
  }

  /**
   * Handle cancellation (user interruption)
   */
  private handleCancellation(): void {
    this.textBuffer = '';
    this.synthesisQueue = [];
    this.isSynthesizing = false;
    this.isProcessingQueue = false;
  }

  /**
   * Get current buffer size
   */
  getBufferSize(): number {
    return this.textBuffer.length;
  }

  /**
   * Get queue length
   */
  getQueueLength(): number {
    return this.synthesisQueue.length;
  }

  /**
   * Check if currently synthesizing
   */
  getIsSynthesizing(): boolean {
    return this.isSynthesizing || this.isProcessingQueue;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.textBuffer = '';
    this.synthesisQueue = [];
    this.isSynthesizing = false;
    this.isProcessingQueue = false;
    voiceEventBus.off('ai.chunk', this.handleAIChunk.bind(this));
    voiceEventBus.off('tts.cancelled', this.handleCancellation.bind(this));
  }
}