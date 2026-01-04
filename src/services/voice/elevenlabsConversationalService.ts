/**
 * ElevenLabs Conversational AI Service
 * 
 * Provides natural, real-time voice conversations using ElevenLabs Conversational AI.
 * Agent uses GPT-4o (configured in ElevenLabs dashboard) - DO NOT change model.
 */

import { voiceEventBus } from "../voiceEventBus";
import { Conversation } from "@11labs/client";

export interface ElevenLabsConversationConfig {
  agentId: string;
  apiKey: string;
  onMessage?: (role: "user" | "agent", message: string) => void;
  onError?: (error: Error | string) => void;
}

export class ElevenLabsConversationalService {
  private conversation: Conversation | null = null;
  private isConnected = false;
  private config: ElevenLabsConversationConfig | null = null;
  private currentStatus: "idle" | "connected" | "error" = "idle";

  /**
   * Initialize conversation with ElevenLabs agent
   * Agent automatically uses GPT-4o as configured in ElevenLabs dashboard
   */
  async startConversation(config: ElevenLabsConversationConfig): Promise<void> {
    try {
      console.log("[ElevenLabs] 🎙️ Starting conversational AI with agent:", config.agentId);
      this.config = config;

      // Import ElevenLabs SDK dynamically to avoid SSR issues
      const { Conversation } = await import("@11labs/client");

      // Start conversation - agent handles everything including welcome message
      this.conversation = await Conversation.startSession({
        agentId: config.agentId,
        onConnect: () => {
          console.log("[ElevenLabs] ✅ Connected to agent (using GPT-4o)");
          this.isConnected = true;
          this.currentStatus = "connected";
          voiceEventBus.emit("conversation.started", {
            welcomeMessage: "Connected to TWL AI Coach",
            threadId: null
          });
        },
        onDisconnect: () => {
          console.log("[ElevenLabs] 🔌 Disconnected from agent");
          this.isConnected = false;
          this.currentStatus = "idle";
          voiceEventBus.emit("conversation.ended");
        },
        onMessage: (message: any) => {
          console.log("[ElevenLabs] 💬 Message:", message.type);
          
          if (message.type === "agent_response") {
            const text = message.message?.text || "";
            console.log("[ElevenLabs] 🤖 Agent:", text.substring(0, 100) + "...");
            voiceEventBus.emit("ai.response", { text });
            config.onMessage?.("agent", text);
          } else if (message.type === "user_transcript") {
            const text = message.message?.text || "";
            console.log("[ElevenLabs] 👤 User:", text);
            voiceEventBus.emit("transcription.completed", { text });
            config.onMessage?.("user", text);
          }
        },
        onError: (error: any) => {
          console.error("[ElevenLabs] ❌ Error:", error);
          this.currentStatus = "error";
          const errorMsg = error instanceof Error ? error : new Error(String(error));
          config.onError?.(errorMsg);
          voiceEventBus.emit("ai.error", errorMsg);
        },
      } as any);

      console.log("[ElevenLabs] ✅ Conversation started - agent will greet user");
    } catch (error) {
      console.error("[ElevenLabs] ❌ Failed to start conversation:", error);
      this.currentStatus = "error";
      throw error;
    }
  }

  /**
   * Send text to the agent (for external integrations if needed)
   * Note: Agent's GPT-4o model handles all responses automatically
   */
  async sendAgentResponse(text: string): Promise<void> {
    if (!this.conversation || !this.isConnected) {
      console.error("[ElevenLabs] ❌ Not connected");
      return;
    }

    try {
      // @ts-ignore - sendText exists at runtime
      await (this.conversation as any).sendText(text);
      console.log("[ElevenLabs] ✅ Sent text to agent");
    } catch (error) {
      console.error("[ElevenLabs] ❌ Failed to send text:", error);
    }
  }

  /**
   * Stop the conversation
   */
  async stopConversation(): Promise<void> {
    console.log("[ElevenLabs] 🛑 Stopping conversation...");

    try {
      if (this.conversation) {
        await this.conversation.endSession();
        this.conversation = null;
      }

      this.isConnected = false;
      this.currentStatus = "idle";
      
      voiceEventBus.emit("conversation.ended");
      voiceEventBus.emit("state.changed", { from: "listening", to: "idle" });
      
      console.log("[ElevenLabs] ✅ Conversation stopped");
    } catch (error) {
      console.error("[ElevenLabs] ❌ Error stopping conversation:", error);
      this.conversation = null;
      this.isConnected = false;
      this.currentStatus = "error";
      throw error;
    }
  }

  /**
   * Check if currently connected
   */
  isActive(): boolean {
    return this.isConnected;
  }

  /**
   * Get conversation status
   */
  getStatus(): "idle" | "connected" | "error" {
    return this.currentStatus;
  }
}

export const elevenLabsConversationalService = new ElevenLabsConversationalService();