/**
 * TTS Streaming Service - Improved Architecture
 * 
 * NEW APPROACH:
 * - Voice ID set once during initialization
 * - Context settings (tone/speed) updated dynamically
 * - Same voice, different speaking style based on context
 * - Text reshaping based on mode (conversation/coaching/meditation)
 */

import { voiceEventBus } from '../voiceEventBus';
import type { TTSContextSettings } from '../voiceConfigService';
import { supabase } from '@/integrations/supabase/client';
import { ttsTextReshaper, TTSMode } from '../ttsTextReshaper';

export class TTSStreamingService {
  private textBuffer: string = '';
  private isSynthesizing: boolean = false;
  private readonly MIN_CHUNK_SIZE = 50;
  private readonly MAX_CHUNK_SIZE = 200;
  private synthesisQueue: string[] = [];
  private isProcessingQueue: boolean = false;
  
  // Voice configuration
  private currentVoiceId: string = 'EXAVITQu4vr4xnSDxMaL'; // Sarah - Default fallback
  private contextSettings: TTSContextSettings = {
    id: 'default',
    context: 'general',
    stability: 0.50,
    similarity_boost: 0.75,
    style: 0.40,
    speed: 1.0,
    use_speaker_boost: true,
    tone_instruction: 'Speak warmly and naturally, like a supportive friend having a conversation',
    preview_text: null,
    description: null
  };

  constructor() {
    console.log('[TTS] 🎤 ========== TTS STREAMING SERVICE INITIALIZED ==========');
    console.log('[TTS] 📡 Subscribing to voice event bus...');
    
    // 🎯 FIX: Make sure we're listening to ai.chunk events
    voiceEventBus.on('ai.chunk', this.handleAIChunk.bind(this));
    voiceEventBus.on('tts.cancelled', this.handleCancellation.bind(this));
    
    console.log('[TTS] ✅ Event subscriptions complete');
    console.log('[TTS] 🎙️ Default voice ID:', this.currentVoiceId);
  }

  /**
   * Set voice ID (called once during initialization)
   */
  setVoiceId(voiceId: string): void {
    this.currentVoiceId = voiceId;
    console.log(`[TTS] 🎙️ Voice ID set: ${voiceId}`);
  }

  /**
   * Set context settings (called when context changes)
   */
  setContextSettings(settings: TTSContextSettings): void {
    this.contextSettings = settings;
    console.log(`[TTS] 🎚️ Context settings updated:`, {
      context: settings.context,
      speed: settings.speed,
      stability: settings.stability,
      style: settings.style,
      similarity_boost: settings.similarity_boost,
      use_speaker_boost: settings.use_speaker_boost,
      hasToneInstruction: !!settings.tone_instruction,
      tonePreview: settings.tone_instruction?.substring(0, 50)
    });
  }

  /**
   * Handle AI text chunk
   */
  private async handleAIChunk({
    text,
    isComplete,
  }: {
    text: string;
    isComplete: boolean;
  }): Promise<void> {
    console.log('[TTS] 📥 ========== RECEIVED AI CHUNK ==========');
    console.log('[TTS] 📥 Text length:', text.length);
    console.log('[TTS] 📥 Text preview:', text.substring(0, 100));
    console.log('[TTS] 📥 Is complete:', isComplete);
    console.log('[TTS] 📥 Current buffer size:', this.textBuffer.length);
    console.log('[TTS] 📥 Current voice ID:', this.currentVoiceId);

    this.textBuffer += text;

    const shouldSynthesize =
      this.textBuffer.length >= this.MIN_CHUNK_SIZE ||
      (isComplete && this.textBuffer.trim().length > 0);

    console.log('[TTS] 🤔 Should synthesize?', {
      shouldSynthesize,
      bufferSize: this.textBuffer.length,
      minChunkSize: this.MIN_CHUNK_SIZE,
      isComplete
    });

    if (shouldSynthesize) {
      console.log('[TTS] ✅ Triggering synthesis...');
      await this.synthesizeBuffer();
    }

    if (isComplete && this.textBuffer.trim().length > 0) {
      console.log('[TTS] 🏁 Completion detected, final synthesis...');
      await this.synthesizeBuffer();
    }
  }

  /**
   * Synthesize and play a complete text string immediately
   * Useful for welcome messages and alerts
   */
  async synthesizeAndPlay(text: string, userId: string): Promise<void> {
    console.log('[TTS] 🎬 synthesizeAndPlay called:', text.substring(0, 50));
    
    // Clear any existing buffer/queue
    this.textBuffer = '';
    this.synthesisQueue = [];
    
    // Process as a single chunk that is complete
    await this.handleAIChunk({
      text: text,
      isComplete: true
    });
  }

  /**
   * Map context to TTSMode for text reshaping
   */
  private mapContextToMode(context: string): TTSMode {
    switch (context) {
      case 'meditation':
      case 'sleep':
        return 'meditation';
      case 'coaching':
      case 'exercise':
        return 'coaching';
      case 'conversation':
      case 'general':
      default:
        return 'conversation';
    }
  }

  /**
   * Synthesize text buffer with text reshaping
   */
  private async synthesizeBuffer(): Promise<void> {
    if (this.isSynthesizing || !this.textBuffer.trim()) {
      console.log('[TTS] ⏭️ Skipping synthesis:', {
        isSynthesizing: this.isSynthesizing,
        hasText: !!this.textBuffer.trim()
      });
      return;
    }

    try {
      this.isSynthesizing = true;

      let textToSynthesize = this.textBuffer;
      
      if (textToSynthesize.length > this.MAX_CHUNK_SIZE) {
        const breakPoint = this.findBreakPoint(textToSynthesize, this.MAX_CHUNK_SIZE);
        textToSynthesize = textToSynthesize.substring(0, breakPoint);
        this.textBuffer = this.textBuffer.substring(breakPoint);
      } else {
        this.textBuffer = '';
      }

      if (!textToSynthesize.trim()) {
        return;
      }

      console.log('[TTS] 📝 Adding to synthesis queue:', {
        textLength: textToSynthesize.length,
        queueLength: this.synthesisQueue.length,
        textPreview: textToSynthesize.substring(0, 100)
      });

      this.synthesisQueue.push(textToSynthesize);

      if (!this.isProcessingQueue) {
        console.log('[TTS] 🚀 Starting queue processing...');
        await this.processQueue();
      }
    } finally {
      this.isSynthesizing = false;
    }
  }

  /**
   * Process synthesis queue with context-aware settings AND text reshaping
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.synthesisQueue.length === 0) {
      console.log('[TTS] ⏭️ Queue processing skipped:', {
        isProcessingQueue: this.isProcessingQueue,
        queueLength: this.synthesisQueue.length
      });
      return;
    }

    this.isProcessingQueue = true;
    console.log('[TTS] 🔄 Starting queue processing loop');

    while (this.synthesisQueue.length > 0) {
      const text = this.synthesisQueue.shift()!;

      try {
        console.log('[TTS] 🎤 ========== SYNTHESIZING WITH ELEVENLABS ==========');
        voiceEventBus.emit('tts.started');

        // 🎯 NEW: Determine mode from context
        const mode = this.mapContextToMode(this.contextSettings.context);
        console.log('[TTS] 🎨 Text reshaping mode:', mode);

        // 🎯 NEW: Reshape text based on mode
        const reshapeResult = ttsTextReshaper.reshape(text, { mode });
        console.log('[TTS] ✨ Text reshaped:', {
          originalLength: reshapeResult.originalLength,
          reshapedLength: reshapeResult.reshapedLength,
          transformations: reshapeResult.transformations,
          preview: reshapeResult.text.substring(0, 150) + '...'
        });

        let modifiedText = reshapeResult.text;

        // Prepend tone instruction if provided
        if (this.contextSettings.tone_instruction) {
          modifiedText = `[${this.contextSettings.tone_instruction}]\n${modifiedText}`;
          console.log('[TTS] 🎨 Applied tone instruction:', this.contextSettings.tone_instruction.substring(0, 50));
        }

        console.log('[TTS] 🎤 Voice ID:', this.currentVoiceId);
        console.log('[TTS] 🎤 Context:', this.contextSettings.context);
        console.log('[TTS] 🎤 Mode:', mode);
        console.log('[TTS] 🎤 Final text preview:', modifiedText.substring(0, 100) + (modifiedText.length > 100 ? '...' : ''));
        console.log('[TTS] 🎤 Settings:', {
          stability: this.contextSettings.stability,
          similarity_boost: this.contextSettings.similarity_boost,
          style: this.contextSettings.style,
          speed: this.contextSettings.speed,
          use_speaker_boost: this.contextSettings.use_speaker_boost
        });

        // Get auth token
        console.log('[TTS] 🔐 Getting auth session...');
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          throw new Error('No active session for TTS');
        }
        console.log('[TTS] ✅ Auth session obtained');

        console.log('[TTS] 📤 Calling /api/elevenlabs/tts...');
        console.log('[TTS] 📤 Request payload:', {
          textLength: modifiedText.length,
          voice_id: this.currentVoiceId,
          settings: {
            stability: this.contextSettings.stability,
            similarity_boost: this.contextSettings.similarity_boost,
            style: this.contextSettings.style,
            speed: this.contextSettings.speed,
            use_speaker_boost: this.contextSettings.use_speaker_boost
          }
        });

        const response = await fetch('/api/elevenlabs/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            text: modifiedText,
            voice_id: this.currentVoiceId,
            
            // Context-specific settings
            stability: this.contextSettings.stability,
            similarity_boost: this.contextSettings.similarity_boost,
            style: this.contextSettings.style,
            use_speaker_boost: this.contextSettings.use_speaker_boost,
            speed: this.contextSettings.speed
          }),
        });

        console.log('[TTS] 📥 Response received:', {
          status: response.status,
          statusText: response.statusText,
          ok: response.ok
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          console.error('[TTS] ❌ TTS API Error:', {
            status: response.status,
            statusText: response.statusText,
            errorData
          });
          throw new Error(`TTS synthesis failed: ${response.statusText} - ${JSON.stringify(errorData)}`);
        }

        const audioBuffer = await response.arrayBuffer();
        console.log('[TTS] ✅ Audio received:', {
          size: audioBuffer.byteLength,
          sizeKB: (audioBuffer.byteLength / 1024).toFixed(2)
        });

        console.log('[TTS] 📡 Emitting tts.chunk event...');
        voiceEventBus.emit('tts.chunk', audioBuffer);
        voiceEventBus.emit('tts.completed');
        
        console.log('[TTS] ✅ ========== SYNTHESIS COMPLETE ==========');
      } catch (error) {
        console.error('[TTS] ❌ ========== SYNTHESIS ERROR ==========');
        console.error('[TTS] ❌ Error details:', error);
        voiceEventBus.emit('tts.error', error as Error);
      }
    }

    this.isProcessingQueue = false;
    console.log('[TTS] ✅ Queue processing complete');
  }

  /**
   * Find sentence boundary for natural breaks
   */
  private findBreakPoint(text: string, maxLength: number): number {
    const sentenceEnd = /[.!?]\s/g;
    let lastMatch = 0;
    let match;

    while ((match = sentenceEnd.exec(text)) !== null) {
      if (match.index >= maxLength) {
        break;
      }
      lastMatch = match.index + match[0].length;
    }

    if (lastMatch === 0) {
      const wordEnd = text.lastIndexOf(' ', maxLength);
      return wordEnd > 0 ? wordEnd : maxLength;
    }

    return lastMatch;
  }

  /**
   * Handle cancellation
   */
  private handleCancellation(): void {
    console.log('[TTS] 🛑 Cancellation received');
    this.textBuffer = '';
    this.synthesisQueue = [];
    this.isSynthesizing = false;
    this.isProcessingQueue = false;
  }

  /**
   * Get current buffer size
   */
  getBufferSize(): number {
    return this.textBuffer.length;
  }

  /**
   * Get queue length
   */
  getQueueLength(): number {
    return this.synthesisQueue.length;
  }

  /**
   * Check if currently synthesizing
   */
  getIsSynthesizing(): boolean {
    return this.isSynthesizing || this.isProcessingQueue;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    console.log('[TTS] 🧹 Cleanup called');
    this.textBuffer = '';
    this.synthesisQueue = [];
    this.isSynthesizing = false;
    this.isProcessingQueue = false;
    voiceEventBus.off('ai.chunk', this.handleAIChunk.bind(this));
    voiceEventBus.off('tts.cancelled', this.handleCancellation.bind(this));
  }
}

export const ttsStreamingService = new TTSStreamingService();