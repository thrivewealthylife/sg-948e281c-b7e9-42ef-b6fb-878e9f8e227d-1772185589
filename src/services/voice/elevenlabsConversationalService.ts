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
      // Note: ElevenLabs Agent usually greets first, but if we need to set context we can send a hidden message
      // or just let the agent greeting handler handle it.
      // If we want to force the greeting we generated:
      // The Orchestrator passed a welcomeContext. We can't easily "inject" system prompt dynamically 
      // with the client SDK unless using variables, but we can send a message.
      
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
      await this.conversation.sendText(text);
      console.log("[ElevenLabs] ✅ Sent agent response to speak");
    } catch (error) {
      console.error("[ElevenLabs] ❌ Failed to send text:", error);
    }
  }

  /**
   * End conversation and cleanup
   */
  async endConversation(): Promise<void> {
    if (this.conversation) {
      try {
        await this.conversation.endSession();
        console.log("[ElevenLabs] ✅ Conversation ended");
      } catch (error) {
        console.error("[ElevenLabs] ❌ Error ending conversation:", error);
      }
      
      this.conversation = null;
      this.isConnected = false;
      voiceEventBus.emit("conversation.ended");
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