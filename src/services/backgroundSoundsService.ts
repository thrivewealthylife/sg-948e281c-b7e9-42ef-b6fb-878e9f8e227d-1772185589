/**
 * Background Sounds Service
 * 
 * Generates and mixes ambient soundscapes during meditation mode.
 * 
 * Features:
 * - Ocean waves, rain, nature, singing bowls, piano, white noise
 * - Dynamic volume mixing (voice 70%, background 30%)
 * - Smooth fade in/out transitions (3 seconds)
 * - Web Audio API generation (no large audio files)
 * - User preference saving
 */

export type Soundscape = 
  | "ocean-waves"
  | "gentle-rain"
  | "nature-forest"
  | "tibetan-bowls"
  | "piano-ambient"
  | "white-noise"
  | "none";

export interface SoundscapeConfig {
  name: string;
  description: string;
  icon: string;
  frequency: number; // Base frequency for generation
  modulation: number; // Modulation depth
}

export class BackgroundSoundsService {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private backgroundGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private currentSoundscape: Soundscape = "none";
  private oscillators: OscillatorNode[] = [];
  private isPlaying = false;
  private fadeInterval: number | null = null;

  // Soundscape configurations
  private soundscapes: Record<Soundscape, SoundscapeConfig> = {
    "ocean-waves": {
      name: "Ocean Waves",
      description: "Calming ocean waves for deep relaxation",
      icon: "🌊",
      frequency: 120,
      modulation: 0.3,
    },
    "gentle-rain": {
      name: "Gentle Rain",
      description: "Soft rainfall for peaceful meditation",
      icon: "🌧️",
      frequency: 200,
      modulation: 0.4,
    },
    "nature-forest": {
      name: "Nature Forest",
      description: "Birds and rustling leaves",
      icon: "🌿",
      frequency: 800,
      modulation: 0.6,
    },
    "tibetan-bowls": {
      name: "Tibetan Singing Bowls",
      description: "Resonant tones for centered focus",
      icon: "🔔",
      frequency: 432,
      modulation: 0.2,
    },
    "piano-ambient": {
      name: "Ambient Piano",
      description: "Gentle piano melodies",
      icon: "🎹",
      frequency: 261.63, // Middle C
      modulation: 0.5,
    },
    "white-noise": {
      name: "White Noise",
      description: "Consistent background for concentration",
      icon: "📻",
      frequency: 1000,
      modulation: 0.8,
    },
    "none": {
      name: "No Background",
      description: "Voice only",
      icon: "🔇",
      frequency: 0,
      modulation: 0,
    },
  };

  /**
   * Initialize audio context and nodes
   */
  private async initAudioContext() {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create master gain (overall volume control)
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 1.0;
    this.masterGain.connect(this.audioContext.destination);

    // Create separate gain nodes for voice and background
    this.voiceGain = this.audioContext.createGain();
    this.voiceGain.gain.value = 0.7; // Voice at 70%
    this.voiceGain.connect(this.masterGain);

    this.backgroundGain = this.audioContext.createGain();
    this.backgroundGain.gain.value = 0.3; // Background at 30%
    this.backgroundGain.connect(this.masterGain);

    console.log("[BackgroundSounds] Audio context initialized");
  }

  /**
   * Start playing background soundscape
   */
  async start(soundscape: Soundscape = "ocean-waves"): Promise<void> {
    if (soundscape === "none") {
      await this.stop();
      return;
    }

    await this.initAudioContext();

    if (this.isPlaying && this.currentSoundscape === soundscape) {
      console.log("[BackgroundSounds] Already playing:", soundscape);
      return;
    }

    // Stop current soundscape
    await this.stop();

    this.currentSoundscape = soundscape;
    const config = this.soundscapes[soundscape];

    console.log(`[BackgroundSounds] Starting: ${config.name}`);

    // Generate soundscape based on type
    switch (soundscape) {
      case "ocean-waves":
        this.generateOceanWaves();
        break;
      case "gentle-rain":
        this.generateRain();
        break;
      case "nature-forest":
        this.generateNatureForest();
        break;
      case "tibetan-bowls":
        this.generateTibetanBowls();
        break;
      case "piano-ambient":
        this.generatePianoAmbient();
        break;
      case "white-noise":
        this.generateWhiteNoise();
        break;
    }

    this.isPlaying = true;

    // Fade in over 3 seconds
    await this.fadeIn();
  }

  /**
   * Generate ocean waves sound
   */
  private generateOceanWaves() {
    if (!this.audioContext || !this.backgroundGain) return;

    // Low-frequency oscillator for wave motion
    const wave1 = this.audioContext.createOscillator();
    wave1.type = "sine";
    wave1.frequency.value = 0.5; // Very slow for wave motion

    const wave1Gain = this.audioContext.createGain();
    wave1Gain.gain.value = 0.3;

    // Modulator for wave texture
    const mod = this.audioContext.createOscillator();
    mod.type = "sine";
    mod.frequency.value = 0.1;

    const modGain = this.audioContext.createGain();
    modGain.gain.value = 20;

    mod.connect(modGain);
    modGain.connect(wave1.frequency);

    // Noise for foam/texture
    const bufferSize = this.audioContext.sampleRate * 2;
    const noiseBuffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * 0.1;
    }

    const noise = this.audioContext.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const noiseFilter = this.audioContext.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 800;

    const noiseGain = this.audioContext.createGain();
    noiseGain.gain.value = 0.2;

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.backgroundGain);

    wave1.connect(wave1Gain);
    wave1Gain.connect(this.backgroundGain);

    wave1.start();
    mod.start();
    noise.start();

    this.oscillators.push(wave1, mod, noise);
  }

  /**
   * Generate gentle rain sound
   */
  private generateRain() {
    if (!this.audioContext || !this.backgroundGain) return;

    // Pink noise for rain texture
    const bufferSize = this.audioContext.sampleRate * 2;
    const noiseBuffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11;
      b6 = white * 0.115926;
    }

    const noise = this.audioContext.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = this.audioContext.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1200;

    const gain = this.audioContext.createGain();
    gain.gain.value = 0.4;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.backgroundGain);

    noise.start();
    this.oscillators.push(noise);
  }

  /**
   * Generate nature forest sounds
   */
  private generateNatureForest() {
    if (!this.audioContext || !this.backgroundGain) return;

    // Multiple oscillators for bird-like sounds
    const frequencies = [800, 1200, 1600, 2400];
    
    frequencies.forEach((freq, index) => {
      const osc = this.audioContext!.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;

      const gain = this.audioContext!.createGain();
      gain.gain.value = 0;

      // Random chirps
      const chirpInterval = 2000 + Math.random() * 3000;
      setInterval(() => {
        if (this.isPlaying) {
          const now = this.audioContext!.currentTime;
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(0.05, now + 0.05);
          gain.gain.linearRampToValueAtTime(0, now + 0.2);
        }
      }, chirpInterval);

      osc.connect(gain);
      gain.connect(this.backgroundGain!);
      osc.start();

      this.oscillators.push(osc);
    });

    // Gentle wind (white noise filtered)
    const noise = this.createFilteredNoise(600, 0.15);
    this.oscillators.push(noise);
  }

  /**
   * Generate Tibetan singing bowl sound
   */
  private generateTibetanBowls() {
    if (!this.audioContext || !this.backgroundGain) return;

    // Multiple harmonics for bowl resonance
    const fundamentals = [432, 540, 648]; // Harmonic series based on 432 Hz

    fundamentals.forEach((freq) => {
      const osc = this.audioContext!.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;

      const gain = this.audioContext!.createGain();
      gain.gain.value = 0.2;

      // Slow amplitude modulation for shimmer
      const lfo = this.audioContext!.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.3;

      const lfoGain = this.audioContext!.createGain();
      lfoGain.gain.value = 0.1;

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);

      osc.connect(gain);
      gain.connect(this.backgroundGain!);

      osc.start();
      lfo.start();

      this.oscillators.push(osc, lfo);
    });
  }

  /**
   * Generate ambient piano sound
   */
  private generatePianoAmbient() {
    if (!this.audioContext || !this.backgroundGain) return;

    // Simple pentatonic scale for pleasant randomness
    const scale = [261.63, 293.66, 329.63, 392.00, 440.00]; // C, D, E, G, A

    // Play random notes at intervals
    const playNote = () => {
      if (!this.isPlaying || !this.audioContext || !this.backgroundGain) return;

      const freq = scale[Math.floor(Math.random() * scale.length)];
      const osc = this.audioContext.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;

      const gain = this.audioContext.createGain();
      const now = this.audioContext.currentTime;

      // ADSR envelope for piano-like sound
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.1); // Attack
      gain.gain.linearRampToValueAtTime(0.08, now + 0.3); // Decay
      gain.gain.linearRampToValueAtTime(0.05, now + 2.0); // Sustain
      gain.gain.linearRampToValueAtTime(0, now + 3.0); // Release

      osc.connect(gain);
      gain.connect(this.backgroundGain);

      osc.start(now);
      osc.stop(now + 3.0);
    };

    // Play notes at random intervals
    const noteInterval = setInterval(() => {
      if (this.isPlaying) {
        playNote();
      } else {
        clearInterval(noteInterval);
      }
    }, 3000 + Math.random() * 4000);
  }

  /**
   * Generate white noise
   */
  private generateWhiteNoise() {
    if (!this.audioContext || !this.backgroundGain) return;

    const noise = this.createFilteredNoise(2000, 0.3);
    this.oscillators.push(noise);
  }

  /**
   * Helper: Create filtered white noise
   */
  private createFilteredNoise(cutoffFreq: number, volume: number): AudioBufferSourceNode {
    const bufferSize = this.audioContext!.sampleRate * 2;
    const noiseBuffer = this.audioContext!.createBuffer(1, bufferSize, this.audioContext!.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noise = this.audioContext!.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = this.audioContext!.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoffFreq;

    const gain = this.audioContext!.createGain();
    gain.gain.value = volume;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.backgroundGain!);

    noise.start();

    return noise;
  }

  /**
   * Fade in background sound over 3 seconds
   */
  private async fadeIn(): Promise<void> {
    if (!this.backgroundGain) return;

    return new Promise((resolve) => {
      const startGain = 0;
      const targetGain = 0.3;
      const duration = 3000; // 3 seconds
      const steps = 60; // 60 steps = smooth transition
      const stepTime = duration / steps;
      const gainStep = (targetGain - startGain) / steps;

      let currentStep = 0;
      this.backgroundGain.gain.value = startGain;

      this.fadeInterval = window.setInterval(() => {
        currentStep++;
        
        if (this.backgroundGain) {
          this.backgroundGain.gain.value = startGain + (gainStep * currentStep);
        }

        if (currentStep >= steps) {
          if (this.fadeInterval) {
            clearInterval(this.fadeInterval);
            this.fadeInterval = null;
          }
          resolve();
        }
      }, stepTime);
    });
  }

  /**
   * Fade out and stop background sound
   */
  async stop(): Promise<void> {
    if (!this.isPlaying) return;

    console.log("[BackgroundSounds] Stopping");

    // Fade out over 3 seconds
    if (this.backgroundGain) {
      return new Promise((resolve) => {
        const startGain = this.backgroundGain!.gain.value;
        const targetGain = 0;
        const duration = 3000;
        const steps = 60;
        const stepTime = duration / steps;
        const gainStep = (startGain - targetGain) / steps;

        let currentStep = 0;

        const fadeOutInterval = setInterval(() => {
          currentStep++;
          
          if (this.backgroundGain) {
            this.backgroundGain.gain.value = startGain - (gainStep * currentStep);
          }

          if (currentStep >= steps) {
            clearInterval(fadeOutInterval);
            
            // Stop all oscillators
            this.oscillators.forEach(osc => {
              try {
                osc.stop();
              } catch (e) {
                // Ignore errors from already-stopped oscillators
              }
            });
            this.oscillators = [];
            this.isPlaying = false;
            this.currentSoundscape = "none";
            
            resolve();
          }
        }, stepTime);
      });
    }
  }

  /**
   * Get available soundscapes
   */
  getSoundscapes(): SoundscapeConfig[] {
    return Object.entries(this.soundscapes)
      .filter(([key]) => key !== "none")
      .map(([_, config]) => config);
  }

  /**
   * Get current soundscape
   */
  getCurrentSoundscape(): Soundscape {
    return this.currentSoundscape;
  }

  /**
   * Check if playing
   */
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Adjust volume mix (voice vs background)
   */
  setVolumeMix(voiceVolume: number, backgroundVolume: number) {
    if (this.voiceGain) {
      this.voiceGain.gain.value = voiceVolume;
    }
    if (this.backgroundGain) {
      this.backgroundGain.gain.value = backgroundVolume;
    }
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
    
    this.masterGain = null;
    this.backgroundGain = null;
    this.voiceGain = null;
  }
}

// Singleton instance
let backgroundSoundsInstance: BackgroundSoundsService | null = null;

export function getBackgroundSoundsService(): BackgroundSoundsService {
  if (!backgroundSoundsInstance) {
    backgroundSoundsInstance = new BackgroundSoundsService();
  }
  return backgroundSoundsInstance;
}