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
    confidenceThreshold: 0.65,
  };
  private lastSpeechTimestamp = 0;
  private speechTimeoutId: number | null = null;
  private isInitialized = false;
  private greetingText = "Hi! I'm listening. How can I help you today?";
  private cachedTTSPreferences: TTSPreferences | null = null;
  private recognitionActive = false; // Track if recognition is actively running
  private streamingTts: StreamingTtsService;
  private streamingCleanup: (() => void) | null = null;
  private meditationMode = false;
  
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
   * Fetch and cache user's TTS preferences with smart tier-based defaults
   * Now with direct database query for faster, more reliable access
   * 
   * RESPECTS USER PREFERENCE: Uses their selected TTS provider (OpenAI/ElevenLabs/Browser)
   */
  private async fetchTTSPreferences(userId: string, retryCount = 0): Promise<TTSPreferences> {
    const maxRetries = 3;
    
    try {
      console.log(`[VoiceChat] Fetching TTS preferences (attempt ${retryCount + 1}/${maxRetries + 1})`);
      
      // 🚀 TRY 1: Direct database query (fastest)
      try {
        const timeoutPromise = new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Direct query timeout')), 8000) // 8 second timeout
        );
        
        const fetchPromise = supabase
          .from("profiles")
          .select("plan, role, tts_preferences, email")
          .eq("id", userId)
          .single();
        
        const { data: profile, error } = await Promise.race([fetchPromise, timeoutPromise]) as any;

        if (!error && profile) {
          const tier = profile?.plan || "free";
          const role = profile?.role || "";
          const email = (profile?.email || "").toString().trim().toLowerCase();
          const savedPrefs = profile?.tts_preferences as any;

          console.log("[VoiceChat] ✅ Direct query succeeded - User tier:", tier, "role:", role, "email:", email);
          console.log("[VoiceChat] Raw saved preferences from DB:", JSON.stringify(savedPrefs, null, 2));

          const adminByEmail = isHardcodedAdmin(email);
          const adminByRole = isAdminRole(role);
          const isAdmin = adminByEmail || adminByRole;

          console.log("[VoiceChat] Admin detection:", {
            email,
            role,
            adminByEmail,
            adminByRole,
            isAdmin,
          });
          
          // Use saved preferences if available, otherwise create tier-based defaults
          if (savedPrefs && typeof savedPrefs === 'object') {
            console.log("[VoiceChat] ✅ Using saved TTS preferences:", savedPrefs);
            const prefs: TTSPreferences = {
              provider: savedPrefs.provider || "browser",
              voiceGender: savedPrefs.voiceGender || "female",
              voiceName: savedPrefs.voiceName,
              speed: savedPrefs.speed || 1.0,
              volume: savedPrefs.volume || 1.0,
            };
            
            // 🎯 CRITICAL FIX: Apply meditation mode speed adjustment
            if (this.meditationMode) {
              console.log("[VoiceChat] 🧘 Meditation mode active - slowing speech to 0.8x");
              prefs.speed = 0.8;
            }
            
            return prefs;
          }
          
          // No saved preferences - create tier-based defaults
          console.log("[VoiceChat] No saved preferences, creating defaults for tier:", tier);
          return this.createTierBasedDefaults(tier);
        }
      } catch (directQueryError) {
        console.warn("[VoiceChat] ⚠️ Direct query failed, trying hybridTtsService fallback:", directQueryError);
      }

      // 🚀 TRY 2: Use hybridTtsService.getUserTTSPreferences() as fallback
      console.log("[VoiceChat] Trying hybridTtsService.getUserTTSPreferences() fallback...");
      const savedPrefs = await hybridTtsService.getUserTTSPreferences(userId);
      
      if (savedPrefs) {
        console.log("[VoiceChat] ✅ Got preferences from hybridTtsService:", {
          provider: savedPrefs.provider,
          voiceGender: savedPrefs.voiceGender,
          voiceName: savedPrefs.voiceName
        });
        
        // 🎯 CRITICAL FIX: Apply meditation mode speed adjustment
        if (this.meditationMode) {
          console.log("[VoiceChat] 🧘 Meditation mode active - slowing speech to 0.8x");
          savedPrefs.speed = 0.8;
        }
        
        return savedPrefs;
      }

      throw new Error("Both direct query and hybridTtsService failed");

    } catch (error) {
      console.error(`[VoiceChat] Error fetching TTS preferences (attempt ${retryCount + 1}):`, error);
      
      // Retry if we haven't exceeded max retries
      if (retryCount < maxRetries) {
        console.log(`[VoiceChat] Retrying in ${(retryCount + 1) * 1000}ms...`);
        await new Promise(resolve => setTimeout(resolve, (retryCount + 1) * 1000));
        return this.fetchTTSPreferences(userId, retryCount + 1);
      }
      
      // If all retries failed, use safe fallback (browser TTS)
      console.warn("[VoiceChat] ⚠️ All retries failed, using browser TTS fallback");
      return {
        provider: "browser",
        voiceGender: "female",
        speed: this.meditationMode ? 0.8 : 1.0, // Apply meditation speed
        volume: 1.0,
      };
    }
  }

  /**
   * Create tier-based default TTS preferences
   * Respects user tier and admin status
   */
  private createTierBasedDefaults(tier: string): TTSPreferences {
    console.log("[VoiceChat] Creating tier-based defaults for:", tier);
    
    // Free users: Browser TTS only
    if (tier === "free") {
      return {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
      };
    }
    
    // Premium/VIP/Admin users: OpenAI by default (good quality, faster than ElevenLabs)
    return {
      provider: "openai",
      voiceGender: "female",
      voiceName: "nova", // OpenAI female voice
      speed: 1.0,
      volume: 1.0,
    };
  }

  async initialize(config?: Partial<VoiceChatConfig>, callbacks?: VoiceChatCallbacks): Promise<void> {
    if (!this.isSupported()) {
      throw new Error("Speech recognition is not supported in this browser");
    }

    this.config = { ...this.config, ...config };
    this.callbacks = { ...callbacks };

    // Initialize speech recognition
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    this.recognition = new SpeechRecognition();
    
    // Configure recognition for better accuracy
    this.recognition.continuous = this.config.continuous;
    this.recognition.interimResults = this.config.interimResults;
    this.recognition.maxAlternatives = this.config.maxAlternatives;
    this.recognition.lang = this.config.language;

    // Setup event handlers
    this.recognition.onstart = () => {
      console.log("[VoiceChat] Recognition started");
      this.recognitionActive = true;
      this.setState("listening");
    };

    this.recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1];
      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      const isFinal = result.isFinal;

      // Filter out low-confidence results to improve accuracy
      if (confidence < (this.config.confidenceThreshold || 0.5)) {
        console.log(`[VoiceChat] Ignoring low-confidence result: ${confidence.toFixed(2)} - "${transcript}"`);
        return;
      }

      console.log(`[VoiceChat] Transcript (confidence: ${confidence.toFixed(2)}): "${transcript}"`);

      if (this.callbacks.onTranscript) {
        this.callbacks.onTranscript(transcript.trim(), isFinal);
      }

      // Update last speech timestamp
      if (isFinal) {
        this.lastSpeechTimestamp = Date.now();
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error("[VoiceChat] Recognition error:", event.error);
      
      // Don't treat "no-speech" as a critical error
      if (event.error === "no-speech") {
        console.log("[VoiceChat] No speech detected, continuing to listen...");
        return;
      }

      if (this.callbacks.onError) {
        this.callbacks.onError(event.error);
      }

      // Auto-restart on non-critical errors
      if (event.error !== "aborted" && this.state === "listening") {
        console.log("[VoiceChat] Auto-restarting recognition after error");
        setTimeout(() => {
          if (this.state === "listening") {
            try {
              this.recognition?.start();
            } catch (e) {
              console.error("[VoiceChat] Failed to restart recognition:", e);
            }
          }
        }, 100);
      }
    };

    this.recognition.onend = () => {
      console.log("[VoiceChat] Recognition ended");
      this.recognitionActive = false;
      
      // Auto-restart if we're still in listening state
      if (this.state === "listening") {
        console.log("[VoiceChat] Auto-restarting recognition");
        setTimeout(() => {
          if (this.state === "listening" && !this.recognitionActive) {
            try {
              this.recognition?.start();
            } catch (e) {
              console.error("[VoiceChat] Failed to restart recognition:", e);
            }
          }
        }, 100);
      }
    };

    // Initialize audio context for volume monitoring (non-blocking, optional)
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      
      if (this.audioContext && this.mediaStream) {
        const source = this.audioContext.createMediaStreamSource(this.mediaStream);
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 256;
        source.connect(this.analyser);
        console.log("[VoiceChat] Audio context initialized with noise reduction");
      }
    } catch (error) {
      console.warn("[VoiceChat] Audio monitoring not available (not critical):", error);
      // Don't throw - audio monitoring is optional, voice chat can work without it
    }

    this.isInitialized = true;
  }

  async start(userId?: string, customTTSPreferences?: TTSPreferences | null): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    if (this.state !== "idle") {
      console.warn("[VoiceChat] Already active, ignoring start request");
      return;
    }

    // CRITICAL: Stop any ongoing TTS before starting
    console.log("[VoiceChat] Stopping any ongoing TTS before starting");
    hybridTtsService.stop();
    await new Promise(resolve => setTimeout(resolve, 300));

    // Fetch TTS preferences if not provided
    let ttsPreferences: TTSPreferences | null = customTTSPreferences || null;
    
    if (!ttsPreferences && userId) {
      console.log("[VoiceChat] Fetching TTS preferences for user:", userId);
      ttsPreferences = await this.fetchTTSPreferences(userId);
      this.cachedTTSPreferences = ttsPreferences;
      console.log("[VoiceChat] Cached TTS preferences:", JSON.stringify(ttsPreferences, null, 2));
    } else if (!ttsPreferences && this.cachedTTSPreferences) {
      ttsPreferences = this.cachedTTSPreferences;
      console.log("[VoiceChat] Using existing cached preferences:", JSON.stringify(ttsPreferences, null, 2));
    } else if (!ttsPreferences) {
      ttsPreferences = {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
      };
      console.log("[VoiceChat] Using fallback preferences:", JSON.stringify(ttsPreferences, null, 2));
    }

    console.log("[VoiceChat] Using TTS provider:", ttsPreferences.provider, "with voice:", ttsPreferences.voiceName);

    // 🎯 CRITICAL FIX: Start visualization IMMEDIATELY when voice chat starts
    // This ensures the visualizer is ready to receive audio
    console.log("[VoiceChat] 🎨 Starting voice visualizer...");
    this.visualization.start();

    // Start with a greeting using proper TTS
    this.setState("speaking");
    console.log("[VoiceChat] Speaking greeting with", ttsPreferences.provider, "voice:", ttsPreferences.voiceName, "gender:", ttsPreferences.voiceGender);
    
    try {
      await hybridTtsService.speak(this.greetingText, ttsPreferences, "general");
      
      // Wait for TTS to finish before starting to listen
      await new Promise<void>((resolve) => {
        const checkTTS = setInterval(() => {
          if (!hybridTtsService.isSpeaking()) {
            clearInterval(checkTTS);
            resolve();
          }
        }, 100);
        
        setTimeout(() => {
          clearInterval(checkTTS);
          resolve();
        }, 5000);
      });
      
      console.log("[VoiceChat] Greeting finished, starting to listen");
    } catch (error) {
      console.error("[VoiceChat] Error speaking greeting:", error);
    }

    // Now start listening
    this.setState("listening");
    this.startVolumeMonitoring();
    
    if (this.recognitionActive) {
      console.log("[VoiceChat] Recognition already active, skipping start");
      return;
    }
    
    try {
      this.recognition?.start();
    } catch (error) {
      console.error("[VoiceChat] Failed to start recognition:", error);
      if (this.callbacks.onError) {
        this.callbacks.onError("Failed to start voice recognition");
      }
      this.recognitionActive = false;
      this.setState("idle");
    }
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
    if (this.state !== "listening") return;

    console.log("[VoiceChat] Pausing listening for speech output");
    this.setState("speaking");
    
    // Mark as inactive
    this.recognitionActive = false;
    
    // Stop recognition temporarily
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn("[VoiceChat] Error stopping recognition:", e);
      }
    }
  }

  /**
   * Resume listening after agent finishes speaking
   */
  async resumeAfterSpeech(): Promise<void> {
    if (this.state !== "speaking") return;

    console.log("[VoiceChat] Resuming listening after speech");
    
    // Wait a moment for audio to fully clear
    await new Promise(resolve => setTimeout(resolve, 500));

    this.setState("listening");
    
    // Check if recognition is already active before restarting
    if (this.recognitionActive) {
      console.log("[VoiceChat] Recognition already active, skipping restart");
      return;
    }
    
    // Restart recognition
    if (this.recognition) {
      try {
        this.recognition.start();
      } catch (e) {
        console.warn("[VoiceChat] Error restarting recognition:", e);
        this.recognitionActive = false;
      }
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

    // Stop streaming TTS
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
    this.recognition = null;
    this.recognitionActive = false;
    this.isInitialized = false;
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
    userMessageContext?: string // Optional: user's message to analyze emotion
  ): Promise<void> {
    if (this.state !== "listening") {
      console.warn("[VoiceChat] Not in listening state, ignoring stream request");
      return;
    }

    console.log("[VoiceChat] 🎙️ Starting AI response streaming...");

    // Pause listening while speaking
    await this.pauseForSpeech();

    let prefs = ttsPreferences || this.cachedTTSPreferences || {
      provider: "openai",
      voiceGender: "female",
      voiceName: "nova",
      speed: 1.0,
      volume: 1.0,
    };
    
    // 🎯 CRITICAL FIX: Apply meditation mode speed adjustment
    if (this.meditationMode) {
      console.log("[VoiceChat] 🧘 Meditation mode - adjusting speech to 0.8x speed");
      prefs = { ...prefs, speed: 0.8 };
    }
    
    // Analyze emotion if user message is provided
    if (userMessageContext) {
      const emotion = this.emotionDetection.analyzeEmotion(userMessageContext);
      
      // Adjust TTS based on emotion (but don't override meditation mode speed)
      const emotionAdjustedPrefs = this.emotionDetection.applyEmotionToTTS(prefs, emotion);
      
      // If in meditation mode, keep meditation speed even if emotion suggests faster
      if (this.meditationMode) {
        const currentSpeed = emotionAdjustedPrefs.speed || 1.0;
        emotionAdjustedPrefs.speed = Math.min(currentSpeed, 0.8);
        console.log("[VoiceChat] 🧘 Meditation mode enforced - capping speed at 0.8x");
      }
      
      prefs = emotionAdjustedPrefs;
      
      // Adjust background sounds based on emotion (if in meditation mode)
      if (this.meditationMode) {
        const soundscape = this.emotionDetection.getRecommendedSoundscape(emotion.state);
        // Only switch if different from current
        if (this.backgroundSounds.getCurrentSoundscape() !== soundscape) {
           // Use type assertion as the return type is string but method expects Soundscape
           this.backgroundSounds.start(soundscape as any);
        }
      }
    }

    console.log("[VoiceChat] Using TTS provider:", prefs.provider, "voice:", prefs.voiceName, "speed:", prefs.speed);

    try {
      // Attempt streaming TTS first
      console.log("[VoiceChat] Calling streamingTts.streamTextToSpeech...");
      this.streamingCleanup = await this.streamingTts.streamTextToSpeech(textStream, {
        voice: prefs.voiceName || (prefs.provider === "openai" ? "nova" : "EXAVITQu4vr4xnSDxMaL"),
        provider: prefs.provider === "browser" ? "openai" : prefs.provider as "openai" | "elevenlabs",
        speed: prefs.speed, // 🎯 Pass adjusted speed to streaming service
        onChunkStart: (chunk) => {
          console.log("[VoiceChat] 🔊 TTS chunk starting:", chunk.text.substring(0, 50) + "...");
        },
        onAudioStart: (audio) => {
          console.log("[VoiceChat] 🎵 Audio element created, initializing visualization");
          this.visualization.initialize(audio).catch(err => 
            console.error("[VoiceChat] Visualization init error:", err)
          );
        },
        onChunkComplete: async (chunk) => {
          console.log("[VoiceChat] ✅ TTS chunk complete");
          
          // 🎯 CRITICAL FIX: Add natural pause between sentences in meditation mode
          if (this.meditationMode) {
            console.log("[VoiceChat] 🧘 Meditation mode - adding 2s pause between sentences");
            await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second pause
          }
        },
        onError: (error, chunk) => {
          console.error("[VoiceChat] ❌ TTS chunk error:", error.message);
          // Continue with next chunk - don't fail entire stream
        },
      });

      // Wait for streaming to complete
      console.log("[VoiceChat] Waiting for streaming to complete...");
      await this.waitForStreamingComplete();

      console.log("[VoiceChat] ✅ Streaming TTS complete");

    } catch (error) {
      console.error("[VoiceChat] ❌ Streaming TTS failed, falling back to non-streaming:", error);
      
      // Fallback: collect full text and use non-streaming TTS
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
      // Resume listening after speaking
      console.log("[VoiceChat] Resuming listening after speech...");
      await this.resumeAfterSpeech();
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