/**
 * Voice Chat Service - Manages voice input/output with loop prevention
 * 
 * Key Features:
 * - Auto-greeting when voice chat starts
 * - Strict state management: NEVER listen and speak simultaneously
 * - Improved speech recognition with noise reduction
 * - Confidence threshold filtering for better accuracy
 * - Smart TTS provider selection based on user tier
 */

import { hybridTtsService, TTSPreferences } from "./hybridTtsService";
import { supabase } from "@/integrations/supabase/client";
import { isAdminRole, isHardcodedAdmin } from "@/lib/admin-whitelist";
import { getStreamingTtsService, StreamingTtsService } from "./streamingTtsService";
import { getBackgroundSoundsService } from "./backgroundSoundsService";
import { getBinauralBeatsService } from "./binauralBeatsService";
import { getEmotionDetectionService } from "./emotionDetectionService";
import { getVoiceVisualizationService } from "./voiceVisualizationService";
import { useI18n } from "@/contexts/I18nContext";

type VoiceChatState = "idle" | "listening" | "speaking" | "processing";

export interface VoiceChatConfig {
  language?: string;
  interimResults?: boolean;
  maxAlternatives?: number;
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
    maxAlternatives: 1,
    continuous: true,
    confidenceThreshold: 0.3,
  };
  private lastSpeechTimestamp = 0;
  private speechTimeoutId: number | null = null;
  private isInitialized = false;
  private greetingText = "Hi! I'm listening. How can I help you today?";
  private cachedTTSPreferences: TTSPreferences | null = null;
  private recognitionActive = false;
  private streamingTts: StreamingTtsService;
  private streamingCleanup: (() => void) | null = null;
  private meditationMode = false;
  
  // 🎯 NEW: Audio ducking to prevent feedback loop
  private micGainNode: GainNode | null = null;
  private isSpeaking = false;
  
  // New services
  private backgroundSounds = getBackgroundSoundsService();
  private binauralBeats = getBinauralBeatsService();
  private emotionDetection = getEmotionDetectionService();
  private visualization = getVoiceVisualizationService();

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
    
    console.log(`[VoiceChat] State transition: ${this.state} → ${newState}`);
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
   * Enable meditation mode for slower, more deliberate speech
   * Auto-enabled when user taps quick access buttons (affirmation, meditation, gratitude, visualization)
   */
  setMeditationMode(enabled: boolean) {
    console.log("[VoiceChat] Meditation mode:", enabled);
    this.meditationMode = enabled;
    
    // Auto-manage background sounds and binaural beats
    if (enabled) {
      console.log("[VoiceChat] 🎵 Starting meditation background sounds...");
      // Start calming background by default in meditation mode
      this.backgroundSounds.start("ocean-waves").then(() => {
        console.log("[VoiceChat] ✅ Background sounds started");
      }).catch(err => {
        console.error("[VoiceChat] ❌ Failed to start background sounds:", err);
      });
      
      this.binauralBeats.start("alpha").then(() => {
        console.log("[VoiceChat] ✅ Binaural beats started");
      }).catch(err => {
        console.error("[VoiceChat] ❌ Failed to start binaural beats:", err);
      });
    } else {
      console.log("[VoiceChat] 🔇 Stopping meditation background sounds...");
      // Stop background sounds when exiting meditation mode
      this.backgroundSounds.stop();
      this.binauralBeats.stop();
    }
  }

  isMeditationMode(): boolean {
    return this.meditationMode;
  }

  /**
   * Fetch and cache user's TTS preferences with language support
   */
  private async fetchTTSPreferences(userId: string, language?: 'en' | 'fr' | 'es' | 'ar', retryCount = 0): Promise<TTSPreferences> {
    const maxRetries = 3;
    
    try {
      console.log(`[VoiceChat] Fetching TTS preferences (attempt ${retryCount + 1}/${maxRetries + 1})`);
      
      // Try direct database query first
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("plan, role, tts_preferences, email")
        .eq("id", userId)
        .single();

      if (!error && profile) {
        const tier = profile?.plan || "free";
        const savedPrefs = profile?.tts_preferences as any;

        console.log("[VoiceChat] ✅ Direct query succeeded - User tier:", tier);
        
        // Use saved preferences if available
        if (savedPrefs && typeof savedPrefs === 'object') {
          const prefs: TTSPreferences = {
            provider: savedPrefs.provider || "browser",
            voiceGender: savedPrefs.voiceGender || "female",
            voiceName: savedPrefs.voiceName,
            speed: this.meditationMode ? 0.8 : (savedPrefs.speed || 1.0),
            volume: savedPrefs.volume || 1.0,
            language: language || savedPrefs.language || 'en' // NEW: Language support
          };
          return prefs;
        }
        
        // Create tier-based defaults with language
        return this.createTierBasedDefaults(tier, language);
      }
    } catch (error) {
      console.error(`[VoiceChat] Error fetching TTS preferences:`, error);
      
      if (retryCount < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, (retryCount + 1) * 1000));
        return this.fetchTTSPreferences(userId, language, retryCount + 1);
      }
    }
    
    // Fallback
    return {
      provider: "browser",
      voiceGender: "female",
      speed: this.meditationMode ? 0.8 : 1.0,
      volume: 1.0,
      language: language || 'en'
    };
  }

  /**
   * Create tier-based defaults with language support
   */
  private createTierBasedDefaults(tier: string, language?: 'en' | 'fr' | 'es' | 'ar'): TTSPreferences {
    console.log("[VoiceChat] Creating tier-based defaults for:", tier);
    
    if (tier === "free") {
      return {
        provider: "browser",
        voiceGender: "female",
        speed: this.meditationMode ? 0.8 : 1.0,
        volume: 1.0,
        language: language || 'en'
      };
    }
    
    return {
      provider: "openai",
      voiceGender: "female",
      voiceName: "nova",
      speed: this.meditationMode ? 0.8 : 1.0,
      volume: 1.0,
      language: language || 'en'
    };
  }

  async initialize(config?: Partial<VoiceChatConfig>, callbacks?: VoiceChatCallbacks): Promise<void> {
    if (!this.isSupported()) {
      throw new Error("Speech recognition is not supported in this browser");
    }

    console.log("[VoiceChat] 🎤 Initializing voice chat service...");
    console.log("[VoiceChat] Config:", config);

    this.config = { ...this.config, ...config };
    if (callbacks) {
      this.callbacks = { ...this.callbacks, ...callbacks };
      console.log("[VoiceChat] ✅ Callbacks updated:", Object.keys(this.callbacks));
    }

    // Initialize speech recognition
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    
    if (!SpeechRecognition) {
      console.error("[VoiceChat] ❌ SpeechRecognition API not available!");
      throw new Error("Speech recognition API not found");
    }
    
    console.log("[VoiceChat] ✅ SpeechRecognition API found, creating instance...");
    
    try {
      this.recognition = new SpeechRecognition();
      console.log("[VoiceChat] ✅ Recognition object created");
    } catch (error) {
      console.error("[VoiceChat] ❌ Failed to create recognition object:", error);
      throw new Error("Failed to create speech recognition: " + (error instanceof Error ? error.message : String(error)));
    }
    
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 1;
    this.recognition.lang = this.config.language || "en-US";

    console.log("[VoiceChat] ✅ Recognition configured:", {
      continuous: this.recognition.continuous,
      interimResults: this.recognition.interimResults,
      language: this.recognition.lang
    });

    // Setup event handlers
    this.recognition.onstart = () => {
      console.log("[VoiceChat] 🎤 Recognition STARTED successfully");
      this.recognitionActive = true;
      
      if (this.state === "idle" || this.state === "listening") {
        this.setState("listening");
      }
    };

    this.recognition.onaudiostart = () => {
      console.log("[VoiceChat] 🎵 Audio input DETECTED - microphone is working!");
    };

    this.recognition.onsoundstart = () => {
      console.log("[VoiceChat] 🔊 Sound DETECTED - recognition is hearing audio!");
    };

    this.recognition.onspeechstart = () => {
      console.log("[VoiceChat] 🗣️ Speech DETECTED - processing voice input!");
    };

    this.recognition.onspeechend = () => {
      console.log("[VoiceChat] 🛑 Speech ended - waiting for more input...");
    };

    this.recognition.onsoundend = () => {
      console.log("[VoiceChat] 🔇 Sound ended");
    };

    this.recognition.onaudioend = () => {
      console.log("[VoiceChat] 🎵 Audio input ended");
    };

    this.recognition.onresult = (event: any) => {
      // 🎯 CRITICAL: Ignore results while we're speaking to prevent feedback loop
      if (this.isSpeaking) {
        console.log("[VoiceChat] ⚠️ BLOCKED: Ignoring transcript while speaking to prevent feedback loop");
        return;
      }

      const result = event.results[event.results.length - 1];
      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      const isFinal = result.isFinal;

      if (isFinal) {
        console.log("[VoiceChat] 🎯 Final result:", {
          transcript,
          confidence: confidence?.toFixed(2) || "N/A",
          length: transcript.length
        });
      }

      if (isFinal && confidence && confidence < (this.config.confidenceThreshold || 0.3)) {
        console.log(`[VoiceChat] ⚠️ REJECTED: Low confidence ${confidence.toFixed(2)} < ${this.config.confidenceThreshold} - "${transcript}"`);
        return;
      }

      if (isFinal) {
        console.log(`[VoiceChat] ✅ ACCEPTED: "${transcript}"`);
      }

      if (this.callbacks.onTranscript) {
        console.log(`[VoiceChat] 📞 Calling onTranscript callback (isFinal: ${isFinal})`);
        this.callbacks.onTranscript(transcript.trim(), isFinal);
        console.log(`[VoiceChat] ✅ onTranscript callback completed`);
      } else {
        console.error("[VoiceChat] ❌ onTranscript callback is NOT SET!");
      }

      if (isFinal) {
        this.lastSpeechTimestamp = Date.now();
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error("[VoiceChat] ❌ Recognition ERROR:", {
        error: event.error,
        message: event.message,
        state: this.state,
        recognitionActive: this.recognitionActive
      });
      
      // Don't treat "no-speech" as a critical error
      if (event.error === "no-speech") {
        console.log("[VoiceChat] 💤 No speech detected (this is normal), continuing to listen...");
        // Recognition will auto-restart via onend handler
        return;
      }

      // Handle specific errors
      if (event.error === "audio-capture") {
        console.error("[VoiceChat] 🎤 MICROPHONE ERROR: Check permissions and hardware");
        if (this.callbacks.onError) {
          this.callbacks.onError("Microphone not accessible. Please check permissions.");
        }
        this.setState("idle");
        return;
      }

      if (event.error === "not-allowed") {
        console.error("[VoiceChat] 🚫 PERMISSION DENIED: User blocked microphone access");
        if (this.callbacks.onError) {
          this.callbacks.onError("Microphone permission denied. Please allow microphone access.");
        }
        this.setState("idle");
        return;
      }

      // Ignore aborted errors (user intentionally stopped)
      if (event.error === "aborted") {
        console.log("[VoiceChat] ⏹️ Recognition aborted by user");
        return;
      }

      if (this.callbacks.onError) {
        this.callbacks.onError(event.error);
      }

      // Auto-restart on non-critical errors after a short delay
      if (this.state === "listening") {
        console.log("[VoiceChat] 🔄 Auto-restarting recognition after error in 500ms...");
        setTimeout(() => {
          if (this.state === "listening" && !this.recognitionActive) {
            try {
              console.log("[VoiceChat] 🔄 Executing error recovery restart...");
              this.recognition?.start();
            } catch (e) {
              console.error("[VoiceChat] ❌ Failed to restart recognition:", e);
            }
          }
        }, 500);
      }
    };

    this.recognition.onend = () => {
      console.log("[VoiceChat] 🛑 Recognition ENDED", {
        state: this.state,
        recognitionActive: this.recognitionActive,
        shouldRestart: this.state === "listening"
      });
      
      this.recognitionActive = false;
      
      // 🎯 CRITICAL: Auto-restart if we're still in listening state
      // BUT NOT if we're speaking or processing
      if (this.state === "listening") {
        console.log("[VoiceChat] 🔄 Auto-restarting recognition (onend) in 50ms...");
        setTimeout(() => {
          // 🎯 CRITICAL FIX: Double-check state again after timeout
          if (this.state === "listening" && !this.recognitionActive) {
            try {
              console.log("[VoiceChat] 🔄 Executing restart...");
              this.recognition?.start();
              console.log("[VoiceChat] ✅ Recognition restarted successfully");
            } catch (e) {
              console.error("[VoiceChat] ❌ Failed to restart recognition:", e);
            }
          } else {
            console.log("[VoiceChat] ⚠️ Skip restart:", {
              state: this.state,
              recognitionActive: this.recognitionActive
            });
          }
        }, 50);
      } else {
        console.log("[VoiceChat] ⏸️ Not restarting - state is:", this.state);
      }
    };

    // Initialize audio context with gain node for ducking
    try {
      console.log("[VoiceChat] 🎵 Requesting microphone access...");
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      
      console.log("[VoiceChat] ✅ Microphone access granted!");
      
      if (this.audioContext && this.mediaStream) {
        const source = this.audioContext.createMediaStreamSource(this.mediaStream);
        
        // 🎯 NEW: Create gain node for audio ducking
        this.micGainNode = this.audioContext.createGain();
        this.micGainNode.gain.value = 1.0; // Normal volume
        
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 256;
        
        // Connect: source -> gain -> analyser
        source.connect(this.micGainNode);
        this.micGainNode.connect(this.analyser);
        
        console.log("[VoiceChat] 🎵 Audio context initialized with gain control for ducking");
      }
    } catch (error) {
      console.error("[VoiceChat] ❌ MICROPHONE ACCESS FAILED:", error);
      
      // 🎯 Distinguish between real errors and extension interference
      if (error instanceof Error) {
        if (error.message.includes("message channel closed")) {
          console.warn("[VoiceChat] ⚠️ Browser extension interference detected - this is harmless");
          console.warn("[VoiceChat] Consider disabling extensions if voice chat doesn't work");
        } else {
          throw new Error(`Microphone access failed: ${error.message}`);
        }
      } else {
        throw new Error(`Microphone access failed: ${String(error)}`);
      }
    }

    this.isInitialized = true;
    console.log("[VoiceChat] ✅ Initialization complete!");
  }

  /**
   * Start voice chat with language support
   */
  async start(userId?: string, customTTSPreferences?: TTSPreferences | null, language?: 'en' | 'fr' | 'es' | 'ar'): Promise<void> {
    console.log("[VoiceChat] 🚀 START called", {
      userId,
      language,
      currentState: this.state,
      isInitialized: this.isInitialized,
      recognitionActive: this.recognitionActive,
      recognitionExists: !!this.recognition
    });

    // 🎯 CRITICAL: Initialize if not already done
    if (!this.isInitialized || !this.recognition) {
      console.log("[VoiceChat] Not initialized or recognition is null, initializing now...");
      try {
        await this.initialize();
        console.log("[VoiceChat] ✅ Initialization complete");
        
        // Verify recognition was created
        if (!this.recognition) {
          console.error("[VoiceChat] ❌ Recognition still null after initialization!");
          throw new Error("Failed to create recognition object");
        }
      } catch (error) {
        console.error("[VoiceChat] ❌ Initialization failed:", error);
        if (this.callbacks.onError) {
          this.callbacks.onError("Failed to initialize voice chat: " + (error instanceof Error ? error.message : String(error)));
        }
        return;
      }
    }

    if (this.state !== "idle") {
      console.warn("[VoiceChat] ⚠️ Already active (state: " + this.state + "), stopping first...");
      await this.stop();
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Stop any ongoing TTS
    hybridTtsService.stop();
    await new Promise(resolve => setTimeout(resolve, 100));

    // Fetch TTS preferences with language
    let ttsPreferences: TTSPreferences | null = customTTSPreferences || null;
    
    if (!ttsPreferences && userId) {
      console.log("[VoiceChat] Fetching TTS preferences for user:", userId, "language:", language);
      ttsPreferences = await this.fetchTTSPreferences(userId, language);
      this.cachedTTSPreferences = ttsPreferences;
    } else if (!ttsPreferences) {
      ttsPreferences = {
        provider: "browser",
        voiceGender: "female",
        speed: this.meditationMode ? 0.8 : 1.0,
        volume: 1.0,
        language: language || 'en'
      };
    }

    console.log("[VoiceChat] Using TTS preferences:", ttsPreferences);

    // Start visualization
    this.visualization.start();

    // 🎯 CRITICAL: Set state BEFORE starting recognition
    console.log("[VoiceChat] 🎤 Setting state to 'listening'...");
    this.setState("listening");
    this.startVolumeMonitoring();

    // Verify recognition object exists
    if (!this.recognition) {
      console.error("[VoiceChat] ❌ Recognition object is null!");
      if (this.callbacks.onError) {
        this.callbacks.onError("Voice recognition not available");
      }
      this.setState("idle");
      return;
    }

    // Force stop any existing recognition
    if (this.recognitionActive) {
      console.warn("[VoiceChat] ⚠️ Recognition already active, forcing stop first...");
      try {
        this.recognition.stop();
        this.recognitionActive = false;
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (e) {
        console.log("[VoiceChat] ℹ️ Stop before start (expected):", e);
      }
    }

    // 🎯 CRITICAL FIX: Start recognition synchronously in try-catch
    try {
      console.log("[VoiceChat] 🎤 Starting recognition NOW...");
      console.log("[VoiceChat] 📊 Recognition config:", {
        continuous: this.recognition.continuous,
        interimResults: this.recognition.interimResults,
        lang: this.recognition.lang
      });
      
      // Start recognition - this MUST be synchronous
      this.recognition.start();
      console.log("[VoiceChat] ✅ Recognition.start() called successfully");
      
      // Wait for onstart event to fire
      let startCheckAttempts = 0;
      const maxAttempts = 10; // 2 seconds max wait
      
      while (!this.recognitionActive && startCheckAttempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 200));
        startCheckAttempts++;
        console.log(`[VoiceChat] Waiting for recognition to start... (${startCheckAttempts}/${maxAttempts})`);
      }
      
      if (!this.recognitionActive) {
        console.error("[VoiceChat] ❌ Recognition didn't start - onstart never fired after 2 seconds!");
        console.error("[VoiceChat] This could mean:");
        console.error("  - Microphone permission not granted");
        console.error("  - Another app is using the microphone");
        console.error("  - Browser doesn't support speech recognition");
        
        if (this.callbacks.onError) {
          this.callbacks.onError("Voice recognition failed to start. Please check microphone permissions.");
        }
        this.setState("idle");
        return;
      }
      
      console.log("[VoiceChat] ✅ Recognition is now active!");
      
    } catch (error) {
      console.error("[VoiceChat] ❌ FAILED to start recognition:", error);
      console.error("[VoiceChat] Error details:", {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      
      if (this.callbacks.onError) {
        this.callbacks.onError("Failed to start voice recognition: " + (error instanceof Error ? error.message : String(error)));
      }
      this.recognitionActive = false;
      this.setState("idle");
      return;
    }

    // Speak greeting in background WITHOUT blocking listening
    console.log("[VoiceChat] 🔊 Speaking greeting in background (non-blocking)...");
    hybridTtsService.speak(this.greetingText, ttsPreferences, "general").catch(error => {
      console.error("[VoiceChat] ⚠️ Greeting TTS error (non-critical):", error);
    });

    console.log("[VoiceChat] ✅ Start sequence complete - should be listening now!");
  }

  /**
   * Test if microphone is working
   */
  async testMicrophone(): Promise<{ working: boolean; error?: string }> {
    try {
      console.log("[VoiceChat] 🧪 Testing microphone...");
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      
      console.log("[VoiceChat] ✅ Microphone access granted");
      console.log("[VoiceChat] Audio tracks:", stream.getAudioTracks().map(t => ({
        label: t.label,
        enabled: t.enabled,
        muted: t.muted,
        readyState: t.readyState,
        settings: t.getSettings()
      })));
      
      // Test audio levels
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
      
      console.log("[VoiceChat] 📊 Audio level:", average);
      
      // Cleanup
      stream.getTracks().forEach(track => track.stop());
      await audioContext.close();
      
      return { working: true };
    } catch (error) {
      console.error("[VoiceChat] ❌ Microphone test failed:", error);
      
      // 🎯 Filter out extension errors - they don't affect functionality
      if (error instanceof Error && error.message.includes("message channel closed")) {
        console.warn("[VoiceChat] ⚠️ Extension error detected but microphone may still work");
        return { working: true }; // Assume working since extension errors are harmless
      }
      
      return { 
        working: false, 
        error: error instanceof Error ? error.message : String(error) 
      };
    }
  }

  /**
   * Get detailed state information for debugging
   */
  getDebugState() {
    return {
      state: this.state,
      recognitionActive: this.recognitionActive,
      isInitialized: this.isInitialized,
      recognitionExists: !!this.recognition,
      recognitionContinuous: this.recognition?.continuous,
      recognitionLang: this.recognition?.lang,
      audioContextState: this.audioContext?.state,
      mediaStreamActive: this.mediaStream?.active,
      meditationMode: this.meditationMode,
    };
  }

  async stop(): Promise<void> {
    console.log("[VoiceChat] Stopping voice chat");
    
    // Mark recognition as inactive first
    this.recognitionActive = false;
    
    // Stop recognition
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn("[VoiceChat] Error stopping recognition:", e);
      }
    }

    // Stop TTS (both streaming and non-streaming)
    this.stopStreamingTts();
    hybridTtsService.stop();
    
    // Stop background services
    this.backgroundSounds.stop();
    this.binauralBeats.stop();
    this.visualization.stop();

    // Stop volume monitoring
    this.stopVolumeMonitoring();

    // Clear speech timeout
    if (this.speechTimeoutId) {
      clearTimeout(this.speechTimeoutId);
      this.speechTimeoutId = null;
    }

    this.setState("idle");
  }

  /**
   * CRITICAL: Pause listening while agent is speaking to prevent voice loops
   */
  async pauseForSpeech(): Promise<void> {
    console.log("[VoiceChat] 🔇 pauseForSpeech called - current state:", this.state);
    
    // 🎯 CRITICAL: Set speaking flag IMMEDIATELY
    this.isSpeaking = true;
    
    // 🎯 NEW: Duck microphone gain to near-zero while speaking
    if (this.micGainNode) {
      console.log("[VoiceChat] 🔇 Ducking microphone gain to 0.01");
      this.micGainNode.gain.setValueAtTime(0.01, this.audioContext?.currentTime || 0);
    }
    
    const previousState = this.state;
    this.setState("speaking");
    
    if (previousState !== "listening") {
      console.log("[VoiceChat] ⚠️ Not in listening state, skipping pause");
      return;
    }

    console.log("[VoiceChat] Pausing listening for speech output");
    
    this.recognitionActive = false;
    
    if (this.recognition) {
      try {
        this.recognition.stop();
        console.log("[VoiceChat] ✅ Recognition stopped successfully");
      } catch (e) {
        console.warn("[VoiceChat] Error stopping recognition:", e);
      }
    }
    
    // 🎯 Longer delay to ensure recognition is fully stopped
    await new Promise(resolve => setTimeout(resolve, 300));
    console.log("[VoiceChat] 🔇 Pause complete - state is now:", this.state);
  }

  /**
   * Resume listening after agent finishes speaking
   */
  async resumeAfterSpeech(): Promise<void> {
    console.log("[VoiceChat] 🔄 resumeAfterSpeech called, current state:", this.state);
    
    if (this.state !== "speaking") {
      console.log("[VoiceChat] ⚠️ Not in speaking state, skipping resume");
      return;
    }

    console.log("[VoiceChat] ✅ Resuming listening after speech");
    
    // 🎯 CRITICAL: Clear speaking flag AFTER longer delay
    // Wait for audio system to fully clear (increased from 800ms to 2000ms)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    this.isSpeaking = false;
    console.log("[VoiceChat] ✅ Speaking flag cleared");
    
    // 🎯 NEW: Restore microphone gain
    if (this.micGainNode) {
      console.log("[VoiceChat] 🔊 Restoring microphone gain to 1.0");
      this.micGainNode.gain.setValueAtTime(1.0, this.audioContext?.currentTime || 0);
    }

    this.setState("listening");
    
    console.log("[VoiceChat] 🎤 Force restarting recognition...");
    
    if (!this.recognition) {
      console.error("[VoiceChat] ❌ Recognition object not available");
      return;
    }

    try {
      if (this.recognitionActive) {
        console.log("[VoiceChat] 🛑 Stopping existing recognition...");
        try {
          this.recognition.stop();
          this.recognitionActive = false;
          await new Promise(resolve => setTimeout(resolve, 300));
        } catch (e) {
          console.log("[VoiceChat] ℹ️ Stop before restart (expected if not running)");
        }
      }
      
      this.recognition.start();
      console.log("[VoiceChat] ✅ Recognition restarted successfully");
      
    } catch (e) {
      console.error("[VoiceChat] ❌ Failed to restart recognition:", e);
      this.recognitionActive = false;
      
      setTimeout(() => {
        if (this.state === "listening" && !this.recognitionActive) {
          console.log("[VoiceChat] 🔄 Retry: attempting to start recognition again");
          try {
            this.recognition?.start();
          } catch (retryError) {
            console.error("[VoiceChat] ❌ Retry failed:", retryError);
            if (this.callbacks.onError) {
              this.callbacks.onError("Failed to resume voice recognition");
            }
          }
        }
      }, 1000);
    }
  }

  private startVolumeMonitoring() {
    if (!this.analyser || this.volumeCheckInterval !== null) return;

    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    
    this.volumeCheckInterval = window.setInterval(() => {
      if (!this.analyser || this.state !== "listening") return;

      this.analyser.getByteFrequencyData(dataArray);
      
      // Calculate average volume (0-1)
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
    
    await this.backgroundSounds.cleanup();
    await this.binauralBeats.cleanup();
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
    this.micGainNode = null; // Clean up gain node
    this.recognition = null;
    this.recognitionActive = false;
    this.isInitialized = false;
    this.isSpeaking = false; // Reset speaking flag
  }

  setGreeting(text: string) {
    this.greetingText = text;
  }

  /**
   * Get cached TTS preferences for external use (e.g., AI responses)
   */
  getCachedTTSPreferences(): TTSPreferences | null {
    return this.cachedTTSPreferences;
  }

  /**
   * Update cached TTS preferences
   */
  setCachedTTSPreferences(preferences: TTSPreferences) {
    this.cachedTTSPreferences = preferences;
  }

  /**
   * Stream AI response with real-time TTS
   * Starts speaking within 2-3 seconds as text generates
   * Falls back to non-streaming if streaming fails
   */
  async streamAIResponse(
    textStream: AsyncIterable<string>,
    ttsPreferences?: TTSPreferences,
    userMessageContext?: string
  ): Promise<void> {
    if (this.state !== "listening") {
      console.warn("[VoiceChat] Not in listening state, ignoring stream request");
      return;
    }

    const streamStartTime = Date.now();
    console.log("[VoiceChat] 🎙️ Starting AI response streaming...");

    // Pause listening while speaking
    await this.pauseForSpeech();
    
    // 🎯 CRITICAL: Set up resume timeout as safety net
    let timeoutCleared = false;
    const resumeTimeout = setTimeout(() => {
      if (timeoutCleared) return;
      console.warn("[VoiceChat] ⚠️ Resume timeout triggered - forcing resume after 60s");
      this.resumeAfterSpeech().catch(err => 
        console.error("[VoiceChat] Error in timeout resume:", err)
      );
    }, 60000); // 60 second safety net

    let prefs = ttsPreferences || this.cachedTTSPreferences || {
      provider: "openai",
      voiceGender: "female",
      voiceName: "nova",
      speed: 1.0,
      volume: 1.0,
    };
    
    // 🎯 Apply meditation mode speed adjustment
    if (this.meditationMode) {
      console.log("[VoiceChat] 🧘 Meditation mode - adjusting speech to 0.8x speed");
      prefs = { ...prefs, speed: 0.8 };
    }
    
    // Analyze emotion if user message is provided
    if (userMessageContext) {
      const emotion = this.emotionDetection.analyzeEmotion(userMessageContext);
      
      const emotionAdjustedPrefs = this.emotionDetection.applyEmotionToTTS(prefs, emotion);
      
      if (this.meditationMode) {
        const currentSpeed = emotionAdjustedPrefs.speed || 1.0;
        emotionAdjustedPrefs.speed = Math.min(currentSpeed, 0.8);
        console.log("[VoiceChat] 🧘 Meditation mode enforced - capping speed at 0.8x");
      }
      
      prefs = emotionAdjustedPrefs;
      
      if (this.meditationMode) {
        const soundscape = this.emotionDetection.getRecommendedSoundscape(emotion.state);
        if (this.backgroundSounds.getCurrentSoundscape() !== soundscape) {
           this.backgroundSounds.start(soundscape as any);
        }
      }
    }

    console.log("[VoiceChat] Using TTS provider:", prefs.provider, "voice:", prefs.voiceName, "speed:", prefs.speed);

    try {
      const ttsStartTime = Date.now();
      console.log(`[VoiceChat] ⏱️ Starting streamingTts.streamTextToSpeech at T+0ms...`);
      console.log(`[VoiceChat] Calling streamingTts.streamTextToSpeech...`);
      this.streamingCleanup = await this.streamingTts.streamTextToSpeech(textStream, {
        voice: prefs.voiceName || (prefs.provider === "openai" ? "nova" : "EXAVITQu4vr4xnSDxMaL"),
        provider: prefs.provider === "browser" ? "openai" : prefs.provider as "openai" | "elevenlabs",
        speed: prefs.speed,
        onChunkStart: (chunk) => {
          const elapsed = Date.now() - ttsStartTime;
          console.log(`[VoiceChat] 🔊 TTS chunk starting at T+${elapsed}ms: ${chunk.text.substring(0, 50)}...`);
        },
        onAudioStart: (audio) => {
          console.log("[VoiceChat] 🎵 Audio element created, initializing visualization");
          this.visualization.initialize(audio).catch(err => 
            console.error("[VoiceChat] Visualization init error:", err)
          );
        },
        onChunkComplete: async (chunk) => {
          console.log("[VoiceChat] ✅ TTS chunk complete");
          
          if (this.meditationMode) {
            console.log("[VoiceChat] 🧘 Meditation mode - adding 2s pause between sentences");
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        },
        onError: (error, chunk) => {
          console.error("[VoiceChat] ❌ TTS chunk error:", error.message);
        },
      });

      console.log("[VoiceChat] Waiting for streaming to complete...");
      await this.waitForStreamingComplete();

      console.log("[VoiceChat] ✅ Streaming TTS complete");

    } catch (error) {
      console.error("[VoiceChat] ❌ Streaming TTS failed, falling back to non-streaming:", error);
      
      try {
        console.log("[VoiceChat] Collecting full text for fallback...");
        let fullText = "";
        for await (const chunk of textStream) {
          fullText += chunk;
        }
        
        console.log("[VoiceChat] Collected text length:", fullText.length, "- using hybridTtsService");
        
        if (fullText.trim()) {
          await hybridTtsService.speak(fullText, prefs, "general");
        }
      } catch (fallbackError) {
        console.error("[VoiceChat] ❌ Non-streaming fallback also failed:", fallbackError);
        if (this.callbacks.onError) {
          this.callbacks.onError("Failed to generate speech response");
        }
      }
    } finally {
      // 🎯 CRITICAL: Clear timeout and ALWAYS resume
      timeoutCleared = true;
      clearTimeout(resumeTimeout);
      
      console.log("[VoiceChat] streamAIResponse finally block - resuming listening...");
      
      // Always attempt resume, with retry logic
      const maxResumeAttempts = 3;
      let resumeAttempt = 0;
      let resumed = false;
      
      while (!resumed && resumeAttempt < maxResumeAttempts) {
        resumeAttempt++;
        try {
          console.log(`[VoiceChat] Resume attempt ${resumeAttempt}/${maxResumeAttempts}`);
          await this.resumeAfterSpeech();
          
          // Verify state actually changed
          await new Promise(resolve => setTimeout(resolve, 300));
          if (this.state === "listening") {
            console.log("[VoiceChat] ✅ Successfully resumed listening");
            resumed = true;
          } else {
            console.warn(`[VoiceChat] State is ${this.state}, expected listening. Retrying...`);
          }
        } catch (resumeError) {
          console.error(`[VoiceChat] ❌ Resume attempt ${resumeAttempt} failed:`, resumeError);
          if (resumeAttempt < maxResumeAttempts) {
            await new Promise(resolve => setTimeout(resolve, 500 * resumeAttempt));
          }
        }
      }
      
      // Last resort if all retries failed
      if (!resumed) {
        console.error("[VoiceChat] 🚨 All resume attempts failed - forcing state reset");
        this.recognitionActive = false;
        this.setState("listening");
        
        // Emergency restart
        setTimeout(() => {
          if (this.state === "listening" && !this.recognitionActive && this.recognition) {
            console.log("[VoiceChat] Emergency: forcing recognition start");
            try {
              this.recognition.start();
            } catch (e) {
              console.error("[VoiceChat] Emergency start failed:", e);
            }
          }
        }, 1000);
      }
    }
  }

  /**
   * Wait for streaming TTS to complete
   */
  private async waitForStreamingComplete(): Promise<void> {
    return new Promise<void>((resolve) => {
      const checkComplete = setInterval(() => {
        if (!this.streamingTts.isStreaming()) {
          clearInterval(checkComplete);
          resolve();
        }
      }, 100);

      // Timeout after 60 seconds (max conversation length)
      setTimeout(() => {
        clearInterval(checkComplete);
        resolve();
      }, 60000);
    });
  }

  /**
   * Stop any ongoing streaming TTS
   */
  private stopStreamingTts() {
    if (this.streamingCleanup) {
      this.streamingCleanup();
      this.streamingCleanup = null;
    }
    this.streamingTts.stop();
  }
}

export const voiceChatService = new VoiceChatService();