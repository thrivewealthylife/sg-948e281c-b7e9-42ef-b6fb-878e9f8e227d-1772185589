/**
 * Voice Coach Orchestrator
 * 
 * Coordinates the full voice conversation pipeline:
 * 1. Audio capture (microphone)
 * 2. Transcription (Speech-to-Text)
 * 3. AI response (via unifiedAIBrain)
 * 4. TTS synthesis
 * 5. Audio playback
 */

import { audioCaptureService } from "./audioCaptureService";
import { transcriptionService } from "./transcriptionService";
import { aiResponseService } from "./aiResponseService";
import { ttsStreamingService } from "./ttsStreamingService";
import { audioPlaybackService } from "./audioPlaybackService";
import { emotionDetectionService } from "./emotionDetectionService";
import { languageDetectionService, SupportedLanguage } from "./languageDetectionService";
import { voiceSelectionService } from "./voiceSelectionService";
import { advancedPromptingService } from "./advancedPromptingService";
import { micPermissionService } from "./micPermissionService";
import { voiceEventBus } from "../voiceEventBus";
import { unifiedAIBrain } from "../unifiedAIBrain";
import { voiceConfigService } from "../voiceConfigService";

type OrchestratorMode = "idle" | "full-conversation" | "transcription-only";

export class VoiceCoachOrchestrator {
  private isConversationActive = false;
  private conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = [];
  private currentLanguage: SupportedLanguage = "en";
  private currentGender: "male" | "female" = "female";
  private currentContext: string = "general";
  private currentMode: OrchestratorMode = "idle";
  private userId: string = "";
  public initPromise: Promise<void>;

  constructor(language: SupportedLanguage = "en", gender: "male" | "female" = "female") {
    this.currentLanguage = language;
    this.currentGender = gender;
    this.initPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    console.log("[Orchestrator] 🎬 Initializing services...");
    
    try {
      // 🎯 NEW: Wait for voice service to load from database
      console.log("[Orchestrator] ⏳ Loading voice personas from database...");
      await voiceSelectionService.waitForInit();
      console.log("[Orchestrator] ✅ Voice personas loaded");
      
      // 🎯 FIX: Add error handling when getting persona
      let persona;
      try {
        persona = voiceSelectionService.getCurrentPersona();
        console.log("[Orchestrator] 🎙️ Voice persona loaded:", {
          id: persona.id,
          name: persona.name,
          voiceId: persona.voiceId,
          language: persona.language,
          gender: persona.gender,
          tone: persona.tone
        });
      } catch (personaError) {
        console.error("[Orchestrator] ❌ Failed to get persona:", personaError);
        // Create a fallback persona
        persona = {
          id: 'sarah-fallback',
          name: 'Sarah',
          voiceId: 'EXAVITQu4vr4xnSDxMaL',
          language: this.currentLanguage,
          gender: this.currentGender,
          tone: 'friendly' as const,
          description: 'Fallback voice',
          use_case: []
        };
        console.log("[Orchestrator] 🔄 Using fallback persona:", persona.name);
      }
      
      // Configure TTS with the database voice ID
      ttsStreamingService.setVoiceId(persona.voiceId);
      console.log("[Orchestrator] ✅ TTS configured with voice ID:", persona.voiceId);
      
      // Set initial context settings for TTS
      const contextSettings = await voiceConfigService.getContextSettings(this.currentContext);
      ttsStreamingService.setContextSettings(contextSettings);
      console.log("[Orchestrator] ✅ TTS context settings applied:", {
        context: this.currentContext,
        speed: contextSettings.speed,
        stability: contextSettings.stability,
        hasToneInstruction: !!contextSettings.tone_instruction,
        tonePreview: contextSettings.tone_instruction?.substring(0, 100)
      });
      
      this.setupEventListeners();
      console.log("[Orchestrator] ✅ Initialized");
    } catch (error) {
      console.error("[Orchestrator] ❌ Initialization failed:", error);
      // Don't throw - use fallback configuration
      console.log("[Orchestrator] 🔄 Using fallback configuration");
      ttsStreamingService.setVoiceId('EXAVITQu4vr4xnSDxMaL');
      this.setupEventListeners();
    }
  }

  /**
   * 🎯 NEW: Get voice persona ID based on language and gender
   */
  private getVoicePersonaId(language: SupportedLanguage, gender: "male" | "female"): string {
    // Map language + gender to voice persona
    const voiceMap: Record<string, string> = {
      'en-female': 'sarah-calm',
      'en-male': 'marcus-energetic',
      'fr-male': 'amelie-calm-fr',
      'fr-female': 'amelie-calm-fr',
      'es-female': 'sofia-warm-es',
      'es-male': 'sofia-warm-es',
      'ar-female': 'layla-warm-ar',
      'ar-male': 'layla-warm-ar',
    };
    
    const key = `${language}-${gender}`;
    return voiceMap[key] || 'sarah-calm';
  }

  private setupEventListeners(): void {
    voiceEventBus.on("ai.completed", async ({ fullText }: { fullText: string }) => {
      console.log("[Orchestrator] 🎤 AI completed, TTS should auto-start via ai.chunk events");
      // TTS service listens to ai.chunk events directly - no need to trigger here
    });

    console.log("[Orchestrator] 🎧 Event listeners configured");
  }

  /**
   * Start a new live conversation (full-conversation mode)
   */
  async startConversation(): Promise<void> {
    if (this.isConversationActive) {
      console.log("[Orchestrator] ⚠️ Already in conversation mode");
      return;
    }

    console.log("[Orchestrator] 📞 Starting Live Mode...");
    this.isConversationActive = true;
    const previousMode = this.currentMode;
    this.currentMode = "full-conversation";

    voiceEventBus.emit("state.changed", { from: previousMode, to: "full-conversation" });
    voiceEventBus.emit("conversation.started");

    try {
      // 🎯 FIX: Start audio capture immediately - NO WELCOME MESSAGE
      console.log("[Orchestrator] 🎙️ Starting audio capture (no welcome message)...");
      
      try {
        await audioCaptureService.startRecording();
        console.log("[Orchestrator] 🎙️ Audio capture started successfully");
        
        // Verify capture actually started
        await new Promise(resolve => setTimeout(resolve, 300));
        const captureState = {
          isRecording: audioCaptureService.getIsRecording(),
          state: audioCaptureService.getState()
        };
        
        console.log("[Orchestrator] 🎙️ Capture verification:", captureState);
        
        if (!captureState.isRecording) {
          throw new Error("Audio capture failed to start - isRecording is still false");
        }
        
        console.log("[Orchestrator] ✅ Capture verified - ready to listen");
        console.log("[Orchestrator] ✅ Full conversation mode active - listening for user input");
        
      } catch (captureError) {
        console.error("[Orchestrator] ❌ Audio capture failed:", captureError);
        
        // Clean up and propagate error
        this.isConversationActive = false;
        const prev = this.currentMode;
        this.currentMode = "idle";
        voiceEventBus.emit("conversation.ended");
        voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
        
        throw captureError;
      }

    } catch (error) {
      console.error("[Orchestrator] ❌ Error starting conversation:", error);
      this.isConversationActive = false;
      const prev = this.currentMode;
      this.currentMode = "idle";
      voiceEventBus.emit("conversation.ended");
      voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
      throw error;
    }
  }

  /**
   * Transcription-only mode (voice-to-text, no AI reply)
   */
  async startTranscriptionOnly(): Promise<void> {
    console.log("[Orchestrator] 📝 Starting transcription-only mode...");
    const previousMode = this.currentMode;
    this.currentMode = "transcription-only";
    voiceEventBus.emit("state.changed", { from: previousMode, to: "transcription-only" });

    const permissionResult = await micPermissionService.requestPermission();
    if (!permissionResult.canCapture) {
      voiceEventBus.emit("permission.denied", {
        type: "microphone",
        message: permissionResult.message || "Microphone access is required for transcription",
      });
      throw new Error("Microphone permission denied");
    }

    this.isConversationActive = true;
    await audioCaptureService.startRecording();
    console.log("[Orchestrator] ✅ Transcription-only mode active");
  }

  stopTranscription(): void {
    console.log("[Orchestrator] 🛑 Stopping transcription");
    this.stopConversation();
  }

  /**
   * Stop any active conversation (live or transcription-only)
   */
  stopConversation(): void {
    console.log("[Orchestrator] 🛑 Stopping conversation...");
    const previousMode = this.currentMode;

    this.isConversationActive = false;
    this.currentMode = "idle";

    audioCaptureService.stopRecording();
    audioPlaybackService.stop();

    voiceEventBus.emit("conversation.stopped");
    voiceEventBus.emit("state.changed", { from: previousMode, to: "idle" });
    console.log("[Orchestrator] ✅ Conversation stopped");
  }

  /**
   * Set user ID so AI responses are correctly scoped
   */
  setUserId(userId: string): void {
    this.userId = userId;
    aiResponseService.setUserId(userId);
    console.log("[Orchestrator] 👤 User ID set:", userId);
  }

  /**
   * Set conversation language and propagate to services
   */
  async setLanguage(language: SupportedLanguage): Promise<void> {
    this.currentLanguage = language;
    voiceEventBus.emit("language.changed", { language });
    aiResponseService.setLanguage(language);
    transcriptionService.setLanguage(language);
    
    // 🎯 FIX: Update voice persona when language changes
    const voicePersonaId = this.getVoicePersonaId(language, this.currentGender);
    voiceSelectionService.switchVoice(voicePersonaId);
    const persona = voiceSelectionService.getCurrentPersona();
    ttsStreamingService.setVoiceId(persona.voiceId);
    
    console.log("[Orchestrator] 🌍 Language set to:", language, "with voice:", persona.name);
  }

  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  setGender(gender: "male" | "female"): void {
    this.currentGender = gender;
    voiceEventBus.emit("gender.changed", { gender });
    
    // 🎯 FIX: Update voice persona when gender changes
    const voicePersonaId = this.getVoicePersonaId(this.currentLanguage, gender);
    voiceSelectionService.switchVoice(voicePersonaId);
    const persona = voiceSelectionService.getCurrentPersona();
    ttsStreamingService.setVoiceId(persona.voiceId);
    
    console.log("[Orchestrator] 🎭 Gender set to:", gender, "with voice:", persona.name);
  }

  async setContext(context: string): Promise<void> {
    const previousContext = this.currentContext;
    this.currentContext = context;
    
    // 🎯 FIX: Update TTS context settings when context changes
    const contextSettings = await voiceConfigService.getContextSettings(context);
    ttsStreamingService.setContextSettings(contextSettings);
    
    voiceEventBus.emit("pillar.switched", {
      context,
      previous: previousContext,
    });
    console.log("[Orchestrator] 🎯 Context switched:", { from: previousContext, to: context });
  }

  getCurrentMode(): "full-conversation" | "transcription-only" {
    return this.currentMode === "idle" ? "full-conversation" : this.currentMode;
  }

  getVoiceConfig(): any {
    return {
      language: this.currentLanguage,
      gender: this.currentGender,
      context: this.currentContext,
    };
  }

  getConversationHistory(): Array<{ role: "user" | "assistant"; content: string }> {
    return [...this.conversationHistory];
  }

  clearHistory(): void {
    this.conversationHistory = [];
    voiceEventBus.emit("history.cleared");
    console.log("[Orchestrator] 🧹 History cleared");
  }

  cleanup(): void {
    console.log("[Orchestrator] 🧹 Cleaning up...");
    this.stopConversation();
    this.clearHistory();
    console.log("[Orchestrator] ✅ Cleanup complete");
  }
}