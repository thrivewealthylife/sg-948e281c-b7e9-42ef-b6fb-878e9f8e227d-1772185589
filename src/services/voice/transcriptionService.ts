/**
 * Transcription Service
 * Converts audio to text using OpenAI Whisper
 */

import { voiceEventBus } from '../voiceEventBus';

export class TranscriptionService {
  private isProcessing: boolean = false;

  constructor() {
    // Listen for captured audio
    voiceEventBus.on('audio.captured', this.handleAudioCaptured.bind(this));
  }

  /**
   * Handle captured audio buffer
   */
  private async handleAudioCaptured(audioBuffer: ArrayBuffer): Promise<void> {
    if (this.isProcessing) {
      console.warn('[Transcription] Already processing audio, ignoring new capture');
      return;
    }

    // Validate audio buffer size
    if (audioBuffer.byteLength < 1024) {
      console.warn('[Transcription] Audio buffer too small, skipping transcription');
      return;
    }

    try {
      this.isProcessing = true;
      voiceEventBus.emit('transcription.started');

      // Convert ArrayBuffer to Blob with correct MIME type
      const audioBlob = new Blob([audioBuffer], { type: 'audio/webm;codecs=opus' });

      // Create FormData for API request
      const formData = new FormData();
      formData.append('file', audioBlob, 'audio.webm'); // ✅ Proper filename with extension
      formData.append('model', 'whisper-1');
      formData.append('language', 'en'); // Can be made dynamic

      console.log('[Transcription] Sending audio:', {
        size: audioBlob.size,
        type: audioBlob.type,
        filename: 'audio.webm'
      });

      // Send to transcription API
      const response = await fetch('/api/openai/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Transcription failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();

      if (!data.text || data.text.trim().length === 0) {
        console.warn('[Transcription] Empty transcription result - user may not have spoken');
        // Don't emit error, just silently ignore empty transcriptions
        return;
      }

      console.log('[Transcription] ✅ Transcription complete:', data.text.substring(0, 50));

      // Emit transcription result
      // The orchestrator mode determines what happens next:
      // - transcription-only: UI picks this up and shows in input
      // - full-conversation: AIResponseService picks this up and continues pipeline
      voiceEventBus.emit('transcription.completed', {
        text: data.text.trim(),
        language: data.language || 'en',
      });
    } catch (error) {
      console.error('[Transcription] Error:', error);
      
      // Only emit error if it's not an empty transcription issue
      if (error instanceof Error && !error.message.includes('Empty transcription')) {
        voiceEventBus.emit('transcription.error', error as Error);
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Manual transcription (for testing)
   */
  async transcribe(audioBuffer: ArrayBuffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const handleComplete = ({ text }: { text: string }) => {
        voiceEventBus.off('transcription.completed', handleComplete);
        voiceEventBus.off('transcription.error', handleError);
        resolve(text);
      };

      const handleError = (error: Error) => {
        voiceEventBus.off('transcription.completed', handleComplete);
        voiceEventBus.off('transcription.error', handleError);
        reject(error);
      };

      voiceEventBus.once('transcription.completed', handleComplete);
      voiceEventBus.once('transcription.error', handleError);

      this.handleAudioCaptured(audioBuffer);
    });
  }

  /**
   * Check if currently processing
   */
  getIsProcessing(): boolean {
    return this.isProcessing;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.isProcessing = false;
    voiceEventBus.off('audio.captured', this.handleAudioCaptured.bind(this));
  }
}