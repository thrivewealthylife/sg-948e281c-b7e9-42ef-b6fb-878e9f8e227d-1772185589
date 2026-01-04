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
  
  // 🎯 NEW: Audio analysis for visualization
  private analyser: AnalyserNode | null = null;
  private visualizationFrameId: number | null = null;

  constructor() {
    console.log('[AudioPlayback] 🎧 ========== SERVICE INITIALIZED ==========');
    
    // Listen for audio chunks
    voiceEventBus.on('tts.chunk', this.handleAudioChunk.bind(this));
    
    // Listen for playback controls
    voiceEventBus.on('playback.stopped', this.handleStop.bind(this));
    voiceEventBus.on('ai.interrupted', this.handleInterruption.bind(this));
    
    console.log('[AudioPlayback] 🎧 Event listeners attached');
  }

  /**
   * 🎯 NEW: Start audio level monitoring for visualization
   */
  private startVisualization(): void {
    if (!this.analyser) return;

    const updateLevel = () => {
      if (!this.analyser || !this.isPlaying) {
        this.visualizationFrameId = null;
        return;
      }

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      this.analyser.getByteTimeDomainData(dataArray);

      // Calculate RMS for output level
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sum += normalized * normalized;
      }
      const rms = Math.sqrt(sum / bufferLength);

      // Emit output level for visualization
      voiceEventBus.emit('audio.output.level', { level: rms });

      this.visualizationFrameId = requestAnimationFrame(updateLevel);
    };

    updateLevel();
  }

  /**
   * 🎯 NEW: Stop audio level monitoring
   */
  private stopVisualization(): void {
    if (this.visualizationFrameId) {
      cancelAnimationFrame(this.visualizationFrameId);
      this.visualizationFrameId = null;
    }
  }

  /**
   * Handle incoming audio chunk
   */
  private async handleAudioChunk(audioBuffer: ArrayBuffer): Promise<void> {
    console.log('[AudioPlayback] 🎵 ========== AUDIO CHUNK RECEIVED ==========');
    console.log('[AudioPlayback] 🎵 Buffer size:', audioBuffer.byteLength, 'bytes');
    console.log('[AudioPlayback] 🎵 Buffer size (KB):', (audioBuffer.byteLength / 1024).toFixed(2), 'KB');
    console.log('[AudioPlayback] 🎵 Current queue length BEFORE add:', this.audioQueue.length);
    console.log('[AudioPlayback] 🎵 Is playing:', this.isPlaying);
    console.log('[AudioPlayback] 🎵 Is paused:', this.isPaused);
    
    // Add to queue
    const item = {
      buffer: audioBuffer,
      index: this.nextIndex++,
    };
    this.audioQueue.push(item);

    console.log('[AudioPlayback] 🎵 ✅ Added to queue! Index:', item.index);
    console.log('[AudioPlayback] 🎵 Queue length AFTER add:', this.audioQueue.length);

    // Start playback if not already playing
    if (!this.isPlaying && !this.isPaused) {
      console.log('[AudioPlayback] 🎵 🚀 Starting playback NOW...');
      await this.playQueue();
    } else {
      console.log('[AudioPlayback] 🎵 ⏸️ Already playing/paused, audio queued for later');
    }
  }

  /**
   * Play audio queue
   */
  private async playQueue(): Promise<void> {
    console.log('[AudioPlayback] 🎬 ========== PLAY QUEUE CALLED ==========');
    console.log('[AudioPlayback] 🎬 Queue length:', this.audioQueue.length);
    console.log('[AudioPlayback] 🎬 Is playing flag:', this.isPlaying);
    console.log('[AudioPlayback] 🎬 Is paused flag:', this.isPaused);
    
    if (this.audioQueue.length === 0) {
      console.log('[AudioPlayback] 🎬 ❌ Queue empty, stopping');
      this.isPlaying = false;
      this.stopVisualization();
      voiceEventBus.emit('playback.ended');
      return;
    }

    this.isPlaying = true;
    console.log('[AudioPlayback] 🎬 ✅ Set isPlaying = true');
    
    voiceEventBus.emit('playback.started');
    console.log('[AudioPlayback] 🎬 ✅ Emitted playback.started event');

    try {
      // Initialize audio context if needed
      if (!this.audioContext) {
        console.log('[AudioPlayback] 🎧 Creating NEW AudioContext...');
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        console.log('[AudioPlayback] 🎧 ✅ AudioContext created! State:', this.audioContext.state);
        
        // 🎯 NEW: Create analyser for visualization
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = 0.8;
      }

      // Resume context if suspended (for iOS/Safari)
      if (this.audioContext.state === 'suspended') {
        console.log('[AudioPlayback] 🎧 AudioContext SUSPENDED, resuming...');
        await this.audioContext.resume();
        console.log('[AudioPlayback] 🎧 ✅ AudioContext resumed! New state:', this.audioContext.state);
      }

      // 🎯 NEW: Start visualization
      this.startVisualization();

      console.log('[AudioPlayback] 🔄 ========== STARTING QUEUE LOOP ==========');
      let chunkCount = 0;
      
      while (this.audioQueue.length > 0 && !this.isPaused) {
        chunkCount++;
        const item = this.audioQueue.shift()!;

        console.log(`[AudioPlayback] 🎵 ========== PROCESSING CHUNK ${chunkCount} ==========`);
        console.log(`[AudioPlayback] 🎵 Chunk index: ${item.index}`);
        console.log(`[AudioPlayback] 🎵 Buffer size: ${item.buffer.byteLength} bytes`);
        console.log(`[AudioPlayback] 🎵 Remaining in queue: ${this.audioQueue.length}`);

        try {
          console.log('[AudioPlayback] 🔊 Calling decodeAudioData...');
          
          // Decode audio data
          const decodedBuffer = await this.audioContext.decodeAudioData(
            item.buffer.slice(0) // Clone buffer to avoid detached ArrayBuffer errors
          );

          console.log('[AudioPlayback] ✅ Audio DECODED successfully!');
          console.log('[AudioPlayback] 🎵 Duration:', decodedBuffer.duration.toFixed(2), 'seconds');
          console.log('[AudioPlayback] 🎵 Sample rate:', decodedBuffer.sampleRate, 'Hz');
          console.log('[AudioPlayback] 🎵 Channels:', decodedBuffer.numberOfChannels);

          // Create audio source
          const source = this.audioContext.createBufferSource();
          source.buffer = decodedBuffer;
          
          // 🎯 NEW: Connect through analyser for visualization
          if (this.analyser) {
            source.connect(this.analyser);
            this.analyser.connect(this.audioContext.destination);
          } else {
            source.connect(this.audioContext.destination);
          }

          this.currentSource = source;

          voiceEventBus.emit('playback.chunk.started', { chunkIndex: item.index });
          console.log('[AudioPlayback] ▶️ ========== STARTING AUDIO PLAYBACK ==========');
          console.log('[AudioPlayback] ▶️ Expected duration:', decodedBuffer.duration.toFixed(2), 'seconds');
          console.log('[AudioPlayback] ▶️ Starting at time:', Date.now());

          // Wait for audio to finish
          await new Promise<void>((resolve, reject) => {
            source.onended = () => {
              const endTime = Date.now();
              console.log('[AudioPlayback] ⏹️ Audio chunk ENDED');
              console.log('[AudioPlayback] ⏹️ Ended at time:', endTime);
              voiceEventBus.emit('playback.chunk.ended', { chunkIndex: item.index });
              resolve();
            };

            try {
              source.start(0);
              console.log('[AudioPlayback] ✅ source.start(0) called successfully');
            } catch (startError) {
              console.error('[AudioPlayback] ❌ source.start() FAILED:', startError);
              reject(startError);
            }
          });

          this.currentSource = null;
          console.log('[AudioPlayback] ✅ Chunk playback COMPLETE');
          
        } catch (error) {
          console.error('[AudioPlayback] ❌ ========== ERROR PLAYING CHUNK ==========');
          console.error('[AudioPlayback] ❌ Error:', error);
          console.error('[AudioPlayback] ❌ Error name:', (error as Error)?.name);
          console.error('[AudioPlayback] ❌ Error message:', (error as Error)?.message);
          console.error('[AudioPlayback] ❌ Buffer size was:', item.buffer.byteLength);
          voiceEventBus.emit('playback.error', error as Error);
        }
      }

      console.log('[AudioPlayback] 🔄 ========== QUEUE LOOP FINISHED ==========');
      console.log('[AudioPlayback] 🔄 Remaining items:', this.audioQueue.length);

      // Check if there are more items in queue
      if (this.audioQueue.length > 0) {
        console.log('[AudioPlayback] 🔄 More items in queue, continuing...');
        await this.playQueue();
      } else {
        console.log('[AudioPlayback] 🏁 All audio played, ending playback');
        this.isPlaying = false;
        this.stopVisualization();
        voiceEventBus.emit('playback.ended');
      }
      
    } catch (error) {
      console.error('[AudioPlayback] ❌ ========== FATAL ERROR ==========');
      console.error('[AudioPlayback] ❌ Fatal error in playQueue:', error);
      console.error('[AudioPlayback] ❌ Stack:', (error as Error)?.stack);
      this.isPlaying = false;
      this.stopVisualization();
      voiceEventBus.emit('playback.error', error as Error);
    }
  }

  /**
   * Pause playback
   */
  pause(): void {
    console.log('[AudioPlayback] ⏸️ PAUSE called');
    if (this.isPlaying && !this.isPaused) {
      this.isPaused = true;
      
      if (this.currentSource) {
        console.log('[AudioPlayback] ⏸️ Stopping current source');
        this.currentSource.stop();
        this.currentSource = null;
      }

      voiceEventBus.emit('playback.paused');
      console.log('[AudioPlayback] ⏸️ Paused');
    }
  }

  /**
   * Resume playback
   */
  async resume(): Promise<void> {
    console.log('[AudioPlayback] ▶️ RESUME called');
    if (this.isPaused) {
      this.isPaused = false;
      voiceEventBus.emit('playback.resumed');
      await this.playQueue();
      console.log('[AudioPlayback] ▶️ Resumed');
    }
  }

  /**
   * Stop playback immediately (public method)
   */
  stop(): void {
    console.log('[AudioPlayback] 🛑 STOP (public) called');
    this.handleStop();
    voiceEventBus.emit('playback.stopped');
  }

  /**
   * Stop playback and clear queue
   */
  private handleStop(): void {
    console.log('[AudioPlayback] 🛑 ========== HANDLE STOP ==========');
    console.log('[AudioPlayback] 🛑 Was playing:', this.isPlaying);
    console.log('[AudioPlayback] 🛑 Queue had:', this.audioQueue.length, 'items');
    
    this.isPaused = false;
    this.isPlaying = false;
    this.audioQueue = [];
    
    // 🎯 NEW: Stop visualization
    this.stopVisualization();

    if (this.currentSource) {
      console.log('[AudioPlayback] 🛑 Stopping current audio source');
      try {
        this.currentSource.stop();
      } catch (e) {
        console.log('[AudioPlayback] 🛑 Source already stopped');
      }
      this.currentSource = null;
    }
    
    console.log('[AudioPlayback] 🛑 Playback stopped and queue cleared');
  }

  /**
   * Handle interruption (user speaks while AI is playing)
   */
  private handleInterruption(): void {
    console.log('[AudioPlayback] ⚠️ INTERRUPTION detected');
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
    console.log('[AudioPlayback] 🧹 CLEANUP called');
    this.handleStop();
    
    // 🎯 NEW: Cleanup visualization
    this.stopVisualization();
    this.analyser = null;
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    voiceEventBus.off('tts.chunk', this.handleAudioChunk.bind(this));
    voiceEventBus.off('playback.stopped', this.handleStop.bind(this));
    voiceEventBus.off('ai.interrupted', this.handleInterruption.bind(this));
    
    console.log('[AudioPlayback] 🧹 Cleanup complete');
  }
}

export const audioPlaybackService = new AudioPlaybackService();