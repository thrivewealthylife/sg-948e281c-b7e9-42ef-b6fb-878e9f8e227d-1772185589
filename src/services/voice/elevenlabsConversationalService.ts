/**
 * ElevenLabs Conversational AI Service
 * 
 * Provides natural, real-time voice conversations using ElevenLabs Conversational AI.
 * This is superior to basic TTS as it maintains context, emotion, and natural flow.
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
   */
  async startConversation(config: ElevenLabsConversationConfig, firstMessage?: string): Promise<void> {
    try {
      console.log("[ElevenLabs] 🎙️ Starting conversational AI...");
      this.config = config;

      // Import ElevenLabs SDK dynamically to avoid SSR issues
      const { Conversation } = await import("@11labs/client");

      // Start conversation
      this.conversation = await Conversation.startSession({
        agentId: config.agentId,
        // @ts-ignore - ConnectionType enum might be needed but string usually works or is ignored at runtime if SDK handles it
        // forcing 'websocket' as it is required by the type definition seen in errors
        connectionType: "websocket", 
        onConnect: () => {
          console.log("[ElevenLabs] ✅ Connected to agent");
          this.isConnected = true;
          voiceEventBus.emit("conversation.started", {
            welcomeMessage: firstMessage || "Connection established",
            threadId: null
          });
        },
        onDisconnect: () => {
          console.log("[ElevenLabs] 🔌 Disconnected from agent");
          this.isConnected = false;
          voiceEventBus.emit("conversation.ended");
        },
        onMessage: (message: any) => {
          console.log("[ElevenLabs] 💬 Agent message:", message);
          
          if (message.type === "agent_response") {
            const text = message.message?.text || "";
            voiceEventBus.emit("ai.response", { text });
            config.onMessage?.("agent", text);
          } else if (message.type === "user_transcript") {
            const text = message.message?.text || "";
            voiceEventBus.emit("transcription.completed", { text });
            config.onMessage?.("user", text);
          }
        },
        onError: (error: any) => {
          console.error("[ElevenLabs] ❌ Error:", error);
          const errorMsg = error instanceof Error ? error : new Error(String(error));
          config.onError?.(errorMsg);
          voiceEventBus.emit("ai.error", errorMsg);
        },
      });

      // Send first message to set context if provided
      if (firstMessage && this.conversation) {
        // @ts-ignore - sendText exists at runtime but might be missing from type definition
        await (this.conversation as any).sendText(firstMessage);
      }

      console.log("[ElevenLabs] ✅ Conversation started");
    } catch (error) {
      console.error("[ElevenLabs] ❌ Failed to start conversation:", error);
      throw error;
    }
  }

  /**
   * Send text to the agent (for injecting agent responses)
   */
  async sendAgentResponse(text: string): Promise<void> {
    if (!this.conversation || !this.isConnected) {
      console.error("[ElevenLabs] ❌ Not connected");
      return;
    }

    try {
      // @ts-ignore
      await (this.conversation as any).sendText(text);
      console.log("[ElevenLabs] ✅ Sent agent response to speak");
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
        // End the conversation
        await this.conversation.endSession();
        this.conversation = null;
      }

      this.isConnected = false;
      this.currentStatus = "idle";
      
      // Emit events
      voiceEventBus.emit("conversation.ended");
      voiceEventBus.emit("state.changed", { from: "listening", to: "idle" });
      
      console.log("[ElevenLabs] ✅ Conversation stopped");
    } catch (error) {
      console.error("[ElevenLabs] ❌ Error stopping conversation:", error);
      // Force cleanup even if error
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
    if (!this.conversation) return "idle";
    return this.isConnected ? "connected" : "error";
  }
}

export const elevenLabsConversationalService = new ElevenLabsConversationalService();