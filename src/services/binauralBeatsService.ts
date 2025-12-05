/**
 * Binaural Beats Service
 * 
 * Generates theta/alpha brainwave entrainment during meditation.
 * 
 * Brain Wave Frequencies:
 * - Theta (4-8 Hz): Deep meditation, creativity, intuition
 * - Alpha (8-14 Hz): Relaxed focus, calm awareness
 * 
 * How it works:
 * - Play slightly different frequencies in left/right ears
 * - Brain perceives the difference as a "beat"
 * - This frequency entrains brain waves
 * 
 * Example: Left ear 200 Hz, Right ear 206 Hz = 6 Hz theta beat
 */

export type BrainwaveType = "theta" | "alpha" | "none";

export interface BinauralConfig {
  type: BrainwaveType;
  baseFrequency: number; // Hz
  beatFrequency: number; // Hz difference between ears
  volume: number; // 0-1
}

export class BinauralBeatsService {
  private audioContext: AudioContext | null = null;
  private leftOscillator: OscillatorNode | null = null;
  private rightOscillator: OscillatorNode | null = null;
  private leftGain: GainNode | null = null;
  private rightGain: GainNode | null = null;
  private merger: ChannelMergerNode | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private currentType: BrainwaveType = "none";

  // Predefined configurations
  private configs: Record<BrainwaveType, BinauralConfig> = {
    theta: {
      type: "theta",
      baseFrequency: 200, // Comfortable carrier frequency
      beatFrequency: 6, // 6 Hz theta wave
      volume: 0.25, // Subtle, not overpowering
    },
    alpha: {
      type: "alpha",
      baseFrequency: 200,
      beatFrequency: 10, // 10 Hz alpha wave
      volume: 0.25,
    },
    none: {
      type: "none",
      baseFrequency: 0,
      beatFrequency: 0,
      volume: 0,
    },
  };

  /**
   * Initialize audio context
   */
  private async initAudioContext() {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    console.log("[BinauralBeats] Audio context initialized");
  }

  /**
   * Start binaural beats
   */
  async start(type: BrainwaveType = "theta"): Promise<void> {
    if (type === "none") {
      await this.stop();
      return;
    }

    await this.initAudioContext();

    if (this.isPlaying && this.currentType === type) {
      console.log("[BinauralBeats] Already playing:", type);
      return;
    }

    // Stop current beats
    await this.stop();

    const config = this.configs[type];
    console.log(`[BinauralBeats] Starting ${type} (${config.beatFrequency} Hz)`);

    if (!this.audioContext) return;

    // Create stereo setup
    this.merger = this.audioContext.createChannelMerger(2);
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 0; // Start at 0 for fade-in

    // Left ear (base frequency)
    this.leftOscillator = this.audioContext.createOscillator();
    this.leftOscillator.type = "sine";
    this.leftOscillator.frequency.value = config.baseFrequency;

    this.leftGain = this.audioContext.createGain();
    this.leftGain.gain.value = config.volume;

    this.leftOscillator.connect(this.leftGain);
    this.leftGain.connect(this.merger, 0, 0); // Left channel

    // Right ear (base frequency + beat frequency)
    this.rightOscillator = this.audioContext.createOscillator();
    this.rightOscillator.type = "sine";
    this.rightOscillator.frequency.value = config.baseFrequency + config.beatFrequency;

    this.rightGain = this.audioContext.createGain();
    this.rightGain.gain.value = config.volume;

    this.rightOscillator.connect(this.rightGain);
    this.rightGain.connect(this.merger, 0, 1); // Right channel

    // Connect to output
    this.merger.connect(this.masterGain);
    this.masterGain.connect(this.audioContext.destination);

    // Start oscillators
    this.leftOscillator.start();
    this.rightOscillator.start();

    this.isPlaying = true;
    this.currentType = type;

    // Fade in over 5 seconds (gentle introduction)
    await this.fadeIn(config.volume);
  }

  /**
   * Fade in binaural beats
   */
  private async fadeIn(targetVolume: number): Promise<void> {
    if (!this.masterGain || !this.audioContext) return;

    const duration = 5000; // 5 seconds
    const steps = 100;
    const stepTime = duration / steps;
    const volumeStep = targetVolume / steps;

    return new Promise((resolve) => {
      let currentStep = 0;

      const fadeInterval = setInterval(() => {
        currentStep++;
        
        if (this.masterGain) {
          this.masterGain.gain.value = volumeStep * currentStep;
        }

        if (currentStep >= steps) {
          clearInterval(fadeInterval);
          resolve();
        }
      }, stepTime);
    });
  }

  /**
   * Stop binaural beats
   */
  async stop(): Promise<void> {
    if (!this.isPlaying) return;

    console.log("[BinauralBeats] Stopping");

    // Fade out over 5 seconds
    if (this.masterGain) {
      const startVolume = this.masterGain.gain.value;
      const duration = 5000;
      const steps = 100;
      const stepTime = duration / steps;
      const volumeStep = startVolume / steps;

      await new Promise<void>((resolve) => {
        let currentStep = 0;

        const fadeInterval = setInterval(() => {
          currentStep++;
          
          if (this.masterGain) {
            this.masterGain.gain.value = startVolume - (volumeStep * currentStep);
          }

          if (currentStep >= steps) {
            clearInterval(fadeInterval);
            resolve();
          }
        }, stepTime);
      });
    }

    // Stop oscillators
    if (this.leftOscillator) {
      this.leftOscillator.stop();
      this.leftOscillator = null;
    }

    if (this.rightOscillator) {
      this.rightOscillator.stop();
      this.rightOscillator = null;
    }

    this.leftGain = null;
    this.rightGain = null;
    this.merger = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.currentType = "none";
  }

  /**
   * Adjust volume
   */
  setVolume(volume: number) {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Get current type
   */
  getCurrentType(): BrainwaveType {
    return this.currentType;
  }

  /**
   * Check if playing
   */
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Get available types with descriptions
   */
  getAvailableTypes(): { type: BrainwaveType; description: string; frequency: number }[] {
    return [
      {
        type: "theta",
        description: "Deep meditation & creativity (4-8 Hz)",
        frequency: this.configs.theta.beatFrequency,
      },
      {
        type: "alpha",
        description: "Relaxed focus & calm awareness (8-14 Hz)",
        frequency: this.configs.alpha.beatFrequency,
      },
    ];
  }

  /**
   * Cleanup
   */
  async cleanup() {
    await this.stop();
    
    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }
  }
}

// Singleton instance
let binauralBeatsInstance: BinauralBeatsService | null = null;

export function getBinauralBeatsService(): BinauralBeatsService {
  if (!binauralBeatsInstance) {
    binauralBeatsInstance = new BinauralBeatsService();
  }
  return binauralBeatsInstance;
}