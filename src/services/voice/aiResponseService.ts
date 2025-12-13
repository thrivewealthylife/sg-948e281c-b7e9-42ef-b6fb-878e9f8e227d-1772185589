/**
 * AI Response Service
 * Delegates to UnifiedAIBrain for intelligent, context-aware responses
 * Streams responses for TTS integration
 * Only activates in full-conversation mode
 */

import { voiceEventBus } from '../voiceEventBus';
import { unifiedAIBrain } from '@/services/unifiedAIBrain';
import type { SupportedLanguage } from './languageDetectionService';

export class AIResponseService {
  private isProcessing: boolean = false;
  private userId: string = '';
  private currentLanguage: SupportedLanguage = 'en';
  private abortController: AbortController | null = null;
  private isEnabled: boolean = false;
  private currentMode: 'idle' | 'full-conversation' | 'transcription-only' = 'idle';

  constructor() {
    voiceEventBus.on('transcription.completed', this.handleTranscription.bind(this));
    voiceEventBus.on('ai.interrupted', this.handleInterruption.bind(this));
    voiceEventBus.on('state.changed', this.handleStateChange.bind(this));
    voiceEventBus.on('language.changed', this.handleLanguageChange.bind(this));
    
    voiceEventBus.on('conversation.started', () => {
      console.log('[AI Voice] ✅ ENABLED - Conversation started');
      this.isEnabled = true;
      this.currentMode = 'full-conversation';
    });
    
    voiceEventBus.on('conversation.stopped', () => {
      console.log('[AI Voice] ❌ DISABLED - Conversation stopped');
      this.isEnabled = false;
      this.currentMode = 'idle';
    });
    
    voiceEventBus.on('conversation.ended', () => {
      console.log('[AI Voice] ❌ DISABLED - Conversation ended');
      this.isEnabled = false;
      this.currentMode = 'idle';
    });
  }

  private handleStateChange({ from, to }: { from: string; to: string }): void {
    console.log('[AI Voice] 🔄 State changed:', { from, to });
    
    if (to === 'transcription-only') {
      console.log('[AI Voice] ❌ Disabled for transcription-only mode');
      this.currentMode = 'transcription-only';
      this.isEnabled = false;
    } else if (to === 'full-conversation') {
      console.log('[AI Voice] ✅ Enabled for full-conversation mode');
      this.currentMode = 'full-conversation';
      this.isEnabled = true;
    } else if (to === 'idle') {
      console.log('[AI Voice] ⏸️ Idle - staying disabled');
      this.currentMode = 'idle';
      this.isEnabled = false;
    }
  }

  private handleLanguageChange({ language }: { language: string }): void {
    this.currentLanguage = language as SupportedLanguage;
    console.log('[AI Voice] 🌍 Language changed to:', language);
  }

  setUserId(userId: string): void {
    this.userId = userId;
    console.log('[AI Voice] User ID set:', userId);
  }

  setLanguage(language: SupportedLanguage): void {
    this.currentLanguage = language;
    console.log('[AI Voice] 🌍 Language set to:', language);
  }

  private async handleTranscription(event: any): Promise<void> {
    const { text, language, context } = event;
    console.log('[AI Voice] 📝 ========== TRANSCRIPTION RECEIVED ==========');
    console.log('[AI Voice] 📝 Text:', text);
    console.log('[AI Voice] 🌍 Language:', language);
    console.log('[AI Voice] 🔍 Current state BEFORE GATE:', {
      isEnabled: this.isEnabled,
      isProcessing: this.isProcessing,
      hasUserId: !!this.userId,
      mode: this.currentMode,
      context
    });

    if (language) {
      this.currentLanguage = language as SupportedLanguage;
      console.log('[AI Voice] 🌍 Language updated:', language);
    }

    // HARD BLOCKS: these are genuine invalid states
    if (!this.userId) {
      console.error('[AI Voice] ❌ BLOCKED: No user ID set');
      return;
    }

    if (!text || text.trim().length === 0) {
      console.log('[AI Voice] ⏭️ BLOCKED: Empty transcription');
      return;
    }

    if (text.trim().length < 3) {
      console.log('[AI Voice] ⏭️ BLOCKED: Transcription too short (likely noise)');
      return;
    }

    if (this.isProcessing) {
      console.warn('[AI Voice] ⏭️ BLOCKED: Already processing another request');
      return;
    }

    console.log('[AI Voice] 🔍 Mode check:', {
      currentMode: this.currentMode,
      isEnabled: this.isEnabled
    });

    if (this.currentMode !== 'full-conversation') {
      console.log('[AI Voice] ⏭️ BLOCKED BY MODE:', {
        mode: this.currentMode,
        reason: 'Not in full-conversation mode'
      });
      return;
    }

    if (!this.isEnabled) {
      console.log('[AI Voice] ⚠️ isEnabled is false but currentMode is full-conversation - OVERRIDING');
      this.isEnabled = true;
    }

    console.log('[AI Voice] ✅ ALL CHECKS PASSED - PROCESSING MESSAGE');
    console.log('[AI Voice] 🤖 Starting AI brain processing...');

    try {
      this.isProcessing = true;
      this.abortController = new AbortController();

      voiceEventBus.emit('ai.thinking');

      let streamedText = '';
      let chunkCount = 0;
      
      console.log('[AI Voice] 🌊 Calling unifiedAIBrain.processMessage with streaming...');
      
      const response = await unifiedAIBrain.processMessage(
        text,
        this.userId,
        {
          useStreaming: true,
          language: this.currentLanguage,
          onChunk: (chunk: string) => {
            chunkCount++;
            streamedText += chunk;
            
            // 🎯 FIX: Emit chunk with BOTH parameters for TTS
            console.log(`[AI Voice] 📤 Emitting ai.chunk #${chunkCount}:`, chunk.substring(0, 30));
            voiceEventBus.emit('ai.chunk', { text: chunk, isComplete: false });
          }
        }
      );

      console.log('[AI Voice] ✅ Streaming complete, total chunks:', chunkCount);

      // Fallback: if streaming produced nothing, use non-streaming response
      if (!streamedText && response.message) {
        console.log('[AI Voice] ⚠️ No streamed text, using fallback response');
        streamedText = response.message;
        voiceEventBus.emit('ai.chunk', { text: streamedText, isComplete: false });
      }

      // 🎯 FIX: Emit final completion chunk for TTS
      console.log('[AI Voice] 🏁 Emitting final ai.chunk (isComplete: true)');
      voiceEventBus.emit('ai.chunk', { text: '', isComplete: true });
      
      console.log('[AI Voice] ✅ Emitting ai.completed with full text');
      voiceEventBus.emit('ai.completed', { fullText: streamedText || response.message });

      console.log('[AI Voice] ✅ Response complete');
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        console.log('[AI Voice] ⚠️ Request aborted');
      } else {
        console.error('[AI Voice] ❌ Error:', error);
        voiceEventBus.emit('ai.error', error as Error);
      }
    } finally {
      this.isProcessing = false;
      this.abortController = null;
      console.log('[AI Voice] 🏁 Processing complete, ready for next input');
    }
  }

  private handleInterruption(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.isProcessing = false;
  }

  getIsProcessing(): boolean {
    return this.isProcessing;
  }

  cleanup(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
    this.isProcessing = false;
    this.isEnabled = false;
  }
}

export const aiResponseService = new AIResponseService();
