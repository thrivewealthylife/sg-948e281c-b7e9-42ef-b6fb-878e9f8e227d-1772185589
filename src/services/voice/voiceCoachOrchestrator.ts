/**
 * Voice Coach Orchestrator
 * 
 * Coordinates the full voice conversation pipeline:
 * 1. Audio capture (microphone)
 * 2. Transcription (Speech-to-Text)
 * 3. AI response (via agentChatService)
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
import { voiceSelectionService, VoicePersona } from "./voiceSelectionService";
import { advancedPromptingService } from "./advancedPromptingService";
import { micPermissionService } from "./micPermissionService";
import { voiceEventBus } from "../voiceEventBus";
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
  private selectedVoiceId: string | null = null; // 🎯 NEW: Store selected voice ID
  public initPromise: Promise<void>;

  constructor(
    language: SupportedLanguage = "en", 
    gender: "male" | "female" = "female",
    voiceId?: string // 🎯 NEW: Accept optional voice ID
  ) {
    this.currentLanguage = language;
    this.currentGender = gender;
    this.selectedVoiceId = voiceId || null; // 🎯 NEW: Store voice ID
    this.initPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    console.log("[Orchestrator] 🎬 Initializing services...");
    
    try {
      // 🎯 NEW: Wait for voice service to load from database
      console.log("[Orchestrator] ⏳ Loading voice personas from database...");
      await voiceSelectionService.waitForInit();
      console.log("[Orchestrator] ✅ Voice personas loaded");
      
      // 🎯 UPDATED: Get persona using voice ID if provided, otherwise fallback to language/gender
      let persona: VoicePersona;
      try {
        if (this.selectedVoiceId) {
          // Try to find voice by ID first
          console.log("[Orchestrator] 🎯 Looking for voice by ID:", this.selectedVoiceId);
          const allVoices = voiceSelectionService.getAllVoices();
          const matchingVoice = allVoices.find(v => v.voiceId === this.selectedVoiceId);
          
          if (matchingVoice) {
            console.log("[Orchestrator] ✅ Found voice by ID:", matchingVoice.name);
            persona = matchingVoice;
            // Update language and gender from the found voice
            this.currentLanguage = persona.language;
            this.currentGender = persona.gender as "male" | "female";
          } else {
            console.warn("[Orchestrator] ⚠️ Voice ID not found, falling back to language/gender");
            persona = voiceSelectionService.getCurrentPersona();
          }
        } else {
          // Fallback to language/gender based selection
          console.log("[Orchestrator] 🔄 No voice ID provided, using language/gender");
          persona = voiceSelectionService.getCurrentPersona();
        }
        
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
      // 🎯 NEW: Generate and play AI welcome message FIRST
      console.log("[Orchestrator] 👋 Generating AI welcome message...");
      
      try {
        // Generate welcome message using AI service
        const welcomePrompt = "Start a warm, natural voice conversation with the user. Greet them naturally as if you're happy to connect, and ask how you can support them today. Keep it brief (1-2 sentences) and conversational.";
        
        // Generate AI welcome response
        await aiResponseService.generateResponse(welcomePrompt, []);
        
        // Wait for TTS and playback to complete
        console.log("[Orchestrator] 🔊 Playing welcome message...");
        
        // Wait for playback to finish before starting to listen
        await new Promise<void>((resolve) => {
          const handlePlaybackEnded = () => {
            voiceEventBus.off("playback.ended", handlePlaybackEnded);
            resolve();
          };
          voiceEventBus.on("playback.ended", handlePlaybackEnded);
          
          // Fallback timeout in case playback event doesn't fire
          setTimeout(() => {
            voiceEventBus.off("playback.ended", handlePlaybackEnded);
            resolve();
          }, 10000); // 10 second max wait
        });
        
        console.log("[Orchestrator] ✅ Welcome message completed");
        
      } catch (welcomeError) {
        console.error("[Orchestrator] ⚠️ Welcome message failed, continuing anyway:", welcomeError);
        // Continue with conversation even if welcome fails
      }
      
      // 🎯 NOW start listening for user response
      console.log("[Orchestrator] 🎙️ Starting audio capture for conversation...");
      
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

  /**
   * 🎯 NEW: Set voice by ID (for when user changes voice in settings)
   */
  async setVoiceId(voiceId: string): Promise<void> {
    try {
      console.log("[Orchestrator] 🎤 Changing voice to ID:", voiceId);
      
      // Find the voice in the service
      const allVoices = voiceSelectionService.getAllVoices();
      const matchingVoice = allVoices.find(v => v.voiceId === voiceId);
      
      if (matchingVoice) {
        this.selectedVoiceId = voiceId;
        this.currentLanguage = matchingVoice.language;
        this.currentGender = matchingVoice.gender as "male" | "female";
        
        // Update TTS service
        ttsStreamingService.setVoiceId(voiceId);
        
        console.log("[Orchestrator] ✅ Voice updated:", {
          name: matchingVoice.name,
          voiceId: voiceId,
          language: matchingVoice.language,
          gender: matchingVoice.gender
        });
        
        voiceEventBus.emit("voice.changed", { persona: matchingVoice });
      } else {
        console.error("[Orchestrator] ❌ Voice ID not found:", voiceId);
      }
    } catch (error) {
      console.error("[Orchestrator] ❌ Failed to set voice ID:", error);
    }
  }
}