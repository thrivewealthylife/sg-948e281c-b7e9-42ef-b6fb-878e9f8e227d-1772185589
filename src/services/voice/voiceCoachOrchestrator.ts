/**
 * Voice Coach Orchestrator
 * 
 * Coordinates the full voice conversation pipeline using ElevenLabs Conversational AI:
 * 1. Start ElevenLabs agent with welcome message
 * 2. User speaks → Transcription captured by ElevenLabs
 * 3. Transcription sent to TWL agent workflow
 * 4. Agent response sent back to ElevenLabs to speak naturally
 */

import { elevenLabsConversationalService } from "./elevenlabsConversationalService";
import { voiceEventBus } from "../voiceEventBus";
import { voiceConfigService } from "../voiceConfigService";
import { SupportedLanguage } from "./languageDetectionService";

type OrchestratorMode = "idle" | "full-conversation" | "transcription-only";

export class VoiceCoachOrchestrator {
  private currentMode: OrchestratorMode = "idle";
  private currentState: "idle" | "listening" | "thinking" | "speaking" = "idle";
  private userId: string = "";
  private currentThreadId: string | null = null;
  private userName: string = "";
  private currentLanguage: SupportedLanguage = "en";
  private selectedVoiceId: string | null = null;
  private elevenLabsAgentId: string = "";
  public initPromise: Promise<void>;

  constructor(
    language: SupportedLanguage = "en",
    gender: "male" | "female" = "female",
    voiceId?: string
  ) {
    this.currentLanguage = language;
    this.selectedVoiceId = voiceId || null;
    this.initPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    console.log("[Orchestrator] 🎬 Initializing ElevenLabs Conversational AI...");
    
    try {
      // Load ElevenLabs agent ID from environment
      this.elevenLabsAgentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || "";
      
      if (!this.elevenLabsAgentId) {
        console.warn("[Orchestrator] ⚠️ No ElevenLabs agent ID configured");
      }

      this.setupEventListeners();
      console.log("[Orchestrator] ✅ Initialized with agent ID:", this.elevenLabsAgentId);
    } catch (error) {
      console.error("[Orchestrator] ❌ Initialization failed:", error);
    }
  }

  private setupEventListeners(): void {
    console.log("[Orchestrator] 🎧 Setting up event listeners...");
  }

  /**
   * Start a new live conversation with ElevenLabs Conversational AI
   */
  async startConversation(
    userId: string,
    currentThreadId: string | null,
    userName?: string
  ): Promise<void> {
    const prev = this.currentState;
    this.currentState = "listening";
    this.userId = userId;
    this.currentThreadId = currentThreadId;
    this.userName = userName || "there";

    try {
      console.log("[Orchestrator] 🎤 Starting ElevenLabs conversation...");
      
      voiceEventBus.emit("state.changed", { from: prev, to: "listening" });

      // Get API key
      const apiKey = process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY || "";
      
      if (!apiKey || !this.elevenLabsAgentId) {
        throw new Error("ElevenLabs configuration missing");
      }

      // Welcome message context for the agent
      const welcomeContext = `You are starting a conversation with ${this.userName}. Greet them warmly and naturally by saying: "Hi ${this.userName}! I'm your Thrive Wealthy Life AI coach. How can I support you today?"`;

      // Start ElevenLabs conversation
      await elevenLabsConversationalService.startConversation(
        {
          agentId: this.elevenLabsAgentId,
          apiKey,
          onMessage: async (role, message) => {
            console.log(`[Orchestrator] 💬 ${role}:`, message);

            if (role === "user") {
              // User spoke - send to TWL agent workflow
              this.currentState = "thinking";
              voiceEventBus.emit("state.changed", { from: "listening", to: "thinking" });
              
              // Emit for UI display
              voiceEventBus.emit("transcription.completed", { text: message });
              
              // TODO: Send to TWL agent workflow and get response
              // For now, we'll echo back through the agent
              // In production, this should call your agent API
            } else if (role === "agent") {
              // Agent speaking
              this.currentState = "speaking";
              voiceEventBus.emit("state.changed", { from: "thinking", to: "speaking" });
              voiceEventBus.emit("ai.response", { text: message });
              
              // Return to listening when done
              setTimeout(() => {
                this.currentState = "listening";
                voiceEventBus.emit("state.changed", { from: "speaking", to: "listening" });
              }, 1000);
            }
          },
          onError: (error) => {
            console.error("[Orchestrator] ❌ Conversation error:", error);
            voiceEventBus.emit("ai.error", error);
          }
        },
        welcomeContext
      );

      this.currentMode = "full-conversation";
      
      console.log("[Orchestrator] ✅ ElevenLabs conversation started");
      
      voiceEventBus.emit("conversation.started", {
        welcomeMessage: `Hi ${this.userName}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
        threadId: currentThreadId
      });

    } catch (error) {
      console.error("[Orchestrator] ❌ Failed to start conversation:", error);
      this.currentState = "idle";
      voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
      throw error;
    }
  }

  /**
   * Send agent response to ElevenLabs to speak naturally
   */
  async sendAgentResponse(text: string): Promise<void> {
    try {
      console.log("[Orchestrator] 📤 Sending agent response to ElevenLabs:", text.substring(0, 50));
      await elevenLabsConversationalService.sendAgentResponse(text);
    } catch (error) {
      console.error("[Orchestrator] ❌ Failed to send agent response:", error);
    }
  }

  /**
   * Stop the current conversation and cleanup all resources
   */
  async stopConversation(): Promise<void> {
    console.log("[Orchestrator] 🛑 Stopping conversation...");
    
    const prev = this.currentState;
    
    try {
      // End ElevenLabs conversation
      await elevenLabsConversationalService.endConversation();
      
      // Reset state
      this.currentState = "idle";
      this.currentMode = "idle";
      voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
      voiceEventBus.emit("conversation.ended");
      
      console.log("[Orchestrator] ✅ Conversation stopped successfully");
    } catch (error) {
      console.error("[Orchestrator] ❌ Error stopping conversation:", error);
      // Force state to idle even if cleanup fails
      this.currentState = "idle";
      this.currentMode = "idle";
      voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
      throw error;
    }
  }

  /**
   * Set user ID for context
   */
  setUserId(userId: string): void {
    this.userId = userId;
    console.log("[Orchestrator] 👤 User ID set:", userId);
  }

  /**
   * Set user name for personalization
   */
  setUserName(userName: string): void {
    this.userName = userName;
    console.log("[Orchestrator] 👤 User name set:", userName);
  }

  /**
   * Set conversation language
   */
  async setLanguage(language: SupportedLanguage): Promise<void> {
    this.currentLanguage = language;
    voiceEventBus.emit("language.changed", { language });
    console.log("[Orchestrator] 🌍 Language set to:", language);
  }

  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  getCurrentMode(): "full-conversation" | "transcription-only" {
    return this.currentMode === "idle" ? "full-conversation" : this.currentMode;
  }

  getVoiceConfig(): any {
    return {
      language: this.currentLanguage,
      agentId: this.elevenLabsAgentId,
    };
  }

  cleanup(): void {
    console.log("[Orchestrator] 🧹 Cleaning up...");
    this.stopConversation().catch(console.error);
    console.log("[Orchestrator] ✅ Cleanup complete");
  }

  /**
   * Check if conversation is active
   */
  isActive(): boolean {
    return elevenLabsConversationalService.isActive();
  }
}