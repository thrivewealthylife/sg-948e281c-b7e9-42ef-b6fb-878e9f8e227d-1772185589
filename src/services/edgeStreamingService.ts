/**
 * Edge Streaming Service
 * 
 * Client-side consumer for the Edge Function streaming endpoint.
 * Handles Server-Sent Events (SSE) from the stream-ai-voice function.
 * 
 * Features:
 * - Real-time text streaming
 * - Audio chunk playback
 * - Natural pause insertion
 * - Meditation mode support
 * - Error handling with fallback
 */

import { supabase } from "@/integrations/supabase/client";

export interface StreamMessage {
  message: string;
  userId: string;
  conversationHistory?: Array<{ role: string; content: string }>;
  meditationMode?: boolean;
  ttsProvider?: "openai" | "elevenlabs" | "none";
  voiceName?: string;
}

export interface StreamCallbacks {
  onText?: (chunk: string) => void;
  onSentenceComplete?: (sentence: string, isMeditation: boolean, isQuestion: boolean) => void;
  onAudioChunk?: (audioData: string, text: string, format: string) => void;
  onAudioStart?: (audioElement: HTMLAudioElement) => void; // New callback
  onPause?: (duration: number) => void;
  onComplete?: (fullResponse: string) => void;
  onError?: (error: string) => void;
}

export class EdgeStreamingService {
  private abortController: AbortController | null = null;
  private audioQueue: Array<{ audio: string; text: string }> = [];
  private isPlayingAudio = false;
  private currentAudio: HTMLAudioElement | null = null;

  /**
   * Start streaming from Edge Function
   * Returns cleanup function to abort stream
   */
  async startStream(
    message: StreamMessage,
    callbacks: StreamCallbacks
  ): Promise<() => void> {
    this.abortController = new AbortController();
    const signal = this.abortController.signal;

    try {
      // Get Supabase project URL
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("No active session");
      }

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const streamUrl = `${supabaseUrl}/functions/v1/stream-ai-voice`;

      // Start SSE connection
      const response = await fetch(streamUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(message),
        signal,
      });

      if (!response.ok) {
        throw new Error(`Stream failed: ${response.status}`);
      }

      // Process SSE stream
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("No response body");
      }

      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              
              this.handleStreamEvent(data, callbacks);
            } catch (e) {
              console.error("[EdgeStreaming] Parse error:", e);
            }
          }
        }
      }

    } catch (error) {
      if (!signal.aborted) {
        console.error("[EdgeStreaming] Stream error:", error);
        callbacks.onError?.(error instanceof Error ? error.message : "Stream failed");
      }
    }

    // Return cleanup function
    return () => {
      this.stop();
    };
  }

  /**
   * Handle incoming stream event
   */
  private handleStreamEvent(event: any, callbacks: StreamCallbacks) {
    switch (event.type) {
      case "text":
        callbacks.onText?.(event.data);
        break;

      case "sentence_complete":
        callbacks.onSentenceComplete?.(
          event.data.text,
          event.data.isMeditation,
          event.data.isQuestion
        );
        break;

      case "audio_chunk":
        // Queue audio for sequential playback
        this.audioQueue.push({
          audio: event.data.audio,
          text: event.data.text,
        });

        // Start playback if not already playing
        if (!this.isPlayingAudio) {
          this.playNextAudioChunk(callbacks);
        }

        callbacks.onAudioChunk?.(
          event.data.audio,
          event.data.text,
          event.data.format
        );
        break;

      case "pause":
        callbacks.onPause?.(event.data.duration);
        
        // Queue pause as silent audio
        this.queuePause(event.data.duration);
        break;

      case "complete":
        callbacks.onComplete?.(event.data.fullResponse);
        break;

      case "error":
        callbacks.onError?.(event.data.message);
        break;
    }
  }

  /**
   * Play next audio chunk in queue
   */
  private async playNextAudioChunk(callbacks: StreamCallbacks) {
    if (this.isPlayingAudio || this.audioQueue.length === 0) {
      return;
    }

    this.isPlayingAudio = true;
    const { audio, text } = this.audioQueue.shift()!;

    try {
      // Decode base64 audio
      const binaryString = atob(audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "audio/mp3" });
      const audioUrl = URL.createObjectURL(blob);

      // Create and play audio
      this.currentAudio = new Audio(audioUrl);
      this.currentAudio.crossOrigin = "anonymous"; // Enable Web Audio API access
      
      // Notify visualization service
      if (callbacks.onAudioStart) {
        callbacks.onAudioStart(this.currentAudio);
      }

      await this.currentAudio.play();

      // Wait for audio to complete
      await new Promise<void>((resolve, reject) => {
        this.currentAudio!.onended = () => {
          URL.revokeObjectURL(audioUrl);
          resolve();
        };
        this.currentAudio!.onerror = (error) => {
          URL.revokeObjectURL(audioUrl);
          reject(error);
        };
      });

    } catch (error) {
      console.error("[EdgeStreaming] Audio playback error:", error);
    } finally {
      this.currentAudio = null;
      this.isPlayingAudio = false;

      // Play next chunk if available
      if (this.audioQueue.length > 0) {
        setTimeout(() => {
          this.playNextAudioChunk(callbacks);
        }, 50); // Small gap between chunks
      }
    }
  }

  /**
   * Queue a silent pause
   */
  private queuePause(durationMs: number) {
    // Create silent audio blob
    const sampleRate = 44100;
    const numSamples = Math.floor((sampleRate * durationMs) / 1000);
    
    // Create WAV header + silence
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);
    
    // WAV header
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };
    
    writeString(0, "RIFF");
    view.setUint32(4, 36 + numSamples * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, numSamples * 2, true);
    
    // Silence (zeros)
    for (let i = 44; i < buffer.byteLength; i++) {
      view.setUint8(i, 0);
    }
    
    const blob = new Blob([buffer], { type: "audio/wav" });
    const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
    
    // Add to queue
    this.audioQueue.push({
      audio: base64,
      text: "[pause]",
    });
  }

  /**
   * Stop streaming and clear queue
   */
  stop() {
    // Abort stream
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    // Stop audio playback
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }

    // Clear queue
    this.audioQueue = [];
    this.isPlayingAudio = false;
  }

  /**
   * Check if currently streaming
   */
  isStreaming(): boolean {
    return this.abortController !== null;
  }

  /**
   * Get audio queue length
   */
  getQueueLength(): number {
    return this.audioQueue.length;
  }
}

// Singleton instance
let edgeStreamingInstance: EdgeStreamingService | null = null;

export function getEdgeStreamingService(): EdgeStreamingService {
  if (!edgeStreamingInstance) {
    edgeStreamingInstance = new EdgeStreamingService();
  }
  return edgeStreamingInstance;
}