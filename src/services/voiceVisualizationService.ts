/**
 * Voice Visualization Service
 * 
 * Real-time waveform and frequency visualization for AI voice.
 * 
 * Features:
 * - Live waveform display with smooth animation
 * - Frequency analyzer with gradient colors
 * - Progress tracking with sentence highlighting
 * - Meditation mode: Calming wave patterns
 * - Breathing guide: Pulsing circle synced with pauses
 */

export interface VisualizationConfig {
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  waveformColor: string;
  frequencyGradient: string[];
  meditationMode: boolean;
}

export interface VisualizationData {
  waveform: Uint8Array;
  frequency: Uint8Array;
  rms: number; // Root mean square (overall volume)
  progress: number; // 0-1
  currentSentence: string;
}

export class VoiceVisualizationService {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  private frequencyData: Uint8Array | null = null;
  private animationFrame: number | null = null;
  private isActive = false;
  private config: VisualizationConfig;
  private callbacks: {
    onVisualizationUpdate?: (data: VisualizationData) => void;
  } = {};

  constructor(config?: Partial<VisualizationConfig>) {
    this.config = {
      canvasWidth: 800,
      canvasHeight: 200,
      backgroundColor: "#000000",
      waveformColor: "#00ff88",
      frequencyGradient: ["#ff0080", "#ff8800", "#ffff00", "#00ff88", "#0088ff"],
      meditationMode: false,
      ...config,
    };
  }

  /**
   * Initialize with audio source
   */
  async initialize(audioElement: HTMLAudioElement) {
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create analyser
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8;

    // Connect audio source
    const source = this.audioContext.createMediaElementSource(audioElement);
    source.connect(this.analyser);
    this.analyser.connect(this.audioContext.destination);

    // Create data arrays
    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
    this.frequencyData = new Uint8Array(bufferLength);

    console.log("[VoiceVisualization] Initialized");
  }

  /**
   * Start visualization
   */
  start(callbacks?: { onVisualizationUpdate?: (data: VisualizationData) => void }) {
    if (this.isActive) return;

    this.callbacks = callbacks || {};
    this.isActive = true;

    console.log("[VoiceVisualization] Starting");
    this.animate();
  }

  /**
   * Animation loop
   */
  private animate = () => {
    if (!this.isActive || !this.analyser || !this.dataArray || !this.frequencyData) {
      return;
    }

    // Get waveform and frequency data
    this.analyser.getByteTimeDomainData(this.dataArray);
    this.analyser.getByteFrequencyData(this.frequencyData);

    // Calculate RMS (volume level)
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      const normalized = (this.dataArray[i] - 128) / 128;
      sum += normalized * normalized;
    }
    const rms = Math.sqrt(sum / this.dataArray.length);

    // Create visualization data
    // Build completely new Uint8Array instances from primitive values only
    const waveformCopy = new Uint8Array(this.dataArray.length);
    for (let i = 0; i < this.dataArray.length; i++) {
      const value = this.dataArray[i];
      waveformCopy[i] = typeof value === "number" ? value : 0;
    }

    const frequencyCopy = new Uint8Array(this.frequencyData.length);
    for (let i = 0; i < this.frequencyData.length; i++) {
      const value = this.frequencyData[i];
      frequencyCopy[i] = typeof value === "number" ? value : 0;
    }

    const vizData: VisualizationData = {
      waveform: waveformCopy,
      frequency: frequencyCopy,
      rms,
      progress: 0, // Updated by external progress tracker
      currentSentence: "", // Updated by external tracker
    };

    // Notify callback
    if (this.callbacks.onVisualizationUpdate) {
      this.callbacks.onVisualizationUpdate(vizData);
    }

    // Continue animation
    this.animationFrame = requestAnimationFrame(this.animate);
  };

  /**
   * Stop visualization
   */
  stop() {
    if (!this.isActive) return;

    console.log("[VoiceVisualization] Stopping");
    this.isActive = false;

    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<VisualizationConfig>) {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get configuration
   */
  getConfig(): VisualizationConfig {
    return { ...this.config };
  }

  /**
   * Draw waveform on canvas
   */
  drawWaveform(canvas: HTMLCanvasElement, data: Uint8Array, meditationMode: boolean = false) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Draw waveform
    ctx.lineWidth = meditationMode ? 3 : 2;
    ctx.strokeStyle = this.config.waveformColor;
    ctx.beginPath();

    const sliceWidth = width / data.length;
    let x = 0;

    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 128.0;
      const y = (v * height) / 2;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        if (meditationMode) {
          // Smoother, flowing curves in meditation mode
          const prevX = x - sliceWidth;
          const prevY = (data[i - 1] / 128.0) * height / 2;
          const cpX = (prevX + x) / 2;
          const cpY = (prevY + y) / 2;
          ctx.quadraticCurveTo(prevX, prevY, cpX, cpY);
        } else {
          ctx.lineTo(x, y);
        }
      }

      x += sliceWidth;
    }

    ctx.lineTo(width, height / 2);
    ctx.stroke();
  }

  /**
   * Draw frequency bars on canvas
   */
  drawFrequencyBars(canvas: HTMLCanvasElement, data: Uint8Array, meditationMode: boolean = false) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Draw frequency bars
    const barCount = meditationMode ? 32 : 64; // Fewer bars in meditation mode
    const barWidth = width / barCount;
    const dataStep = Math.floor(data.length / barCount);

    for (let i = 0; i < barCount; i++) {
      const dataIndex = i * dataStep;
      const barHeight = (data[dataIndex] / 255) * height;

      // Gradient color based on frequency
      const colorIndex = Math.floor((i / barCount) * this.config.frequencyGradient.length);
      ctx.fillStyle = this.config.frequencyGradient[colorIndex];

      const x = i * barWidth;
      const y = height - barHeight;

      if (meditationMode) {
        // Rounded bars in meditation mode
        this.roundRect(ctx, x, y, barWidth - 2, barHeight, 4);
      } else {
        ctx.fillRect(x, y, barWidth - 2, barHeight);
      }
    }
  }

  /**
   * Helper: Draw rounded rectangle
   */
  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Cleanup
   */
  async cleanup() {
    this.stop();
    
    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }

    this.analyser = null;
    this.dataArray = null;
    this.frequencyData = null;
  }

  /**
   * Check if active
   */
  isVisualizationActive(): boolean {
    return this.isActive;
  }
}

// Singleton instance
let voiceVisualizationInstance: VoiceVisualizationService | null = null;

export function getVoiceVisualizationService(): VoiceVisualizationService {
  if (!voiceVisualizationInstance) {
    voiceVisualizationInstance = new VoiceVisualizationService();
  }
  return voiceVisualizationInstance;
}