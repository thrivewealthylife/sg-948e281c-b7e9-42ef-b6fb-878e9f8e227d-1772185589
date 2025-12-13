/**
 * Voice Chat Service - CLEAN REBUILD
 * 
 * SIMPLE RULES:
 * 1. User talks → Recognition ON
 * 2. AI talks → Recognition OFF
 * 3. NO AUTO-RESTART unless explicitly requested
 */

import { hybridTtsService, TTSPreferences, ContentType } from "./hybridTtsService";
import { supabase } from "@/integrations/supabase/client";
import { getStreamingTtsService, StreamingTtsService } from "./streamingTtsService";
import { getEmotionDetectionService } from "./emotionDetectionService";
import { getVoiceVisualizationService } from "./voiceVisualizationService";

type VoiceChatState = "idle" | "listening" | "speaking";

export interface VoiceChatConfig {
  language?: string;
  interimResults?: boolean;
  continuous?: boolean;
  confidenceThreshold?: number;
}

export interface VoiceChatCallbacks {
  onTranscript?: (text: string, isFinal: boolean) => void;
  onVolumeChange?: (level: number) => void;
  onStateChange?: (state: VoiceChatState) => void;
  onError?: (error: string) => void;
}

class VoiceChatService {
  private recognition: any = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private volumeCheckInterval: number | null = null;
  private state: VoiceChatState = "idle";
  private callbacks: VoiceChatCallbacks = {};
  private config: VoiceChatConfig = {
    language: "en-US",
    interimResults: true,
    continuous: false,
    confidenceThreshold: 0.3,
  };
  private isInitialized = false;
  private greetingText = "Hi! I'm listening. How can I help you today?";
  private cachedTTSPreferences: TTSPreferences | null = null;
  private streamingTts: StreamingTtsService;
  private streamingCleanup: (() => void) | null = null;
  private emotionDetection = getEmotionDetectionService();
  private visualization = getVoiceVisualizationService();
  private isSpeaking = false;
  private manualStop = false;
  private hasPendingTranscript = false;
  private currentContentType: ContentType = "general"; // Track current content type

  constructor() {
    this.streamingTts = getStreamingTtsService();
  }

  isSupported(): boolean {
    return (
      typeof window !== "undefined" &&
      ("webkitSpeechRecognition" in window || "SpeechRecognition" in window)
    );
  }

  private setState(newState: VoiceChatState) {
    if (this.state === newState) return;
    
    console.log(`[VoiceChat] State: ${this.state} → ${newState}`);
    this.state = newState;
    
    if (this.callbacks.onStateChange) {
      this.callbacks.onStateChange(newState);
    }
  }

  getState(): VoiceChatState {
    return this.state;
  }

  isActive(): boolean {
    return this.state !== "idle";
  }

  /**
   * Set the content type for TTS (general, meditation, affirmation, etc.)
   */
  setContentType(contentType: ContentType): void {
    console.log(`[VoiceChat] Content type: ${this.currentContentType} → ${contentType}`);
    this.currentContentType = contentType;
  }

  getContentType(): ContentType {
    return this.currentContentType;
  }

  /**
   * Detect content type from text content
   */
  private detectContentType(text: string): ContentType {
    const lowerText = text.toLowerCase();
    
    // Meditation keywords
    if (lowerText.includes('breathe') || 
        lowerText.includes('relax') || 
        lowerText.includes('calm') ||
        lowerText.includes('meditation') ||
        lowerText.includes('close your eyes') ||
        lowerText.includes('gentle') ||
        lowerText.includes('peaceful')) {
      return 'meditation';
    }
    
    // Affirmation keywords
    if (lowerText.includes('i am') || 
        lowerText.includes('i have') ||
        lowerText.includes('i deserve') ||
        lowerText.includes('affirmation')) {
      return 'affirmation';
    }
    
    // Visualization keywords
    if (lowerText.includes('imagine') || 
        lowerText.includes('visualize') ||
        lowerText.includes('picture yourself')) {
      return 'visualization';
    }
    
    // Breathing exercise keywords
    if (lowerText.includes('inhale') || 
        lowerText.includes('exhale') ||
        lowerText.includes('breath in') ||
        lowerText.includes('breath out')) {
      return 'breathing';
    }
    
    return 'general';
  }

  private async fetchTTSPreferences(userId: string, language?: 'en' | 'fr' | 'es' | 'ar'): Promise<TTSPreferences> {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("plan, tts_preferences")
        .eq("id", userId)
        .single();

      if (profile?.tts_preferences) {
        const prefs = profile.tts_preferences as any;
        return {
          provider: prefs.provider || "browser",
          voiceGender: prefs.voiceGender || "female",
          voiceName: prefs.voiceName,
          speed: prefs.speed || 1.0,
          volume: prefs.volume || 1.0,
          language: language || prefs.language || 'en'
        };
      }

      const tier = profile?.plan || "free";
      return {
        provider: tier === "free" ? "browser" : "openai",
        voiceGender: "female",
        voiceName: tier === "free" ? undefined : "nova",
        speed: 1.0,
        volume: 1.0,
        language: language || 'en'
      };
    } catch (error) {
      console.error("[VoiceChat] Error fetching TTS preferences:", error);
      return {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
        language: language || 'en'
      };
    }
  }

  async initialize(config?: Partial<VoiceChatConfig>, callbacks?: VoiceChatCallbacks): Promise<void> {
    if (!this.isSupported()) {
      throw new Error("Speech recognition is not supported in this browser");
    }

    console.log("[VoiceChat] Initializing...");

    this.config = { ...this.config, ...config };
    if (callbacks) {
      this.callbacks = { ...this.callbacks, ...callbacks };
    }

    if (this.recognition) {
      console.log("[VoiceChat] Already initialized");
      return;
    }

    // Setup Speech Recognition
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false; // 🎯 FALSE = No auto-restart
    this.recognition.interimResults = true;
    this.recognition.lang = this.config.language || "en-US";

    this.recognition.onresult = (event: any) => {
      if (this.isSpeaking) {
        console.log("[VoiceChat] Blocked - AI speaking");
        return;
      }

      if (this.state !== "listening") {
        console.log("[VoiceChat] Blocked - not listening");
        return;
      }

      const result = event.results[event.results.length - 1];
      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      const isFinal = result.isFinal;

      // Check confidence first for final results
      if (isFinal && confidence && confidence < (this.config.confidenceThreshold || 0.3)) {
        console.log(`[VoiceChat] Low confidence: ${confidence.toFixed(2)}`);
        return;
      }

      // Pass transcript to callback immediately - let the UI handle timing
      if (this.callbacks.onTranscript) {
        this.callbacks.onTranscript(transcript.trim(), isFinal);
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error("[VoiceChat] Recognition error:", event.error);
      
      if (event.error === "no-speech" || event.error === "aborted") {
        return; // Ignore these errors
      }

      if (this.callbacks.onError) {
        this.callbacks.onError(event.error);
      }
    };

    this.recognition.onend = () => {
      console.log("[VoiceChat] Recognition ended");
      
      // NO AUTO-RESTART - External code must call resumeListening()
      // This prevents all race conditions and loops
      console.log("[VoiceChat] ⏸️ Paused - waiting for external resume");
    };

    // Setup Audio Analysis
    try {
      // Create AudioContext
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error("AudioContext not supported in this browser");
      }
      
      console.log("[VoiceChat] Creating AudioContext...");
      const audioCtx = new AudioContextClass();
      
      // Verify AudioContext was created successfully
      if (!audioCtx) {
        throw new Error("Failed to create AudioContext - constructor returned null");
      }
      
      console.log("[VoiceChat] AudioContext created:", {
        state: audioCtx.state,
        sampleRate: audioCtx.sampleRate
      });
      
      // Resume if suspended
      if (audioCtx.state === 'suspended') {
        console.log("[VoiceChat] Resuming suspended AudioContext...");
        await audioCtx.resume();
        console.log("[VoiceChat] AudioContext resumed, state:", audioCtx.state);
      }
      
      // Get microphone access
      console.log("[VoiceChat] Requesting microphone access...");
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      
      console.log("[VoiceChat] Media stream obtained");
      
      // Final verification before creating source
      if (!audioCtx) {
        throw new Error("AudioContext became null before creating source");
      }
      
      if (!stream) {
        throw new Error("MediaStream is null");
      }
      
      // Create audio source from microphone
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = 1.0;
      
      // Connect audio nodes
      source.connect(gainNode);
      gainNode.connect(analyser);
      
      // Only assign to instance properties after everything succeeds
      this.audioContext = audioCtx;
      this.mediaStream = stream;
      this.analyser = analyser;
      this.gainNode = gainNode;
      
      console.log("[VoiceChat] Audio pipeline connected successfully");
    } catch (error) {
      console.error("[VoiceChat] Audio setup failed:", error);
      console.error("[VoiceChat] Error details:", {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      
      // Cleanup on failure
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach(track => track.stop());
        this.mediaStream = null;
      }
      
      if (this.audioContext) {
        try {
          await this.audioContext.close();
        } catch (closeError) {
          console.error("[VoiceChat] Failed to close AudioContext:", closeError);
        }
        this.audioContext = null;
      }
      
      this.analyser = null;
      this.gainNode = null;
      
      throw new Error(`Audio initialization failed: ${error instanceof Error ? error.message : String(error)}`);
    }

    this.isInitialized = true;
    console.log("[VoiceChat] ✅ Initialized");
  }

  private startRecognition() {
    if (!this.recognition) return;
    
    try {
      this.recognition.start();
      console.log("[VoiceChat] ✅ Recognition started");
    } catch (error) {
      // Ignore "already started" errors
      if (error instanceof Error && !error.message.includes("already started")) {
        console.error("[VoiceChat] Start failed:", error);
      }
    }
  }

  private stopRecognition() {
    if (!this.recognition) return;
    
    this.manualStop = true;
    this.hasPendingTranscript = false;
    
    try {
      this.recognition.stop();
      console.log("[VoiceChat] Recognition stopped");
    } catch (error) {
      // Ignore errors
    }
    
    setTimeout(() => {
      this.manualStop = false;
    }, 500);
  }

  async start(userId?: string, customTTSPreferences?: TTSPreferences | null, language?: 'en' | 'fr' | 'es' | 'ar'): Promise<void> {
    console.log("[VoiceChat] Starting...");

    if (!this.isInitialized) {
      await this.initialize();
    }

    if (this.state !== "idle") {
      await this.stop();
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    let ttsPreferences = customTTSPreferences;
    if (!ttsPreferences && userId) {
      ttsPreferences = await this.fetchTTSPreferences(userId, language);
      this.cachedTTSPreferences = ttsPreferences;
    } else if (!ttsPreferences) {
      ttsPreferences = {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
        language: language || 'en'
      };
    }

    this.visualization.start();
    this.manualStop = false;
    this.hasPendingTranscript = false;
    this.setState("listening");
    this.startVolumeMonitoring();
    this.startRecognition();

    // Speak greeting (non-blocking) - use current content type
    hybridTtsService.speak(this.greetingText, ttsPreferences, this.currentContentType).catch(err => {
      console.warn("[VoiceChat] Greeting error:", err);
    });
  }

  async stop(): Promise<void> {
    console.log("[VoiceChat] Stopping...");
    
    this.stopRecognition();
    this.stopStreamingTts();
    hybridTtsService.stop();
    this.visualization.stop();
    this.stopVolumeMonitoring();
    this.hasPendingTranscript = false;

    this.setState("idle");
  }

  resumeListening(): void {
    console.log("[VoiceChat] resumeListening() called");
    
    // Always restart - no conditions needed since we're fully manual now
    if (this.state === "listening" && !this.isSpeaking) {
      console.log("[VoiceChat] ✅ Restarting recognition...");
      this.startRecognition();
    } else {
      console.log("[VoiceChat] ❌ Cannot restart:", {
        state: this.state,
        isSpeaking: this.isSpeaking
      });
    }
  }

  async streamAIResponse(
    textStream: AsyncIterable<string>,
    ttsPreferences?: TTSPreferences,
    userMessageContext?: string
  ): Promise<void> {
    console.log("[VoiceChat] 🎙️ AI speaking...");

    this.isSpeaking = true;
    this.stopRecognition();

    // Duck microphone
    if (this.gainNode && this.audioContext) {
      this.gainNode.gain.setValueAtTime(0.01, this.audioContext.currentTime);
      console.log("[VoiceChat] 🔇 Mic ducked");
    }

    this.setState("speaking");
    await new Promise(resolve => setTimeout(resolve, 300));

    let prefs = ttsPreferences || this.cachedTTSPreferences || {
      provider: "openai",
      voiceGender: "female",
      voiceName: "nova",
      speed: 1.0,
      volume: 1.0,
    };
    
    // Auto-detect content type from the first chunk of text
    let contentTypeDetected = false;
    let detectedContentType: ContentType = this.currentContentType;
    
    if (userMessageContext) {
      const emotion = this.emotionDetection.analyzeEmotion(userMessageContext);
      prefs = this.emotionDetection.applyEmotionToTTS(prefs, emotion);
      
      // Detect content type from user message
      detectedContentType = this.detectContentType(userMessageContext);
      if (detectedContentType !== 'general') {
        console.log(`[VoiceChat] 🎯 Auto-detected content type: ${detectedContentType}`);
        this.currentContentType = detectedContentType;
        contentTypeDetected = true;
      }
    }

    const activeAudioElements: HTMLAudioElement[] = [];

    try {
      this.streamingCleanup = await this.streamingTts.streamTextToSpeech(textStream, {
        voice: prefs.voiceName || (prefs.provider === "openai" ? "nova" : "EXAVITQu4vr4xnSDxMaL"),
        provider: prefs.provider === "browser" ? "openai" : prefs.provider as "openai" | "elevenlabs",
        speed: prefs.speed,
        contentType: this.currentContentType, // 🎯 Pass content type to streaming TTS
        onAudioStart: (audio) => {
          activeAudioElements.push(audio);
          if (this.visualization.isVisualizationActive()) {
            this.visualization.stop();
          }
          this.visualization.initialize(audio).catch(err => console.error(err));
          this.visualization.start();
        },
        onFirstChunk: (firstText) => {
          // Auto-detect content type from first chunk if not already detected
          if (!contentTypeDetected) {
            const detectedType = this.detectContentType(firstText);
            if (detectedType !== 'general') {
              console.log(`[VoiceChat] 🎯 Auto-detected content type from first chunk: ${detectedType}`);
              this.currentContentType = detectedType;
            }
          }
        }
      });

      await this.waitForStreamingComplete();
    } catch (error) {
      console.error("[VoiceChat] TTS failed:", error);
      
      try {
        let fullText = "";
        for await (const chunk of textStream) {
          fullText += chunk;
        }
        if (fullText.trim()) {
          await hybridTtsService.speak(fullText, prefs, this.currentContentType);
        }
      } catch (fallbackError) {
        console.error("[VoiceChat] Fallback failed:", fallbackError);
      }
    } finally {
      this.visualization.stop();

      // Wait for audio to finish
      console.log("[VoiceChat] Waiting for audio...");
      for (const audio of activeAudioElements) {
        await this.waitForAudioToFinish(audio);
      }

      // Safety delay
      console.log("[VoiceChat] Audio done, waiting 2s...");
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Restore mic
      if (this.gainNode && this.audioContext) {
        this.gainNode.gain.setValueAtTime(1.0, this.audioContext.currentTime);
        console.log("[VoiceChat] 🔊 Mic restored");
      }

      this.isSpeaking = false;
      console.log("[VoiceChat] 👂 Resuming listening...");
      this.setState("listening");
      
      // Restart recognition
      this.startRecognition();
    }
  }

  private waitForAudioToFinish(audio: HTMLAudioElement): Promise<void> {
    return new Promise((resolve) => {
      if (audio.paused || audio.ended) {
        resolve();
        return;
      }
      
      const onEnd = () => {
        cleanup();
        resolve();
      };
      
      const cleanup = () => {
        audio.removeEventListener('ended', onEnd);
        audio.removeEventListener('error', onEnd);
      };
      
      audio.addEventListener('ended', onEnd);
      audio.addEventListener('error', onEnd);
      
      setTimeout(() => {
        cleanup();
        resolve();
      }, 60000);
    });
  }

  private async waitForStreamingComplete(): Promise<void> {
    return new Promise<void>((resolve) => {
      const checkComplete = setInterval(() => {
        if (!this.streamingTts.isStreaming()) {
          clearInterval(checkComplete);
          resolve();
        }
      }, 100);

      setTimeout(() => {
        clearInterval(checkComplete);
        resolve();
      }, 60000);
    });
  }

  private stopStreamingTts() {
    if (this.streamingCleanup) {
      this.streamingCleanup();
      this.streamingCleanup = null;
    }
    this.streamingTts.stop();
  }

  private startVolumeMonitoring() {
    if (!this.analyser || this.volumeCheckInterval !== null) return;

    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    
    this.volumeCheckInterval = window.setInterval(() => {
      if (!this.analyser || this.state !== "listening") return;

      this.analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
      const normalizedLevel = average / 255;

      if (this.callbacks.onVolumeChange) {
        this.callbacks.onVolumeChange(normalizedLevel);
      }
    }, 50);
  }

  private stopVolumeMonitoring() {
    if (this.volumeCheckInterval !== null) {
      clearInterval(this.volumeCheckInterval);
      this.volumeCheckInterval = null;
    }
  }

  async cleanup(): Promise<void> {
    await this.stop();
    this.stopStreamingTts();
    await this.visualization.cleanup();

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }

    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }

    this.analyser = null;
    this.recognition = null;
    this.isInitialized = false;
    this.isSpeaking = false;
    this.manualStop = false;
    this.hasPendingTranscript = false;
  }

  setGreeting(text: string) {
    this.greetingText = text;
  }

  getCachedTTSPreferences(): TTSPreferences | null {
    return this.cachedTTSPreferences;
  }

  setCachedTTSPreferences(preferences: TTSPreferences) {
    this.cachedTTSPreferences = preferences;
  }
}

export const voiceChatService = new VoiceChatService();