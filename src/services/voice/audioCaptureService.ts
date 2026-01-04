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
  private readonly MIN_RECORDING_DURATION = 2000; // Minimum 2 seconds recording (increased for Whisper)
  private readonly MIN_AUDIO_SIZE = 1024; // Minimum 1KB audio data
  
  // 🎯 NEW: Voice Activity Detection (VAD) properties
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private silenceTimeout: NodeJS.Timeout | null = null;
  private readonly SILENCE_THRESHOLD = 0.012; // Volume threshold for silence detection (increased from 0.005)
  private readonly SILENCE_DURATION = 1200; // Stop after 1.2 seconds of silence (increased from 800)
  private readonly MAX_RECORDING_DURATION = 30000; // Max 30 seconds
  private maxDurationTimeout: NodeJS.Timeout | null = null;

  /**
   * Start recording audio from microphone
   */
  async startRecording(): Promise<void> {
    try {
      // Ensure clean state before starting
      if (this.mediaRecorder || this.stream) {
        console.log('[AudioCapture] Cleaning up previous session before starting new one...');
        this.cleanup();
      }

      console.log('[AudioCapture] ========== STARTING RECORDING ==========');
      console.log('[AudioCapture] Initial state:', {
        hasMediaRecorder: !!this.mediaRecorder,
        hasStream: !!this.stream,
        isRecording: this.isRecording
      });
      
      console.log('[AudioCapture] Requesting microphone access...');
      
      // Request microphone access
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        console.log('[AudioCapture] ✅ Microphone access granted');
      } catch (micError) {
        console.error('[AudioCapture] ❌ Microphone access DENIED:', micError);
        throw new Error(`Microphone access denied: ${micError instanceof Error ? micError.message : 'Unknown error'}`);
      }

      console.log('[AudioCapture] Creating MediaRecorder...');

      const mimeType = this.getSupportedMimeType();
      console.log('[AudioCapture] Using MIME type:', mimeType);

      try {
        this.mediaRecorder = new MediaRecorder(this.stream, {
          mimeType: mimeType,
        });
        console.log('[AudioCapture] ✅ MediaRecorder created successfully');
      } catch (recorderError) {
        console.error('[AudioCapture] ❌ MediaRecorder creation failed:', recorderError);
        // Clean up stream
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop());
          this.stream = null;
        }
        throw new Error(`Failed to create MediaRecorder: ${recorderError instanceof Error ? recorderError.message : 'Unknown error'}`);
      }

      this.audioChunks = [];
      
      // Set recording flag BEFORE initializing VAD
      this.isRecording = true;
      this.recordingStartTime = Date.now();
      
      console.log('[AudioCapture] Recording flag set to TRUE');

      // Initialize Voice Activity Detection
      try {
        await this.initializeVAD();
        console.log('[AudioCapture] ✅ VAD initialized');
      } catch (vadError) {
        console.warn('[AudioCapture] ⚠️ VAD initialization failed, continuing without it:', vadError);
        // Continue without VAD - not critical
      }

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
          
          // CRITICAL: Reset recording flag immediately
          this.isRecording = false;
          
          // Cleanup VAD
          this.cleanupVAD();
          
          // Check if recording duration is too short
          if (recordingDuration < this.MIN_RECORDING_DURATION) {
            console.warn('[AudioCapture] Recording too short, ignoring');
            voiceEventBus.emit('audio.capture.stopped');
            return;
          }

          const audioBlob = new Blob(this.audioChunks, { type: mimeType });
          console.log('[AudioCapture] Audio blob created:', audioBlob.size, 'bytes, type:', audioBlob.type);
          
          // Check if audio size is too small
          if (audioBlob.size < this.MIN_AUDIO_SIZE) {
            console.warn('[AudioCapture] Audio size too small, ignoring');
            voiceEventBus.emit('audio.capture.stopped');
            return;
          }

          const arrayBuffer = await audioBlob.arrayBuffer();
          console.log('[AudioCapture] ✅ Emitting captured audio:', arrayBuffer.byteLength, 'bytes');

          // Emit captured audio with MIME type info
          voiceEventBus.emit('audio.captured', { buffer: arrayBuffer, mimeType });
          voiceEventBus.emit('audio.capture.stopped');
        } catch (error) {
          console.error('[AudioCapture] Error in onstop:', error);
          this.isRecording = false;
          voiceEventBus.emit('audio.capture.error', error as Error);
        }
      };

      // Handle errors
      this.mediaRecorder.onerror = (event) => {
        console.error('[AudioCapture] MediaRecorder error:', event);
        this.isRecording = false;
        voiceEventBus.emit('audio.capture.error', new Error('MediaRecorder error'));
      };

      // Start recording
      console.log('[AudioCapture] Starting MediaRecorder...');
      try {
        this.mediaRecorder.start();
        console.log('[AudioCapture] ✅ MediaRecorder.start() called successfully');
      } catch (startError) {
        console.error('[AudioCapture] ❌ MediaRecorder.start() failed:', startError);
        this.isRecording = false;
        throw new Error(`Failed to start recording: ${startError instanceof Error ? startError.message : 'Unknown error'}`);
      }
      
      // Verify recording actually started
      await new Promise(resolve => setTimeout(resolve, 100));
      
      console.log('[AudioCapture] ✅ ========== RECORDING STARTED ==========');
      console.log('[AudioCapture] Final state verification:', {
        isRecording: this.isRecording,
        mediaRecorderState: this.mediaRecorder?.state,
        hasStream: !!this.stream,
        streamActive: this.stream?.active,
        trackCount: this.stream?.getTracks().length
      });
      
      voiceEventBus.emit('audio.capture.started');
      
      // Start silence detection
      this.startSilenceDetection();
      
      // Set max recording duration timeout
      this.maxDurationTimeout = setTimeout(() => {
        console.log('[AudioCapture] Max recording duration reached, auto-stopping...');
        this.stopRecording();
      }, this.MAX_RECORDING_DURATION);
      
    } catch (error) {
      console.error('[AudioCapture] ❌ ========== RECORDING START FAILED ==========');
      console.error('[AudioCapture] Error:', error);
      this.isRecording = false;
      
      // Clean up any partial state
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
      }
      if (this.mediaRecorder) {
        this.mediaRecorder = null;
      }
      
      voiceEventBus.emit('audio.capture.error', error as Error);
      throw error;
    }
  }

  /**
   * ✅ NEW: Get best supported MIME type for recording
   */
  private getSupportedMimeType(): string {
    const types = [
      'audio/webm',
      'audio/webm;codecs=opus',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }

    // Fallback to default
    return 'audio/webm';
  }

  /**
   * 🎯 NEW: Initialize Voice Activity Detection
   */
  private async initializeVAD(): Promise<void> {
    if (!this.stream) return;

    try {
      // Create audio context for analysis
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create analyser node
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.8;

      // Connect stream to analyser
      const source = this.audioContext.createMediaStreamSource(this.stream);
      source.connect(this.analyser);

      console.log('[AudioCapture] ✅ VAD initialized');
    } catch (error) {
      console.error('[AudioCapture] Failed to initialize VAD:', error);
      // Continue without VAD
    }
  }

  /**
   * 🎯 NEW: Start silence detection loop
   */
  private startSilenceDetection(): void {
    if (!this.analyser) {
      console.warn('[AudioCapture] VAD not initialized, skipping silence detection');
      return;
    }

    console.log('[AudioCapture] 🎧 Starting silence detection with settings:', {
      threshold: this.SILENCE_THRESHOLD,
      duration: this.SILENCE_DURATION,
      minRecording: this.MIN_RECORDING_DURATION
    });

    // 🎯 FIX: Add 3-second grace period before starting silence detection
    console.log('[AudioCapture] ⏳ Grace period: 3 seconds before silence detection starts...');
    
    setTimeout(() => {
      console.log('[AudioCapture] ✅ Grace period complete - now detecting silence');
      this.runSilenceDetection();
    }, 3000); // 3 second grace period
  }

  /**
   * 🎯 NEW: Extracted silence detection loop
   */
  private runSilenceDetection(): void {
    if (!this.analyser || !this.isRecording) {
      console.log('[AudioCapture] Silence detection aborted - not recording');
      return;
    }

    let frameCount = 0;

    const checkSilence = () => {
      if (!this.isRecording || !this.analyser) {
        console.log('[AudioCapture] 🛑 Stopping silence detection - recording ended');
        return;
      }

      frameCount++;

      // Get current audio level
      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      this.analyser.getByteTimeDomainData(dataArray);

      // Calculate RMS (Root Mean Square) for volume level
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sum += normalized * normalized;
      }
      const rms = Math.sqrt(sum / bufferLength);

      // 🎯 NEW: Emit audio level for visualization
      voiceEventBus.emit('audio.input.level', { level: rms });

      // Check if speaking or silent
      const isSpeaking = rms > this.SILENCE_THRESHOLD;

      // Log every 60 frames (~1 second at 60fps)
      if (frameCount % 60 === 0) {
        console.log('[AudioCapture] 📊 VAD status:', {
          rms: rms.toFixed(4),
          threshold: this.SILENCE_THRESHOLD,
          isSpeaking,
          hasSilenceTimeout: !!this.silenceTimeout
        });
      }

      if (isSpeaking) {
        // Reset silence timeout if speaking
        if (this.silenceTimeout) {
          console.log('[AudioCapture] 🗣️ Speech detected, resetting silence timer');
          clearTimeout(this.silenceTimeout);
          this.silenceTimeout = null;
        }
      } else {
        // Start silence timeout if not already started
        if (!this.silenceTimeout) {
          const recordingDuration = Date.now() - this.recordingStartTime;
          console.log('[AudioCapture] 🤫 Silence started, setting timeout...', {
            currentDuration: recordingDuration,
            minRequired: this.MIN_RECORDING_DURATION
          });
          
          this.silenceTimeout = setTimeout(() => {
            const finalDuration = Date.now() - this.recordingStartTime;
            console.log('[AudioCapture] ⏱️ Silence timeout fired after 1.2s', {
              totalDuration: finalDuration,
              minRequired: this.MIN_RECORDING_DURATION,
              willStop: finalDuration >= this.MIN_RECORDING_DURATION
            });
            
            // Only auto-stop if recording is long enough
            if (finalDuration >= this.MIN_RECORDING_DURATION) {
              console.log('[AudioCapture] 🤫 Silence detected, auto-stopping...');
              this.stopRecording();
            } else {
              const remaining = this.MIN_RECORDING_DURATION - finalDuration;
              console.log('[AudioCapture] ⏭️ Recording too short, need', Math.ceil(remaining / 1000), 'more seconds...');
              this.silenceTimeout = null;
            }
          }, this.SILENCE_DURATION);
        }
      }

      // Continue checking
      if (this.isRecording) {
        requestAnimationFrame(checkSilence);
      }
    };

    // Start the detection loop
    requestAnimationFrame(checkSilence);
    console.log('[AudioCapture] ✅ Silence detection loop started');
  }

  /**
   * 🎯 NEW: Cleanup VAD resources
   */
  private cleanupVAD(): void {
    if (this.silenceTimeout) {
      clearTimeout(this.silenceTimeout);
      this.silenceTimeout = null;
    }

    if (this.maxDurationTimeout) {
      clearTimeout(this.maxDurationTimeout);
      this.maxDurationTimeout = null;
    }

    if (this.audioContext) {
      this.audioContext.close().catch(console.error);
      this.audioContext = null;
    }

    this.analyser = null;
  }

  /**
   * Stop recording audio
   */
  stopRecording(): void {
    console.log('[AudioCapture] Stop requested. isRecording:', this.isRecording, 'mediaRecorder:', !!this.mediaRecorder);
    
    if (!this.isRecording && !this.mediaRecorder) {
      console.warn('[AudioCapture] Nothing to stop - already inactive');
      return;
    }

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      console.log('[AudioCapture] Stopping MediaRecorder...');
      try {
        this.mediaRecorder.stop();
      } catch (error) {
        console.error('[AudioCapture] Error stopping MediaRecorder:', error);
        this.isRecording = false;
      }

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
      console.warn('[AudioCapture] MediaRecorder not in active state:', this.mediaRecorder?.state);
      // Force cleanup if state is inconsistent
      this.isRecording = false;
      this.cleanupVAD();
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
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
   * Get current recording duration
   */
  getRecordingDuration(): number {
    if (!this.isRecording) return 0;
    return Date.now() - this.recordingStartTime;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    console.log('[AudioCapture] Cleanup called');
    
    // Stop recording if active
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch (error) {
        console.error('[AudioCapture] Error stopping MediaRecorder during cleanup:', error);
      }
    }
    
    // Stop all media tracks
    if (this.stream) {
      this.stream.getTracks().forEach(track => {
        try {
          track.stop();
        } catch (error) {
          console.error('[AudioCapture] Error stopping track during cleanup:', error);
        }
      });
      this.stream = null;
    }
    
    // Cleanup VAD
    this.cleanupVAD();
    
    // Reset all state
    this.isRecording = false;
    this.audioChunks = [];
    this.mediaRecorder = null;
    this.recordingStartTime = 0;
    
    console.log('[AudioCapture] ✅ Cleanup complete');
  }
}

export const audioCaptureService = new AudioCaptureService();
