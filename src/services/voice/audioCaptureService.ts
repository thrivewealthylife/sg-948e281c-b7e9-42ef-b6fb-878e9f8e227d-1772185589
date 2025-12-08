/**
 * Audio Capture Service
 * Handles microphone recording with proper error handling
 */

import { voiceEventBus } from '../voiceEventBus';

export class AudioCaptureService {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private isRecording: boolean = false;

  /**
   * Start recording audio from microphone
   */
  async startRecording(): Promise<void> {
    try {
      // Request microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Create media recorder
      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: 'audio/webm;codecs=opus',
      });

      this.audioChunks = [];
      this.isRecording = true;

      // Handle data available
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      // Handle recording stop
      this.mediaRecorder.onstop = async () => {
        try {
          const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          const arrayBuffer = await audioBlob.arrayBuffer();

          // Emit captured audio
          voiceEventBus.emit('audio.captured', arrayBuffer);
          voiceEventBus.emit('audio.capture.stopped');
        } catch (error) {
          voiceEventBus.emit('audio.capture.error', error as Error);
        }
      };

      // Handle errors
      this.mediaRecorder.onerror = (event) => {
        voiceEventBus.emit('audio.capture.error', new Error('MediaRecorder error'));
      };

      // Start recording
      this.mediaRecorder.start();
      voiceEventBus.emit('audio.capture.started');
    } catch (error) {
      this.isRecording = false;
      voiceEventBus.emit('audio.capture.error', error as Error);
      throw error;
    }
  }

  /**
   * Stop recording audio
   */
  stopRecording(): void {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.isRecording = false;

      // Stop all tracks
      if (this.stream) {
        this.stream.getTracks().forEach((track) => track.stop());
        this.stream = null;
      }
    }
  }

  /**
   * Check if currently recording
   */
  getIsRecording(): boolean {
    return this.isRecording;
  }

  /**
   * Get current recording state
   */
  getState(): 'inactive' | 'recording' | 'paused' {
    if (!this.mediaRecorder) return 'inactive';
    return this.mediaRecorder.state;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopRecording();
    this.audioChunks = [];
    this.mediaRecorder = null;
  }
}