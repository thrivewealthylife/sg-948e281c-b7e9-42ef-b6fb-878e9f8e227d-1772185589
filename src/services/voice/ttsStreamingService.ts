/**
 * TTS Streaming Service - Improved Architecture
 * 
 * NEW APPROACH:
 * - Voice ID set once during initialization
 * - Context settings (tone/speed) updated dynamically
 * - Same voice, different speaking style based on context
 * - SSML-like pause injection for meditation
 */

import { voiceEventBus } from '../voiceEventBus';
import type { TTSContextSettings } from '../voiceConfigService';
import { supabase } from '@/integrations/supabase/client';

export class TTSStreamingService {
  private textBuffer: string = '';
  private isSynthesizing: boolean = false;
  private readonly MIN_CHUNK_SIZE = 50;
  private readonly MAX_CHUNK_SIZE = 200;
  private synthesisQueue: string[] = [];
  private isProcessingQueue: boolean = false;
  
  // Voice configuration
  private currentVoiceId: string = 'Atp5cNFg1Wj5gyKD7HWV'; // Sarah (English Female) - Updated fallback
  private contextSettings: TTSContextSettings = {
    id: 'default',
    context: 'general',
    stability: 0.50,          // REDUCED: More natural variation
    similarity_boost: 0.75,   // REDUCED: More natural flow
    style: 0.40,              // INCREASED: More expressive (less robotic)
    speed: 1.0,
    use_speaker_boost: true,
    tone_instruction: 'Speak warmly and naturally, like a supportive friend having a conversation',
    preview_text: null,
    description: null
  };

  constructor() {
    console.log('[TTS] 🎤 ========== TTS STREAMING SERVICE INITIALIZED ==========');
    console.log('[TTS] 📡 Subscribing to voice event bus...');
    voiceEventBus.on('ai.chunk', this.handleAIChunk.bind(this));
    voiceEventBus.on('tts.cancelled', this.handleCancellation.bind(this));
    console.log('[TTS] ✅ Event subscriptions complete');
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
    console.log('[TTS] 📥 Received AI chunk:', {
      textLength: text.length,
      textPreview: text.substring(0, 50),
      isComplete,
      currentBufferSize: this.textBuffer.length
    });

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
   * Inject pauses for meditation context (SSML-like)
   */
  private injectPauses(text: string, context: string): string {
    if (context !== 'meditation') {
      return text;
    }

    // Add ellipses for natural pauses in meditation
    // Replace periods with longer pauses
    let modified = text
      .replace(/\.\s+/g, '... ') // Period → ellipsis for gentle pause
      .replace(/,\s+/g, ', ... ') // Comma → slight pause
      .replace(/\?\s+/g, '?... '); // Question → pause

    // Add breathing cues
    if (modified.toLowerCase().includes('breath')) {
      modified = modified.replace(/breath/gi, 'breath... ');
    }

    return modified;
  }

  /**
   * Synthesize text buffer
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
   * Process synthesis queue with context-aware settings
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

        // Apply tone instruction AND pause injection
        let modifiedText = this.injectPauses(text, this.contextSettings.context);
        
        // Prepend tone instruction if provided
        if (this.contextSettings.tone_instruction) {
          modifiedText = `[${this.contextSettings.tone_instruction}]\n${modifiedText}`;
          console.log('[TTS] 🎨 Applied tone instruction:', this.contextSettings.tone_instruction.substring(0, 50));
        }

        console.log('[TTS] 🎤 Voice ID:', this.currentVoiceId);
        console.log('[TTS] 🎤 Context:', this.contextSettings.context);
        console.log('[TTS] 🎤 Original text:', text.substring(0, 100) + (text.length > 100 ? '...' : ''));
        console.log('[TTS] 🎤 Modified text:', modifiedText.substring(0, 100) + (modifiedText.length > 100 ? '...' : ''));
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