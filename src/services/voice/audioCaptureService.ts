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
  private recordingStartTime: number = 0;
  private readonly MIN_RECORDING_DURATION = 500; // Minimum 500ms recording
  private readonly MIN_AUDIO_SIZE = 1024; // Minimum 1KB audio data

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
      this.recordingStartTime = Date.now();

      // Handle data available
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      // Handle recording stop
      this.mediaRecorder.onstop = async () => {
        try {
          const recordingDuration = Date.now() - this.recordingStartTime;
          
          // Check if recording duration is too short
          if (recordingDuration < this.MIN_RECORDING_DURATION) {
            console.warn('[AudioCapture] Recording too short, ignoring');
            voiceEventBus.emit('audio.capture.stopped');
            return;
          }

          const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          
          // Check if audio size is too small
          if (audioBlob.size < this.MIN_AUDIO_SIZE) {
            console.warn('[AudioCapture] Audio size too small, ignoring');
            voiceEventBus.emit('audio.capture.stopped');
            return;
          }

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
    this.recordingStartTime = 0;
  }
}