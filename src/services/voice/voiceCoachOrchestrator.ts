/**
 * Voice Coach Orchestrator
 * 
 * Coordinates live voice conversations using ElevenLabs Conversational AI.
 * Agent uses GPT-4o (configured in ElevenLabs dashboard) for all responses.
 */

import { elevenLabsConversationalService } from "./elevenlabsConversationalService";
import { voiceEventBus } from "../voiceEventBus";
import { SupportedLanguage } from "./languageDetectionService";

export type OrchestratorMode = "idle" | "live-conversation" | "transcription-only" | "full-conversation";

export class VoiceCoachOrchestrator {
  private currentMode: OrchestratorMode = "idle";
  private currentState: "idle" | "listening" | "thinking" | "speaking" = "idle";
  private userId: string = "";
  private currentThreadId: string | null = null;
  private userName: string = "";
  private currentLanguage: SupportedLanguage = "en";
  public initPromise: Promise<void>;
  private currentUserId?: string;
  private currentUserName?: string;
  private elevenLabsAgentId: string = "";
  private conversationStartTime?: Date;
  private transcriptMessages: Array<{ role: "user" | "assistant"; content: string; timestamp: string }> = [];

  constructor(userId?: string, userName?: string) {
    this.initPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      console.log("[VoiceOrchestrator] 🎬 Initializing for live conversations...");
      console.log("[VoiceOrchestrator] ✅ Ready for live conversations with ElevenLabs agent");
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
      console.log("[VoiceOrchestrator] 🎙️ Starting live conversation with ElevenLabs agent...");

      // Wait for initialization
      await this.initPromise;

      // Get agent ID from environment
      const agentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || "";
      if (!agentId) {
        throw new Error(
          "ElevenLabs agent not configured.\n\n" +
          "Please set NEXT_PUBLIC_ELEVENLABS_AGENT_ID in your environment variables."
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

      // Reset transcript
      this.conversationStartTime = new Date();
      this.transcriptMessages = [];

      console.log("[VoiceOrchestrator] 🚀 Connecting to agent (GPT-4o will handle responses)...");

      // Start ElevenLabs conversation - agent handles everything
      await elevenLabsConversationalService.startConversation({
        agentId,
        apiKey,
        onMessage: (message) => {
          console.log("[VoiceOrchestrator] 📝 Message received:", message);
          
          // Add to transcript
          this.transcriptMessages.push({
            role: message.source === "user" ? "user" : "assistant",
            content: message.message,
            timestamp: new Date().toISOString(),
          });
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

    // Calculate duration
    const duration = this.conversationStartTime
      ? Math.floor((Date.now() - this.conversationStartTime.getTime()) / 1000)
      : undefined;

    // Save transcript if there are messages
    if (this.transcriptMessages.length > 0 && this.currentUserId) {
      console.log("[VoiceOrchestrator] 💾 Saving transcript...");
      const { liveCallTranscriptService } = await import("../liveCallTranscriptService");
      await liveCallTranscriptService.saveTranscript(
        this.currentUserId,
        this.transcriptMessages,
        duration
      );
    }

    // Stop the conversation service
    await elevenLabsConversationalService.stopConversation();

    // Emit stopped event
    const prev = this.currentState;
    
    this.currentState = "idle";
    this.currentMode = "idle";
    voiceEventBus.emit("state.changed", { from: prev, to: "idle" });
    voiceEventBus.emit("conversation.ended");
    
    console.log("[VoiceOrchestrator] ✅ Conversation stopped");
  }

  /**
   * Set conversation language
   */
  async setLanguage(language: SupportedLanguage): Promise<void> {
    this.currentLanguage = language;
    voiceEventBus.emit("language.changed", { language });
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

  async startTranscriptionOnly(): Promise<void> {
    console.warn("[VoiceOrchestrator] startTranscriptionOnly is deprecated. Starting full conversation instead.");
    const effectiveUserId = this.userId || "anonymous";
    return this.startConversation(effectiveUserId, this.currentThreadId, this.userName);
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