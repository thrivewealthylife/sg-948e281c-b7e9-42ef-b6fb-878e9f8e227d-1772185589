/**
 * Audio Playback Service
 * Manages audio playback queue with seamless transitions
 */

import { voiceEventBus } from '../voiceEventBus';

interface AudioQueueItem {
  buffer: ArrayBuffer;
  index: number;
}

export class AudioPlaybackService {
  private audioContext: AudioContext | null = null;
  private audioQueue: AudioQueueItem[] = [];
  private isPlaying: boolean = false;
  private isPaused: boolean = false;
  private currentSource: AudioBufferSourceNode | null = null;
  private nextIndex: number = 0;

  constructor() {
    // Listen for audio chunks
    voiceEventBus.on('tts.chunk', this.handleAudioChunk.bind(this));
    
    // Listen for playback controls
    voiceEventBus.on('playback.stopped', this.handleStop.bind(this));
    voiceEventBus.on('ai.interrupted', this.handleInterruption.bind(this));
  }

  /**
   * Handle incoming audio chunk
   */
  private async handleAudioChunk(audioBuffer: ArrayBuffer): Promise<void> {
    // Add to queue
    this.audioQueue.push({
      buffer: audioBuffer,
      index: this.nextIndex++,
    });

    // Start playback if not already playing
    if (!this.isPlaying && !this.isPaused) {
      await this.playQueue();
    }
  }

  /**
   * Play audio queue
   */
  private async playQueue(): Promise<void> {
    if (this.audioQueue.length === 0) {
      this.isPlaying = false;
      voiceEventBus.emit('playback.ended');
      return;
    }

    this.isPlaying = true;
    voiceEventBus.emit('playback.started');

    try {
      // Initialize audio context if needed
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      // Resume context if suspended (for iOS/Safari)
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      while (this.audioQueue.length > 0 && !this.isPaused) {
        const item = this.audioQueue.shift()!;

        try {
          // Decode audio data
          const decodedBuffer = await this.audioContext.decodeAudioData(
            item.buffer.slice(0) // Clone buffer to avoid detached ArrayBuffer errors
          );

          // Create audio source
          const source = this.audioContext.createBufferSource();
          source.buffer = decodedBuffer;
          source.connect(this.audioContext.destination);

          this.currentSource = source;

          voiceEventBus.emit('playback.chunk.started', { chunkIndex: item.index });

          // Wait for audio to finish
          await new Promise<void>((resolve, reject) => {
            source.onended = () => {
              voiceEventBus.emit('playback.chunk.ended', { chunkIndex: item.index });
              resolve();
            };

            source.start(0);
          });

          this.currentSource = null;
        } catch (error) {
          console.error('[Playback] Error playing chunk:', error);
          voiceEventBus.emit('playback.error', error as Error);
        }
      }

      // Check if there are more items in queue
      if (this.audioQueue.length > 0) {
        await this.playQueue();
      } else {
        this.isPlaying = false;
        voiceEventBus.emit('playback.ended');
      }
    } catch (error) {
      console.error('[Playback] Error:', error);
      this.isPlaying = false;
      voiceEventBus.emit('playback.error', error as Error);
    }
  }

  /**
   * Pause playback
   */
  pause(): void {
    if (this.isPlaying && !this.isPaused) {
      this.isPaused = true;
      
      if (this.currentSource) {
        this.currentSource.stop();
        this.currentSource = null;
      }

      voiceEventBus.emit('playback.paused');
    }
  }

  /**
   * Resume playback
   */
  async resume(): Promise<void> {
    if (this.isPaused) {
      this.isPaused = false;
      voiceEventBus.emit('playback.resumed');
      await this.playQueue();
    }
  }

  /**
   * Stop playback immediately (public method)
   */
  stop(): void {
    this.handleStop();
    voiceEventBus.emit('playback.stopped');
  }

  /**
   * Stop playback and clear queue
   */
  private handleStop(): void {
    this.isPaused = false;
    this.isPlaying = false;
    this.audioQueue = [];

    if (this.currentSource) {
      this.currentSource.stop();
      this.currentSource = null;
    }
  }

  /**
   * Handle interruption (user speaks while AI is playing)
   */
  private handleInterruption(): void {
    this.handleStop();
    voiceEventBus.emit('tts.cancelled');
  }

  /**
   * Get queue length
   */
  getQueueLength(): number {
    return this.audioQueue.length;
  }

  /**
   * Check if currently playing
   */
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Check if paused
   */
  getIsPaused(): boolean {
    return this.isPaused;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.handleStop();
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    voiceEventBus.off('tts.chunk', this.handleAudioChunk.bind(this));
    voiceEventBus.off('playback.stopped', this.handleStop.bind(this));
    voiceEventBus.off('ai.interrupted', this.handleInterruption.bind(this));
  }
}

export const audioPlaybackService = new AudioPlaybackService();