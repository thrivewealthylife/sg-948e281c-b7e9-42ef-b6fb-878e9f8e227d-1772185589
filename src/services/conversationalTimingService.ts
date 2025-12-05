/**
 * Conversational Timing Service
 * 
 * Manages natural pauses and breathing in voice responses.
 * Creates human-like speech patterns with:
 * - 800ms pauses after questions
 * - 200ms breath pauses between sentences
 * - 1000ms meditation pauses for reflective content
 * - Smart detection of meditation keywords
 */

export interface TimingConfig {
  questionPause: number;      // 800ms default
  breathPause: number;         // 200ms default
  meditationPause: number;     // 1000ms default
  meditationSpeed: number;     // 0.85x speed
  normalSpeed: number;         // 1.0x speed
}

export interface ProcessedText {
  text: string;
  pauseAfter: number;
  speed: number;
  isMeditation: boolean;
  isQuestion: boolean;
}

export class ConversationalTimingService {
  private config: TimingConfig = {
    questionPause: 800,
    breathPause: 200,
    meditationPause: 1000,
    meditationSpeed: 0.85,
    normalSpeed: 1.0,
  };

  // Meditation/mindfulness keywords that trigger slower, more deliberate speech
  private meditationKeywords = [
    "breathe", "breath", "breathing",
    "relax", "relaxation", "relaxing",
    "let go", "release", "releasing",
    "feel", "feeling", "notice",
    "imagine", "visualize", "visualization",
    "embrace", "accept", "accepting",
    "peace", "peaceful", "calm", "calming",
    "center", "centered", "centering",
    "ground", "grounded", "grounding",
    "present", "presence", "mindful",
    "aware", "awareness",
    "gratitude", "grateful", "thankful",
    "affirm", "affirmation",
    "meditate", "meditation",
  ];

  /**
   * Process text chunk and determine timing/speed
   */
  processTextChunk(
    text: string,
    meditationMode: boolean = false
  ): ProcessedText {
    const trimmedText = text.trim();
    const isQuestion = trimmedText.includes("?");
    const hasMeditationContent = this.detectMeditationContent(trimmedText);
    const isMeditation = meditationMode || hasMeditationContent;

    // Determine pause duration
    let pauseAfter = this.config.breathPause;
    
    if (isQuestion) {
      pauseAfter = this.config.questionPause;
    } else if (isMeditation) {
      pauseAfter = this.config.meditationPause;
    }

    // Determine speech speed
    const speed = isMeditation 
      ? this.config.meditationSpeed 
      : this.config.normalSpeed;

    return {
      text: trimmedText,
      pauseAfter,
      speed,
      isMeditation,
      isQuestion,
    };
  }

  /**
   * Detect meditation/mindfulness content
   */
  private detectMeditationContent(text: string): boolean {
    const lowerText = text.toLowerCase();
    
    return this.meditationKeywords.some(keyword => {
      // Use word boundaries to avoid false positives
      const regex = new RegExp(`\\b${keyword}\\b`, "i");
      return regex.test(lowerText);
    });
  }

  /**
   * Create audio pause (silence) for natural timing
   * Returns a silent audio blob of specified duration
   */
  createSilentPause(durationMs: number): Blob {
    // Create a short silent audio buffer
    const sampleRate = 44100;
    const numSamples = Math.floor((sampleRate * durationMs) / 1000);
    const audioContext = new AudioContext({ sampleRate });
    const audioBuffer = audioContext.createBuffer(1, numSamples, sampleRate);
    
    // Already silent (zero-filled by default)
    
    // Convert to WAV blob
    const wav = this.audioBufferToWav(audioBuffer);
    return new Blob([wav], { type: "audio/wav" });
  }

  /**
   * Convert AudioBuffer to WAV format
   */
  private audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;

    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;

    const data = this.interleave(buffer);
    const dataLength = data.length * bytesPerSample;

    const arrayBuffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(arrayBuffer);

    // WAV header
    this.writeString(view, 0, "RIFF");
    view.setUint32(4, 36 + dataLength, true);
    this.writeString(view, 8, "WAVE");
    this.writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    this.writeString(view, 36, "data");
    view.setUint32(40, dataLength, true);

    // Write PCM samples
    this.floatTo16BitPCM(view, 44, data);

    return arrayBuffer;
  }

  private interleave(buffer: AudioBuffer): Float32Array {
    const numChannels = buffer.numberOfChannels;
    const length = buffer.length * numChannels;
    const result = new Float32Array(length);

    let offset = 0;
    for (let i = 0; i < buffer.length; i++) {
      for (let channel = 0; channel < numChannels; channel++) {
        result[offset++] = buffer.getChannelData(channel)[i];
      }
    }

    return result;
  }

  private writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  private floatTo16BitPCM(view: DataView, offset: number, input: Float32Array) {
    for (let i = 0; i < input.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
  }

  /**
   * Update timing configuration
   */
  updateConfig(config: Partial<TimingConfig>) {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current timing configuration
   */
  getConfig(): TimingConfig {
    return { ...this.config };
  }
}

// Singleton instance
let conversationalTimingInstance: ConversationalTimingService | null = null;

export function getConversationalTimingService(): ConversationalTimingService {
  if (!conversationalTimingInstance) {
    conversationalTimingInstance = new ConversationalTimingService();
  }
  return conversationalTimingInstance;
}