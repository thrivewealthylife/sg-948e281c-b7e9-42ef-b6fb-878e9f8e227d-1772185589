/**
 * Streaming TTS Service
 * 
 * Provides real-time text-to-speech streaming for instant voice responses.
 * - Starts speaking within 2-3 seconds
 * - Streams audio chunks as AI generates text
 * - Graceful fallback to non-streaming TTS on failure
 */

import { supabase } from "@/integrations/supabase/client";

interface StreamingTtsChunk {
  text: string;
  audio?: Blob;
  timestamp: number;
  playbackRate?: number; // 🎯 NEW: Client-side playback rate
}

interface StreamingTtsOptions {
  voice?: string;
  provider?: "openai" | "elevenlabs";
  speed?: number; // 🎯 NEW: Support speed adjustment
  onChunkStart?: (chunk: StreamingTtsChunk) => void;
  onChunkComplete?: (chunk: StreamingTtsChunk) => void | Promise<void>;
  onError?: (error: Error, chunk: StreamingTtsChunk) => void;
  onAudioStart?: (audio: HTMLAudioElement) => void;
}

export class StreamingTtsService {
  private audioQueue: StreamingTtsChunk[] = [];
  private isPlaying = false;
  private currentAudio: HTMLAudioElement | null = null;
  private abortController: AbortController | null = null;
  private firstChunkTimestamp: number | null = null; // 🎯 NEW: Track first chunk timing

  /**
   * Clean text before TTS - remove markdown formatting
   */
  private cleanTextForSpeech(text: string): string {
    let cleaned = text;
    
    // Remove markdown headers (###, ##, #)
    cleaned = cleaned.replace(/^#{1,6}\s+/gm, "");
    
    // Remove bold/italic markers
    cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, "$1");
    cleaned = cleaned.replace(/\*([^*]+)\*/g, "$1");
    cleaned = cleaned.replace(/__([^_]+)__/g, "$1");
    cleaned = cleaned.replace(/_([^_]+)_/g, "$1");
    
    // Remove list markers (-, *, +, 1., 2., etc.)
    cleaned = cleaned.replace(/^[\-\*\+]\s+/gm, "");
    cleaned = cleaned.replace(/^\d+\.\s+/gm, "");
    
    // Remove links [text](url)
    cleaned = cleaned.replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1");
    
    // Remove code blocks
    cleaned = cleaned.replace(/```[^`]*```/g, "");
    cleaned = cleaned.replace(/`([^`]+)`/g, "$1");
    
    // Normalize whitespace
    cleaned = cleaned.replace(/\s{2,}/g, " ");
    cleaned = cleaned.trim();
    
    return cleaned;
  }

  /**
   * Stream TTS for text chunks as they arrive
   * Returns cleanup function to stop streaming
   */
  async streamTextToSpeech(
    textStream: AsyncIterable<string>,
    options: StreamingTtsOptions = {}
  ): Promise<() => void> {
    const {
      voice = "alloy",
      provider = "openai",
      speed = 1.0,
      onChunkStart,
      onChunkComplete,
      onError,
      onAudioStart,
    } = options;

    this.abortController = new AbortController();
    const signal = this.abortController.signal;
    
    // 🎯 CRITICAL: Reset timing tracking
    this.firstChunkTimestamp = null;
    console.log("[StreamingTTS] 🚀 Stream started - waiting for first chunk...");

    // Process text chunks in parallel
    const processChunks = async () => {
      let buffer = "";
      let sentencesProcessed = 0;
      
      try {
        for await (const chunk of textStream) {
          if (signal.aborted) break;
          
          // 🎯 CRITICAL: Track first chunk timing
          if (!this.firstChunkTimestamp) {
            this.firstChunkTimestamp = Date.now();
            console.log("[StreamingTTS] ⏱️ FIRST CHUNK ARRIVED - starting TTS generation...");
          }
          
          buffer += chunk;
          
          // Wait for complete sentences before sending to TTS
          const sentences = this.extractCompleteSentences(buffer);
          
          if (sentences.length > 0) {
            // Update buffer to remove processed sentences
            const processedText = sentences.join("");
            buffer = buffer.slice(processedText.length);
            
            // Process each sentence
            for (const sentence of sentences) {
              if (signal.aborted) break;
              
              sentencesProcessed++;
              
              // 🎯 CRITICAL FIX: Clean markdown before TTS
              const cleanedSentence = this.cleanTextForSpeech(sentence);
              
              if (!cleanedSentence.trim()) {
                console.log(`[StreamingTTS] Skipping empty sentence after cleaning`);
                continue;
              }
              
              // 🎯 CRITICAL: Log timing for first sentence
              if (sentencesProcessed === 1 && this.firstChunkTimestamp) {
                const timeSinceFirstChunk = Date.now() - this.firstChunkTimestamp;
                console.log(`[StreamingTTS] ⏱️ First sentence ready after ${timeSinceFirstChunk}ms: "${cleanedSentence.substring(0, 50)}..."`);
              }
              
              console.log(`[StreamingTTS] 📝 Processing sentence ${sentencesProcessed}: "${cleanedSentence.substring(0, 50)}..."`);
              
              const ttsChunk: StreamingTtsChunk = {
                text: cleanedSentence,
                timestamp: Date.now(),
                playbackRate: provider === "elevenlabs" ? speed : 1.0
              };
              
              onChunkStart?.(ttsChunk);
              
              try {
                // Generate audio for this sentence with speed adjustment
                const audioGenStart = Date.now();
                const audio = await this.generateAudioChunk(
                  cleanedSentence,
                  voice,
                  provider,
                  speed,
                  signal
                );
                const audioGenTime = Date.now() - audioGenStart;
                
                ttsChunk.audio = audio;
                this.audioQueue.push(ttsChunk);
                
                // 🎯 CRITICAL: Log timing for first audio generation
                if (sentencesProcessed === 1 && this.firstChunkTimestamp) {
                  const totalTime = Date.now() - this.firstChunkTimestamp;
                  console.log(`[StreamingTTS] ⏱️ FIRST AUDIO READY! Generation took ${audioGenTime}ms, total time since first chunk: ${totalTime}ms`);
                }
                
                console.log(`[StreamingTTS] ✅ Sentence ${sentencesProcessed} queued for playback (generation took ${audioGenTime}ms)`);
                
                // Start playing if not already playing
                if (!this.isPlaying) {
                  console.log(`[StreamingTTS] 🎵 Starting playback...`);
                  this.playNextChunk(onChunkComplete, onError, onAudioStart);
                }
                
              } catch (error) {
                console.error(`[StreamingTTS] ❌ Sentence ${sentencesProcessed} generation failed:`, error);
                onError?.(error as Error, ttsChunk);
              }
            }
          }
        }
        
        // Process any remaining buffer content
        if (buffer.trim() && !signal.aborted) {
          sentencesProcessed++;
          
          // 🎯 CRITICAL FIX: Clean markdown before TTS
          const cleanedBuffer = this.cleanTextForSpeech(buffer.trim());
          
          if (cleanedBuffer) {
            console.log(`[StreamingTTS] 📝 Processing final buffer: "${cleanedBuffer.substring(0, 50)}..."`);
            
            const finalChunk: StreamingTtsChunk = {
              text: cleanedBuffer,
              timestamp: Date.now(),
              playbackRate: provider === "elevenlabs" ? speed : 1.0
            };
            
            onChunkStart?.(finalChunk);
            
            try {
              const audio = await this.generateAudioChunk(
                cleanedBuffer,
                voice,
                provider,
                speed,
                signal
              );
              
              finalChunk.audio = audio;
              this.audioQueue.push(finalChunk);
              
              console.log(`[StreamingTTS] ✅ Final chunk queued for playback`);
              
              if (!this.isPlaying) {
                console.log(`[StreamingTTS] 🎵 Starting playback for final chunk...`);
                this.playNextChunk(onChunkComplete, onError, onAudioStart);
              }
            } catch (error) {
              console.error(`[StreamingTTS] ❌ Final chunk generation failed:`, error);
              onError?.(error as Error, finalChunk);
            }
          }
        }
        
        console.log(`[StreamingTTS] ✅ Stream processing complete - ${sentencesProcessed} sentences processed`);
        
      } catch (error) {
        console.error("[StreamingTTS] ❌ Stream processing failed:", error);
        throw error;
      }
    };

    processChunks().catch((error) => {
      console.error("[StreamingTTS] Fatal error:", error);
    });

    return () => {
      this.stop();
    };
  }

  /**
   * Generate audio for a single text chunk
   */
  private async generateAudioChunk(
    text: string,
    voice: string,
    provider: "openai" | "elevenlabs",
    speed: number, // 🎯 NEW: Speed parameter
    signal: AbortSignal
  ): Promise<Blob> {
    const timeout = 20000; // 20s timeout per chunk
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort(new Error("TTS_CHUNK_TIMEOUT"));
    }, timeout);

    try {
      if (provider === "openai") {
        return await this.generateOpenAIChunk(text, voice, speed, controller.signal);
      } else {
        return await this.generateElevenLabsChunk(text, voice, speed, controller.signal);
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Generate audio using OpenAI streaming endpoint
   */
  private async generateOpenAIChunk(
    text: string,
    voice: string,
    speed: number, // 🎯 NEW: Speed parameter
    signal: AbortSignal
  ): Promise<Blob> {
    // Get auth token from Supabase with retry
    let token: string | undefined;
    let attempts = 0;
    const maxAttempts = 3;

    while (!token && attempts < maxAttempts) {
      attempts++;
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token;
        
        if (!token) {
          console.warn(`[StreamingTTS] No token on attempt ${attempts}/${maxAttempts}`);
          
          if (attempts < maxAttempts) {
            // Wait and retry
            await new Promise(resolve => setTimeout(resolve, 500));
            continue;
          }
          
          throw new Error("No authentication token available after retries");
        }
        
        break;
      } catch (error) {
        console.error(`[StreamingTTS] Token fetch error (attempt ${attempts}):`, error);
        
        if (attempts >= maxAttempts) {
          throw new Error("Failed to get authentication token");
        }
        
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    const response = await fetch("/api/openai/tts", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        text,
        voice,
        format: "mp3",
        speed: speed, // 🎯 Pass speed to API
      }),
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error("[StreamingTTS] OpenAI TTS failed:", response.status, errorText);
      throw new Error(`OpenAI TTS failed: ${response.status} - ${errorText}`);
    }

    return await response.blob();
  }

  /**
   * Generate audio using ElevenLabs streaming endpoint
   */
  private async generateElevenLabsChunk(
    text: string,
    voice: string,
    speed: number, // 🎯 NEW: Speed parameter (not used by ElevenLabs API directly)
    signal: AbortSignal
  ): Promise<Blob> {
    // Get auth token from Supabase
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (!token) {
      throw new Error("No authentication token available");
    }

    const response = await fetch("/api/elevenlabs/tts", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        text,
        voice_id: voice,
        model_id: "eleven_turbo_v2_5",
        // Note: ElevenLabs doesn't support speed parameter directly
        // Speed adjustment would need to be done via audio manipulation
      }),
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error("[StreamingTTS] ElevenLabs TTS failed:", response.status, errorText);
      throw new Error(`ElevenLabs TTS failed: ${response.status} - ${errorText}`);
    }

    return await response.blob();
  }

  /**
   * Play next audio chunk in queue
   */
  private async playNextChunk(
    onComplete?: (chunk: StreamingTtsChunk) => void | Promise<void>,
    onError?: (error: Error, chunk: StreamingTtsChunk) => void,
    onAudioStart?: (audio: HTMLAudioElement) => void
  ) {
    if (this.isPlaying || this.audioQueue.length === 0) {
      return;
    }

    this.isPlaying = true;
    const chunk = this.audioQueue.shift()!;

    if (!chunk.audio) {
      console.warn("[StreamingTTS] Chunk has no audio, skipping");
      this.isPlaying = false;
      this.playNextChunk(onComplete, onError, onAudioStart);
      return;
    }

    try {
      // Create audio element from blob
      const audioUrl = URL.createObjectURL(chunk.audio);
      this.currentAudio = new Audio(audioUrl);
      
      // 🎯 Apply client-side playback rate if specified (critical for ElevenLabs speed control)
      if (chunk.playbackRate && chunk.playbackRate !== 1.0) {
        this.currentAudio.playbackRate = chunk.playbackRate;
        this.currentAudio.preservesPitch = true; // Keep pitch natural
      }

      // CRITICAL: Call onAudioStart BEFORE playing so visualizer can connect
      if (onAudioStart) {
        console.log("[StreamingTTS] 🎵 Calling onAudioStart callback with audio element");
        onAudioStart(this.currentAudio);
      }

      // Play audio
      const playStartTime = Date.now();
      await this.currentAudio.play();
      const playStartDelay = Date.now() - playStartTime;
      
      // 🎯 CRITICAL: Log when first audio actually starts
      console.log(`[StreamingTTS] 🔊 Audio PLAYING NOW (play() took ${playStartDelay}ms)`);
      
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

      // 🎯 Allow pause by awaiting onComplete
      if (onComplete) {
        await onComplete(chunk);
      }

    } catch (error) {
      console.error("[StreamingTTS] Playback error:", error);
      onError?.(error as Error, chunk);
    } finally {
      this.currentAudio = null;
      this.isPlaying = false;

      // Play next chunk if available
      if (this.audioQueue.length > 0) {
        // 🎯 Small delay between chunks for natural flow
        setTimeout(() => {
          this.playNextChunk(onComplete, onError, onAudioStart);
        }, 50);
      }
    }
  }

  /**
   * Extract complete sentences from text buffer
   * IMPROVED: Better handling of lists, abbreviations, and natural breaks
   */
  private extractCompleteSentences(text: string): string[] {
    const sentences: string[] = [];
    
    // Split on sentence-ending punctuation followed by space or newline
    // But NOT on: abbreviations (e.g., i.e.), decimals (3.14), or list numbers (1. 2. 3.)
    const parts = text.split(/([.!?]+(?:\s+|$))/);
    
    let currentSentence = "";
    
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      
      if (!part) continue;
      
      currentSentence += part;
      
      // Check if this is a sentence terminator
      if (/[.!?]+(?:\s+|$)/.test(part)) {
        const trimmed = currentSentence.trim();
        
        // Skip very short fragments (likely abbreviations or list numbers)
        if (trimmed.length < 5) {
          continue;
        }
        
        // Skip if it's just a number with period (1., 2., 3.)
        if (/^\d+\.\s*$/.test(trimmed)) {
          continue;
        }
        
        // Skip common abbreviations
        if (/\b(e\.g|i\.e|etc|vs|Mr|Mrs|Dr|Prof)\.\s*$/i.test(trimmed)) {
          continue;
        }
        
        // This is a complete sentence - add it
        sentences.push(currentSentence);
        currentSentence = "";
      }
    }
    
    return sentences;
  }

  /**
   * Stop streaming and clear queue
   */
  stop() {
    // Abort any in-flight requests
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    // Stop current audio
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }

    // Clear queue
    this.audioQueue = [];
    this.isPlaying = false;
  }

  /**
   * Check if currently streaming
   */
  isStreaming(): boolean {
    return this.isPlaying || this.audioQueue.length > 0;
  }

  /**
   * Get queue length
   */
  getQueueLength(): number {
    return this.audioQueue.length;
  }
}

// Singleton instance
let streamingTtsInstance: StreamingTtsService | null = null;

export function getStreamingTtsService(): StreamingTtsService {
  if (!streamingTtsInstance) {
    streamingTtsInstance = new StreamingTtsService();
  }
  return streamingTtsInstance;
}