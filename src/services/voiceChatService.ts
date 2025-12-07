/**
 * Voice Chat Service - CORRECTED VERSION
 * 
 * CORRECT FLOW:
 * - When USER talks → Recognition ON (we need to hear them!)
 * - When AI talks → Recognition OFF (don't hear ourselves!)
 */

import { hybridTtsService, TTSPreferences } from "./hybridTtsService";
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
  private volumeCheckInterval: number | null = null;
  private state: VoiceChatState = "idle";
  private callbacks: VoiceChatCallbacks = {};
  private config: VoiceChatConfig = {
    language: "en-US",
    interimResults: true,
    continuous: true,
    confidenceThreshold: 0.3,
  };
  private isInitialized = false;
  private greetingText = "Hi! I'm listening. How can I help you today?";
  private cachedTTSPreferences: TTSPreferences | null = null;
  private streamingTts: StreamingTtsService;
  private streamingCleanup: (() => void) | null = null;
  private emotionDetection = getEmotionDetectionService();
  private visualization = getVoiceVisualizationService();
  private restartTimeout: number | null = null;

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
    
    console.log(`[VoiceChat] ${this.state} → ${newState}`);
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

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = this.config.language || "en-US";

    // ✅ CORRECT: Only process when LISTENING (user is talking)
    this.recognition.onresult = (event: any) => {
      if (this.state !== "listening") {
        console.log(`[VoiceChat] ⛔ Ignoring transcript - not listening (state: ${this.state})`);
        return;
      }

      const result = event.results[event.results.length - 1];
      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      const isFinal = result.isFinal;

      if (isFinal && confidence && confidence < (this.config.confidenceThreshold || 0.3)) {
        console.log(`[VoiceChat] Low confidence: ${confidence.toFixed(2)}`);
        return;
      }

      if (this.callbacks.onTranscript) {
        this.callbacks.onTranscript(transcript.trim(), isFinal);
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error("[VoiceChat] Error:", event.error);
      
      if (event.error === "no-speech") {
        return;
      }

      if (this.callbacks.onError) {
        this.callbacks.onError(event.error);
      }
    };

    this.recognition.onend = () => {
      console.log("[VoiceChat] Recognition ended");
      
      // ✅ CORRECT: Only restart if we SHOULD be listening
      if (this.state === "listening") {
        if (this.restartTimeout) {
          clearTimeout(this.restartTimeout);
        }
        
        this.restartTimeout = window.setTimeout(() => {
          if (this.state === "listening") {
            console.log("[VoiceChat] Auto-restarting recognition...");
            try {
              this.recognition?.start();
            } catch (e) {
              console.warn("[VoiceChat] Restart failed:", e);
            }
          }
        }, 100);
      }
    };

    try {
      // Create AudioContext FIRST with cross-browser support
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error("AudioContext not supported in this browser");
      }
      
      this.audioContext = new AudioContextClass();
      console.log("[VoiceChat] AudioContext created, state:", this.audioContext.state);
      
      // Resume if suspended (required by some browsers)
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
        console.log("[VoiceChat] AudioContext resumed");
      }
      
      // Then get media stream
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      console.log("[VoiceChat] Media stream obtained");
      
      // Verify AudioContext is still valid
      if (!this.audioContext) {
        throw new Error("AudioContext became null after media stream setup");
      }
      
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      console.log("[VoiceChat] Audio analyzer connected");
    } catch (error) {
      console.error("[VoiceChat] Microphone setup failed:", error);
      throw error;
    }

    this.isInitialized = true;
    console.log("[VoiceChat] ✅ Initialized");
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
    
    // ✅ CORRECT: Start in LISTENING state so user can talk
    this.setState("listening");
    this.startVolumeMonitoring();

    try {
      this.recognition.start();
      console.log("[VoiceChat] ✅ Recognition started - ready to listen");
    } catch (error) {
      console.error("[VoiceChat] Failed to start:", error);
      this.setState("idle");
      throw error;
    }

    // Speak greeting (non-blocking)
    hybridTtsService.speak(this.greetingText, ttsPreferences, "general").catch(err => {
      console.warn("[VoiceChat] Greeting error:", err);
    });
  }

  async stop(): Promise<void> {
    console.log("[VoiceChat] Stopping...");
    
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        // Ignore
      }
    }

    this.stopStreamingTts();
    hybridTtsService.stop();
    this.visualization.stop();
    this.stopVolumeMonitoring();

    this.setState("idle");
  }

  /**
   * ✅ CORRECT FLOW:
   * 1. Switch to "speaking" state (stops listening)
   * 2. Stop recognition so we don't hear ourselves
   * 3. Play AI response
   * 4. Wait for audio to finish
   * 5. Switch back to "listening" state
   * 6. Restart recognition so user can talk
   */
  async streamAIResponse(
    textStream: AsyncIterable<string>,
    ttsPreferences?: TTSPreferences,
    userMessageContext?: string
  ): Promise<void> {
    console.log("[VoiceChat] 🎙️ AI starting to speak...");

    // ✅ STEP 1: Switch to speaking state IMMEDIATELY
    this.setState("speaking");
    
    // ✅ STEP 2: Stop recognition so we don't hear ourselves
    if (this.recognition) {
      try {
        this.recognition.stop();
        console.log("[VoiceChat] 🛑 Recognition stopped for AI response");
      } catch (e) {
        // Ignore
      }
    }

    // Wait a moment for recognition to fully stop
    await new Promise(resolve => setTimeout(resolve, 300));

    let prefs = ttsPreferences || this.cachedTTSPreferences || {
      provider: "openai",
      voiceGender: "female",
      voiceName: "nova",
      speed: 1.0,
      volume: 1.0,
    };
    
    if (userMessageContext) {
      const emotion = this.emotionDetection.analyzeEmotion(userMessageContext);
      prefs = this.emotionDetection.applyEmotionToTTS(prefs, emotion);
    }

    const activeAudioElements: HTMLAudioElement[] = [];

    try {
      // ✅ STEP 3: Play TTS
      this.streamingCleanup = await this.streamingTts.streamTextToSpeech(textStream, {
        voice: prefs.voiceName || (prefs.provider === "openai" ? "nova" : "EXAVITQu4vr4xnSDxMaL"),
        provider: prefs.provider === "browser" ? "openai" : prefs.provider as "openai" | "elevenlabs",
        speed: prefs.speed,
        onAudioStart: (audio) => {
          activeAudioElements.push(audio);
          if (this.visualization.isVisualizationActive()) {
            this.visualization.stop();
          }
          this.visualization.initialize(audio).catch(err => console.error(err));
          this.visualization.start();
        },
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
          await hybridTtsService.speak(fullText, prefs, "general");
        }
      } catch (fallbackError) {
        console.error("[VoiceChat] Fallback failed:", fallbackError);
      }
    } finally {
      this.visualization.stop();

      // ✅ STEP 4: Wait for ALL audio to finish
      console.log("[VoiceChat] Waiting for audio to finish...");
      for (const audio of activeAudioElements) {
        await this.waitForAudioToFinish(audio);
      }

      // Extra safety delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // ✅ STEP 5: Switch back to listening state
      console.log("[VoiceChat] 👂 Resuming listening...");
      this.setState("listening");
      
      // ✅ STEP 6: Restart recognition so user can talk again
      if (this.recognition) {
        try {
          this.recognition.start();
          console.log("[VoiceChat] ✅ Recognition restarted - ready for user input");
        } catch (e) {
          console.error("[VoiceChat] Failed to resume:", e);
        }
      }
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

    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }

    this.analyser = null;
    this.recognition = null;
    this.isInitialized = false;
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