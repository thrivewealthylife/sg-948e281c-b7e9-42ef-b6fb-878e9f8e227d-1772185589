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
      console.log('[AudioCapture] Requesting microphone access...');
      
      // Request microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      console.log('[AudioCapture] Microphone access granted, creating MediaRecorder...');

      // Create media recorder
      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: 'audio/webm;codecs=opus',
      });

      this.audioChunks = [];
      this.isRecording = true;
      this.recordingStartTime = Date.now();

      // Handle data available
      this.mediaRecorder.ondataavailable = (event) => {
        console.log('[AudioCapture] Data chunk received:', event.data.size, 'bytes');
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      // Handle recording stop
      this.mediaRecorder.onstop = async () => {
        try {
          const recordingDuration = Date.now() - this.recordingStartTime;
          console.log('[AudioCapture] Recording stopped. Duration:', recordingDuration, 'ms, Chunks:', this.audioChunks.length);
          
          // Check if recording duration is too short
          if (recordingDuration < this.MIN_RECORDING_DURATION) {
            console.warn('[AudioCapture] Recording too short, ignoring');
            voiceEventBus.emit('audio.capture.stopped');
            return;
          }

          const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          console.log('[AudioCapture] Audio blob created:', audioBlob.size, 'bytes');
          
          // Check if audio size is too small
          if (audioBlob.size < this.MIN_AUDIO_SIZE) {
            console.warn('[AudioCapture] Audio size too small, ignoring');
            voiceEventBus.emit('audio.capture.stopped');
            return;
          }

          const arrayBuffer = await audioBlob.arrayBuffer();
          console.log('[AudioCapture] ✅ Emitting captured audio:', arrayBuffer.byteLength, 'bytes');

          // Emit captured audio
          voiceEventBus.emit('audio.captured', arrayBuffer);
          voiceEventBus.emit('audio.capture.stopped');
        } catch (error) {
          console.error('[AudioCapture] Error in onstop:', error);
          voiceEventBus.emit('audio.capture.error', error as Error);
        }
      };

      // Handle errors
      this.mediaRecorder.onerror = (event) => {
        console.error('[AudioCapture] MediaRecorder error:', event);
        voiceEventBus.emit('audio.capture.error', new Error('MediaRecorder error'));
      };

      // Start recording
      this.mediaRecorder.start();
      console.log('[AudioCapture] ✅ Recording started');
      voiceEventBus.emit('audio.capture.started');
    } catch (error) {
      console.error('[AudioCapture] Failed to start recording:', error);
      this.isRecording = false;
      voiceEventBus.emit('audio.capture.error', error as Error);
      throw error;
    }
  }

  /**
   * Stop recording audio
   */
  stopRecording(): void {
    console.log('[AudioCapture] Stop requested. isRecording:', this.isRecording, 'mediaRecorder:', !!this.mediaRecorder);
    
    if (this.mediaRecorder && this.isRecording) {
      console.log('[AudioCapture] Stopping MediaRecorder...');
      this.mediaRecorder.stop();
      this.isRecording = false;

      // Stop all tracks
      if (this.stream) {
        console.log('[AudioCapture] Stopping media tracks...');
        this.stream.getTracks().forEach((track) => {
          console.log('[AudioCapture] Stopping track:', track.kind, track.label);
          track.stop();
        });
        this.stream = null;
      }
      console.log('[AudioCapture] ✅ Recording stopped');
    } else {
      console.warn('[AudioCapture] Stop called but not recording');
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
    console.log('[AudioCapture] Cleanup called');
    this.stopRecording();
    this.audioChunks = [];
    this.mediaRecorder = null;
    this.recordingStartTime = 0;
  }
}