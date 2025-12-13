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
    console.log('[AudioPlayback] 🎵 ========== AUDIO CHUNK RECEIVED ==========');
    console.log('[AudioPlayback] 🎵 Buffer size:', audioBuffer.byteLength, 'bytes');
    console.log('[AudioPlayback] 🎵 Current queue length:', this.audioQueue.length);
    console.log('[AudioPlayback] 🎵 Is playing:', this.isPlaying);
    console.log('[AudioPlayback] 🎵 Is paused:', this.isPaused);
    
    // Add to queue
    this.audioQueue.push({
      buffer: audioBuffer,
      index: this.nextIndex++,
    });

    console.log('[AudioPlayback] 🎵 Added to queue, new length:', this.audioQueue.length);

    // Start playback if not already playing
    if (!this.isPlaying && !this.isPaused) {
      console.log('[AudioPlayback] 🎵 Starting playback...');
      await this.playQueue();
    } else {
      console.log('[AudioPlayback] 🎵 Already playing or paused, queued for later');
    }
  }

  /**
   * Play audio queue
   */
  private async playQueue(): Promise<void> {
    console.log('[AudioPlayback] 🎬 ========== PLAY QUEUE CALLED ==========');
    console.log('[AudioPlayback] 🎬 Queue length:', this.audioQueue.length);
    console.log('[AudioPlayback] 🎬 Is playing:', this.isPlaying);
    console.log('[AudioPlayback] 🎬 Is paused:', this.isPaused);
    
    if (this.audioQueue.length === 0) {
      console.log('[AudioPlayback] 🎬 Queue empty, ending playback');
      this.isPlaying = false;
      voiceEventBus.emit('playback.ended');
      return;
    }

    this.isPlaying = true;
    voiceEventBus.emit('playback.started');
    console.log('[AudioPlayback] 🎬 Playback started event emitted');

    try {
      // Initialize audio context if needed
      if (!this.audioContext) {
        console.log('[AudioPlayback] 🎧 Creating new AudioContext...');
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        console.log('[AudioPlayback] 🎧 AudioContext created, state:', this.audioContext.state);
      }

      // Resume context if suspended (for iOS/Safari)
      if (this.audioContext.state === 'suspended') {
        console.log('[AudioPlayback] 🎧 AudioContext suspended, resuming...');
        await this.audioContext.resume();
        console.log('[AudioPlayback] 🎧 AudioContext resumed, new state:', this.audioContext.state);
      }

      console.log('[AudioPlayback] 🔄 Starting queue processing loop...');
      let chunkCount = 0;
      
      while (this.audioQueue.length > 0 && !this.isPaused) {
        chunkCount++;
        const item = this.audioQueue.shift()!;

        console.log(`[AudioPlayback] 🎵 Processing chunk ${chunkCount}/${chunkCount + this.audioQueue.length}`);
        console.log(`[AudioPlayback] 🎵 Chunk index: ${item.index}, buffer size: ${item.buffer.byteLength} bytes`);

        try {
          console.log('[AudioPlayback] 🔊 Decoding audio data...');
          
          // Decode audio data
          const decodedBuffer = await this.audioContext.decodeAudioData(
            item.buffer.slice(0) // Clone buffer to avoid detached ArrayBuffer errors
          );

          console.log('[AudioPlayback] ✅ Audio decoded successfully');
          console.log('[AudioPlayback] 🎵 Duration:', decodedBuffer.duration.toFixed(2), 'seconds');
          console.log('[AudioPlayback] 🎵 Sample rate:', decodedBuffer.sampleRate, 'Hz');
          console.log('[AudioPlayback] 🎵 Channels:', decodedBuffer.numberOfChannels);

          // Create audio source
          const source = this.audioContext.createBufferSource();
          source.buffer = decodedBuffer;
          source.connect(this.audioContext.destination);

          this.currentSource = source;

          voiceEventBus.emit('playback.chunk.started', { chunkIndex: item.index });
          console.log('[AudioPlayback] ▶️ Starting audio playback NOW...');

          // Wait for audio to finish
          await new Promise<void>((resolve, reject) => {
            source.onended = () => {
              console.log('[AudioPlayback] ⏹️ Audio chunk finished playing');
              voiceEventBus.emit('playback.chunk.ended', { chunkIndex: item.index });
              resolve();
            };

            const startTime = Date.now();
            source.start(0);
            console.log('[AudioPlayback] ⏱️ Audio started at', startTime);
            console.log('[AudioPlayback] ⏱️ Expected to finish in', decodedBuffer.duration.toFixed(2), 'seconds');
          });

          this.currentSource = null;
          console.log('[AudioPlayback] ✅ Chunk playback complete');
        } catch (error) {
          console.error('[AudioPlayback] ❌ Error playing chunk:', error);
          console.error('[AudioPlayback] ❌ Error details:', {
            message: error instanceof Error ? error.message : 'Unknown error',
            bufferSize: item.buffer.byteLength,
            chunkIndex: item.index
          });
          voiceEventBus.emit('playback.error', error as Error);
        }
      }

      console.log('[AudioPlayback] 🔄 Queue processing loop finished');
      console.log('[AudioPlayback] 🔄 Remaining items in queue:', this.audioQueue.length);

      // Check if there are more items in queue
      if (this.audioQueue.length > 0) {
        console.log('[AudioPlayback] 🔄 More items in queue, continuing...');
        await this.playQueue();
      } else {
        console.log('[AudioPlayback] 🏁 All audio played, ending playback');
        this.isPlaying = false;
        voiceEventBus.emit('playback.ended');
      }
    } catch (error) {
      console.error('[AudioPlayback] ❌ Fatal error in playQueue:', error);
      console.error('[AudioPlayback] ❌ Error stack:', error instanceof Error ? error.stack : 'No stack');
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
    console.log('[AudioPlayback] 🛑 ========== STOP CALLED ==========');
    console.log('[AudioPlayback] 🛑 Was playing:', this.isPlaying);
    console.log('[AudioPlayback] 🛑 Queue had:', this.audioQueue.length, 'items');
    
    this.isPaused = false;
    this.isPlaying = false;
    this.audioQueue = [];

    if (this.currentSource) {
      console.log('[AudioPlayback] 🛑 Stopping current audio source');
      this.currentSource.stop();
      this.currentSource = null;
    }
    
    console.log('[AudioPlayback] 🛑 Playback stopped and queue cleared');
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