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
   * Fetch and cache user's TTS preferences with smart tier-based defaults
   * Now with direct database query for faster, more reliable access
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
          
          if (isAdmin) {
            console.log("[VoiceChat] 🚀 ADMIN DETECTED - Granting VIP-level TTS access (OpenAI preferred for speed)");
          }

          // If user has saved preferences, try to use them first
          if (savedPrefs && savedPrefs.provider) {
            const provider = savedPrefs.provider as TTSPreferences["provider"];
            console.log("[VoiceChat] Attempting to use saved TTS provider:", provider);

            const canUse = await hybridTtsService.canUseProvider(
              provider,
              tier,
              role,
              email
            );

            console.log("[VoiceChat] canUseProvider result:", { provider, canUse });

            if (canUse) {
              console.log("[VoiceChat] ✅ Using saved TTS preferences:", {
                provider,
                voiceGender: savedPrefs.voiceGender,
                voiceName: savedPrefs.voiceName,
              });
              return savedPrefs as TTSPreferences;
            } else {
              console.warn("[VoiceChat] ⚠️ Saved provider not allowed, falling back to tier defaults");
            }
          }

          // If no valid saved prefs, create tier-based defaults (admin will map to VIP)
          const effectiveTier = isAdmin ? "vip" : tier;
          console.log("[VoiceChat] Creating tier-based defaults for tier:", effectiveTier);
          return this.createTierBasedDefaults(effectiveTier);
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
      
      // If all retries failed, use safe fallback
      console.warn("[VoiceChat] ⚠️ All retries failed, using safe browser fallback");
      return {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
      };
    }
  }

  /**
   * Create tier-based default TTS preferences
   */
  private createTierBasedDefaults(tier: string): TTSPreferences {
    console.log("[VoiceChat] Creating tier-based defaults for:", tier);
    
    let provider: TTSPreferences["provider"] = "browser";
    let voiceGender: TTSPreferences["voiceGender"] = "female";
    let voiceName: string | undefined;

    // VIP/Premium: OpenAI (fast, high quality) or ElevenLabs (best quality but slower)
    if (tier === "vip" || tier === "premium") {
      provider = "openai"; // Changed from "elevenlabs" - OpenAI is 2-3x faster
      voiceGender = "female";
      voiceName = "nova"; // Energetic, engaging female voice
      console.log("[VoiceChat] Assigning OpenAI TTS for premium/VIP user (faster than ElevenLabs)");
    }
    // Basic/Member: OpenAI TTS (good quality)
    else if (tier === "basic" || tier === "member") {
      provider = "openai";
      voiceGender = "female";
      voiceName = "nova"; // Energetic, engaging female voice
      console.log("[VoiceChat] Assigning OpenAI TTS for member user");
    }
    // Free: Browser TTS (basic quality)
    else {
      provider = "browser";
      voiceGender = "female";
      console.log("[VoiceChat] Assigning Browser TTS for free user");
    }

    return {
      provider,
      voiceGender,
      voiceName,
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

    // CRITICAL: Stop any ongoing TTS before starting to listen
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
      // Ultimate fallback
      ttsPreferences = {
        provider: "browser",
        voiceGender: "female",
        speed: 1.0,
        volume: 1.0,
      };
      console.log("[VoiceChat] Using fallback preferences:", JSON.stringify(ttsPreferences, null, 2));
    }

    console.log("[VoiceChat] Using TTS provider:", ttsPreferences.provider, "with voice:", ttsPreferences.voiceName);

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
        
        // Timeout after 5 seconds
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
    
    // Check if recognition is already active before starting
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

    // Stop TTS
    hybridTtsService.stop();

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
}

export const voiceChatService = new VoiceChatService();