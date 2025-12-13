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
    this.setupEventListeners();
    console.log("[Orchestrator] ✅ Initialized");
  }

  private setupEventListeners(): void {
    voiceEventBus.on("ai.completed", async ({ fullText }: { fullText: string }) => {
      console.log("[Orchestrator] 🎤 AI completed, starting TTS for:", fullText.substring(0, 50));
      try {
        const persona = voiceSelectionService.getCurrentPersona();
        console.log("[Orchestrator] 🗣️ Using persona:", {
          id: persona.id,
          name: persona.name,
          voiceId: persona.voiceId,
          language: persona.language,
          tone: persona.tone,
        });
        voiceEventBus.emit("ai.chunk", { text: fullText, isComplete: true });
      } catch (error) {
        console.error("[Orchestrator] ❌ TTS playback error:", error);
        voiceEventBus.emit("tts.error", error as Error);
      }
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

    console.log("[Orchestrator] 🎙️ Starting full conversation mode...");
    this.isConversationActive = true;
    const previousMode = this.currentMode;
    this.currentMode = "full-conversation";

    voiceEventBus.emit("state.changed", { from: previousMode, to: "full-conversation" });
    voiceEventBus.emit("conversation.started");

    const welcomeMessages: Record<SupportedLanguage, string> = {
      en: "Hi! I'm here to help. What's on your mind?",
      fr: "Bonjour ! Je suis là pour vous aider. Qu'avez-vous en tête ?",
      es: "¡Hola! Estoy aquí para ayudar. ¿Qué tienes en mente?",
      ar: "مرحباً! أنا هنا للمساعدة. ما الذي يدور في ذهنك؟",
    };

    const welcomeMessage = welcomeMessages[this.currentLanguage] || welcomeMessages.en;

    console.log("[Orchestrator] 👋 Playing welcome message:", welcomeMessage);

    try {
      voiceEventBus.emit("ai.thinking");
      await new Promise((resolve) => setTimeout(resolve, 100));

      voiceEventBus.emit("ai.chunk", { text: welcomeMessage, isComplete: true });

      console.log("[Orchestrator] ⏳ Waiting for welcome playback to complete...");
      await new Promise<void>((resolve) => {
        let resolved = false;
        const handlePlaybackEnded = () => {
          if (!resolved) {
            console.log("[Orchestrator] ✅ Welcome playback ended");
            resolved = true;
            voiceEventBus.off("playback.ended", handlePlaybackEnded);
            resolve();
          }
        };
        voiceEventBus.on("playback.ended", handlePlaybackEnded);
        setTimeout(() => {
          if (!resolved) {
            console.log("[Orchestrator] ⏱️ Welcome playback timeout (10s)");
            resolved = true;
            voiceEventBus.off("playback.ended", handlePlaybackEnded);
            resolve();
          }
        }, 10000);
      });

      console.log("[Orchestrator] 🎙️ ========== STARTING AUDIO CAPTURE ==========");
      console.log("[Orchestrator] 🎙️ Current capture state BEFORE start:", {
        isRecording: audioCaptureService.getIsRecording(),
        state: audioCaptureService.getState()
      });
      
      try {
        await audioCaptureService.startRecording();
        console.log("[Orchestrator] 🎙️ Audio capture start call completed");
        
        // Verify capture actually started
        await new Promise(resolve => setTimeout(resolve, 500));
        const finalState = {
          isRecording: audioCaptureService.getIsRecording(),
          state: audioCaptureService.getState()
        };
        
        console.log("[Orchestrator] 🎙️ Current capture state AFTER start:", finalState);
        
        if (!finalState.isRecording) {
          throw new Error("Audio capture failed to start - isRecording is still false");
        }
        
        console.log("[Orchestrator] ✅ Full conversation mode active - ready for user input");
      } catch (captureError) {
        console.error("[Orchestrator] ❌ Audio capture failed:", captureError);
        
        // Clean up and propagate error
        this.isConversationActive = false;
        const prev = this.currentMode;
        this.currentMode = "idle";
        voiceEventBus.emit("conversation.ended");
        voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
        
        // Emit user-friendly error
        const errorMessage = captureError instanceof Error 
          ? captureError.message 
          : "Failed to start microphone. Please check permissions.";
        
        voiceEventBus.emit("audio.capture.error", new Error(errorMessage));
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
    console.log("[Orchestrator] 🌍 Language set to:", language);
  }

  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  setGender(gender: "male" | "female"): void {
    this.currentGender = gender;
    voiceEventBus.emit("gender.changed", { gender });
    console.log("[Orchestrator] 🎭 Gender set to:", gender);
  }

  async setContext(context: string): Promise<void> {
    const previousContext = this.currentContext;
    this.currentContext = context;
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