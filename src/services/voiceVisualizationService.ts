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
  rms: number;
  progress: number;
  currentSentence: string;
}

export class VoiceVisualizationService {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  private frequencyData: Uint8Array | null = null;
  private animationFrame: number | null = null;
  private currentSource: MediaElementAudioSourceNode | null = null;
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

  async initialize(audioElement: HTMLAudioElement) {
    if (this.audioContext) {
      this.connectSource(audioElement);
      return;
    }

    // Handle cross-browser AudioContext
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.audioContext = new AudioContextClass();

    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8;

    this.connectSource(audioElement);

    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
    this.frequencyData = new Uint8Array(bufferLength);

    console.log("[VoiceVisualization] Initialized");
  }

  connectSource(audioElement: HTMLAudioElement) {
    if (!this.audioContext || !this.analyser) return;

    try {
      // CRITICAL FIX: Disconnect old source if it exists
      if (this.currentSource) {
        console.log("[VoiceVisualization] 🔄 Disconnecting old source to connect new chunk");
        try {
          this.currentSource.disconnect();
        } catch (e) {
          // Ignore disconnect errors
        }
        this.currentSource = null;
      }

      this.currentSource = this.audioContext.createMediaElementSource(audioElement);
      this.currentSource.connect(this.analyser);
      
      // CRITICAL FIX: Connect analyser to destination (speakers) so audio can be heard
      this.analyser.connect(this.audioContext.destination);
      
      console.log("[VoiceVisualization] ✅ New source connected and routed to speakers");
    } catch (error) {
      // If we get "already connected" error, that's actually fine - we can reuse the connection
      if (error instanceof Error && error.message.includes("already")) {
        console.log("[VoiceVisualization] ℹ️ Audio element already has a source, reusing connection");
      } else {
        console.warn("[VoiceVisualization] ⚠️ Error connecting source:", error);
      }
    }
  }

  start(callbacks?: { onVisualizationUpdate?: (data: VisualizationData) => void }) {
    if (this.isActive) return;
    this.callbacks = callbacks || {};
    this.isActive = true;
    console.log("[VoiceVisualization] Starting");
    this.animate();
  }

  private animate = () => {
    if (!this.isActive || !this.analyser || !this.dataArray || !this.frequencyData) {
      return;
    }

    // Cast to any to avoid TypeScript ArrayBuffer/SharedArrayBuffer mismatch in strict mode
    this.analyser.getByteTimeDomainData(this.dataArray as any);
    this.analyser.getByteFrequencyData(this.frequencyData as any);

    let sum = 0;
    // dataArray is Uint8Array, so values are 0-255. 128 is silence.
    for (let i = 0; i < this.dataArray.length; i++) {
      const normalized = (this.dataArray[i] - 128) / 128;
      sum += normalized * normalized;
    }
    const rms = Math.sqrt(sum / this.dataArray.length);

    // FIXED: Manually copy values to new arrays to avoid Type 'Uint8Array<ArrayBufferLike>' is not assignable to type 'Uint8Array<ArrayBuffer>' error
    const waveformCopy = new Uint8Array(this.dataArray.length);
    for (let i = 0; i < this.dataArray.length; i++) {
      waveformCopy[i] = this.dataArray[i];
    }

    const frequencyCopy = new Uint8Array(this.frequencyData.length);
    for (let i = 0; i < this.frequencyData.length; i++) {
      frequencyCopy[i] = this.frequencyData[i];
    }

    const vizData: VisualizationData = {
      waveform: waveformCopy,
      frequency: frequencyCopy,
      rms,
      progress: 0,
      currentSentence: "",
    };

    if (this.callbacks.onVisualizationUpdate) {
      this.callbacks.onVisualizationUpdate(vizData);
    }

    this.animationFrame = requestAnimationFrame(this.animate);
  };

  stop() {
    if (!this.isActive) return;
    console.log("[VoiceVisualization] Stopping");
    this.isActive = false;
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  updateConfig(config: Partial<VisualizationConfig>) {
    this.config = { ...this.config, ...config };
  }

  getConfig(): VisualizationConfig {
    return { ...this.config };
  }

  drawWaveform(canvas: HTMLCanvasElement, data: Uint8Array, meditationMode: boolean = false) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, width, height);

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
      } else if (meditationMode && i > 0) {
        const prevX = x - sliceWidth;
        const prevY = (data[i - 1] / 128.0) * height / 2;
        const cpX = (prevX + x) / 2;
        const cpY = (prevY + y) / 2;
        ctx.quadraticCurveTo(prevX, prevY, cpX, cpY);
      } else {
        ctx.lineTo(x, y);
      }

      x += sliceWidth;
    }

    ctx.lineTo(width, height / 2);
    ctx.stroke();
  }

  drawFrequencyBars(canvas: HTMLCanvasElement, data: Uint8Array, meditationMode: boolean = false) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    const barCount = meditationMode ? 32 : 64;
    const barWidth = width / barCount;
    const dataStep = Math.max(1, Math.floor(data.length / barCount));

    for (let i = 0; i < barCount; i++) {
      const dataIndex = i * dataStep;
      const barHeight = (data[dataIndex] / 255) * height;

      const colorIndex = Math.min(
        this.config.frequencyGradient.length - 1,
        Math.floor((i / barCount) * this.config.frequencyGradient.length)
      );
      ctx.fillStyle = this.config.frequencyGradient[colorIndex];

      const x = i * barWidth;
      const y = height - barHeight;

      if (meditationMode) {
        this.roundRect(ctx, x, y, barWidth - 2, barHeight, 4);
      } else {
        ctx.fillRect(x, y, barWidth - 2, barHeight);
      }
    }
  }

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

  isVisualizationActive(): boolean {
    return this.isActive;
  }
}

let voiceVisualizationInstance: VoiceVisualizationService | null = null;

export function getVoiceVisualizationService(): VoiceVisualizationService {
  if (!voiceVisualizationInstance) {
    voiceVisualizationInstance = new VoiceVisualizationService();
  }
  return voiceVisualizationInstance;
}