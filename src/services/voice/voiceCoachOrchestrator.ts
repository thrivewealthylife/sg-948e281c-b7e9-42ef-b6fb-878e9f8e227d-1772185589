/**
 * Voice Coach Orchestrator
 * 
 * Coordinates live voice conversations using ElevenLabs Conversational AI.
 * Agent uses GPT-4o (configured in ElevenLabs dashboard) for all responses.
 * 
 * Flow:
 * 1. User clicks mic → Start ElevenLabs agent
 * 2. Agent greets user automatically (using GPT-4o)
 * 3. User speaks → Agent responds naturally
 * 4. All processing happens on ElevenLabs side with GPT-4o
 */

import { elevenLabsConversationalService } from "./elevenlabsConversationalService";
import { voiceEventBus } from "../voiceEventBus";
import { voiceConfigService } from "../voiceConfigService";
import { SupportedLanguage } from "./languageDetectionService";

export type OrchestratorMode = "idle" | "live-conversation" | "transcription-only" | "full-conversation";

export class VoiceCoachOrchestrator {
  private currentMode: OrchestratorMode = "idle";
  private currentState: "idle" | "listening" | "thinking" | "speaking" = "idle";
  private userId: string = "";
  private currentThreadId: string | null = null;
  private userName: string = "";
  private currentLanguage: SupportedLanguage = "en";
  private currentGender: string = "female";
  private selectedVoiceId: string | null = null;
  private elevenLabsAgentId: string | null = null;
  public initPromise: Promise<void>;

  constructor(
    language: SupportedLanguage = "en",
    gender: "male" | "female" = "female",
    voiceId?: string
  ) {
    this.currentLanguage = language;
    this.currentGender = gender;
    this.selectedVoiceId = voiceId || null;
    this.initPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      console.log("[VoiceOrchestrator] 🎬 Initializing for live conversations...");
      console.log("[VoiceOrchestrator] 📍 Language:", this.currentLanguage, "Gender:", this.currentGender);

      // Fetch voice ID from database
      const voiceId = await voiceConfigService.getVoiceId(
        this.currentLanguage,
        this.currentGender
      );
      this.selectedVoiceId = voiceId;
      console.log("[VoiceOrchestrator] 🎤 Voice ID:", voiceId);

      // Fetch agent ID from database
      const agentId = await voiceConfigService.getAgentId(
        this.currentLanguage,
        this.currentGender
      );
      this.elevenLabsAgentId = agentId;
      console.log("[VoiceOrchestrator] 🤖 Agent ID:", agentId);

      console.log("[VoiceOrchestrator] ✅ Ready for live conversations with GPT-4o agent");
    } catch (error) {
      console.error("[VoiceOrchestrator] ❌ Initialization failed:", error);
      throw error;
    }
  }

  /**
   * Start a live conversation with ElevenLabs agent (uses GPT-4o)
   * Agent automatically greets user and handles all conversation naturally
   */
  async startConversation(
    userId: string,
    threadId: string | null,
    userName?: string
  ): Promise<void> {
    try {
      console.log("[VoiceOrchestrator] 🎤 Starting live conversation with ElevenLabs agent...");

      // Wait for initialization
      await this.initPromise;

      // Check if agent is configured
      if (!this.elevenLabsAgentId) {
        throw new Error(
          `ElevenLabs agent not configured for ${this.currentLanguage}/${this.currentGender}.\n\n` +
          `Setup: Admin → Voice Management → Edit voice profile → Add Agent ID`
        );
      }

      this.currentState = "listening";
      this.userId = userId;
      this.currentThreadId = threadId;
      this.userName = userName || "there";

      const apiKey = process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY || "";
      
      if (!apiKey) {
        throw new Error("ElevenLabs API key not configured");
      }

      console.log("[VoiceOrchestrator] 🚀 Connecting to agent (GPT-4o will handle responses)...");

      // Start ElevenLabs conversation - agent handles everything
      await elevenLabsConversationalService.startConversation({
        agentId: this.elevenLabsAgentId,
        apiKey,
        onMessage: async (role, message) => {
          if (role === "user") {
            // User spoke
            this.currentState = "thinking";
            voiceEventBus.emit("state.changed", { from: "listening", to: "thinking" });
            voiceEventBus.emit("transcription.completed", { text: message });
          } else if (role === "agent") {
            // Agent speaking (GPT-4o generated response)
            this.currentState = "speaking";
            voiceEventBus.emit("state.changed", { from: "thinking", to: "speaking" });
            voiceEventBus.emit("ai.response", { text: message });
            
            // Return to listening
            setTimeout(() => {
              this.currentState = "listening";
              voiceEventBus.emit("state.changed", { from: "speaking", to: "listening" });
            }, 1000);
          }
        },
        onError: (error) => {
          console.error("[VoiceOrchestrator] ❌ Error:", error);
          voiceEventBus.emit("ai.error", error);
          this.currentState = "idle";
        }
      });

      // Use 'full-conversation' to maintain compatibility with legacy UI checks in ai-coach.tsx
      this.currentMode = "full-conversation";
      
      console.log("[VoiceOrchestrator] ✅ Live conversation started - agent will greet user");
      
      voiceEventBus.emit("conversation.started", {
        welcomeMessage: "Connected to TWL AI Coach",
        threadId: threadId
      });

    } catch (error) {
      console.error("[VoiceOrchestrator] ❌ Failed to start conversation:", error);
      this.currentState = "idle";
      throw error;
    }
  }

  /**
   * Stop the conversation
   */
  async stopConversation(): Promise<void> {
    console.log("[VoiceOrchestrator] 🛑 Stopping conversation...");
    
    const prev = this.currentState;
    
    try {
      await elevenLabsConversationalService.stopConversation();
      
      this.currentState = "idle";
      this.currentMode = "idle";
      voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
      voiceEventBus.emit("conversation.ended");
      
      console.log("[VoiceOrchestrator] ✅ Conversation stopped");
    } catch (error) {
      console.error("[VoiceOrchestrator] ❌ Error stopping:", error);
      this.currentState = "idle";
      this.currentMode = "idle";
      throw error;
    }
  }

  /**
   * Set conversation language
   */
  async setLanguage(language: SupportedLanguage): Promise<void> {
    this.currentLanguage = language;
    voiceEventBus.emit("language.changed", { language });
    await this.refreshAgentConfig();
  }

  /**
   * Set coach gender
   */
  async setGender(gender: "male" | "female"): Promise<void> {
    this.currentGender = gender;
    await this.refreshAgentConfig();
  }

  /**
   * Set coaching context
   */
  async setContext(contextId: string): Promise<void> {
    console.log(`[VoiceOrchestrator] 🧠 Context set: ${contextId}`);
    // Agent handles context naturally through conversation
  }

  /**
   * Compatibility methods for legacy UI components
   */
  setUserId(userId: string): void {
    this.userId = userId;
  }

  setUserName(userName: string): void {
    this.userName = userName;
  }

  getCurrentMode(): OrchestratorMode {
    return this.currentMode;
  }

  async stopTranscription(): Promise<void> {
    return this.stopConversation();
  }

  getVoiceConfig() {
    return {
      voiceId: this.selectedVoiceId,
      language: this.currentLanguage,
      gender: this.currentGender
    };
  }

  setVoiceId(voiceId: string): void {
    this.selectedVoiceId = voiceId;
  }

  async startTranscriptionOnly(): Promise<void> {
    console.warn("[VoiceOrchestrator] startTranscriptionOnly is deprecated. Starting full conversation instead.");
    // We map this to startConversation because the new architecture doesn't support 
    // transcription-only mode easily, and the user wants to use the Agent by default.
    // If we have a userId, use it, otherwise use placeholder.
    const effectiveUserId = this.userId || "anonymous";
    return this.startConversation(effectiveUserId, this.currentThreadId, this.userName);
  }

  /**
   * Refresh agent configuration
   */
  private async refreshAgentConfig(): Promise<void> {
    try {
      const voiceId = await voiceConfigService.getVoiceId(this.currentLanguage, this.currentGender);
      const agentId = await voiceConfigService.getAgentId(this.currentLanguage, this.currentGender);
      
      this.selectedVoiceId = voiceId;
      this.elevenLabsAgentId = agentId;
      
      console.log(`[VoiceOrchestrator] 🔄 Config refreshed:`, {
        voiceId,
        agentId: agentId || "Not configured",
        language: this.currentLanguage,
        gender: this.currentGender
      });
    } catch (error) {
      console.error("[VoiceOrchestrator] ❌ Failed to refresh config:", error);
    }
  }

  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  isActive(): boolean {
    return elevenLabsConversationalService.isActive();
  }

  cleanup(): void {
    console.log("[VoiceOrchestrator] 🧹 Cleaning up...");
    this.stopConversation().catch(console.error);
  }
}