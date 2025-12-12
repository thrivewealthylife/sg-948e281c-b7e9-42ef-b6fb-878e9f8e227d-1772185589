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
  private isInWelcomePhase: boolean = false;

  constructor() {
    voiceEventBus.on('transcription.completed', this.handleTranscription.bind(this));
    voiceEventBus.on('ai.interrupted', this.handleInterruption.bind(this));
    voiceEventBus.on('state.changed', this.handleStateChange.bind(this));
    voiceEventBus.on('language.changed', this.handleLanguageChange.bind(this));
    
    voiceEventBus.on('conversation.started', () => {
      console.log('[AI Voice] ✅ Enabled for full conversation');
      this.isEnabled = true;
    });
    
    voiceEventBus.on('conversation.ended', () => {
      console.log('[AI Voice] ❌ Disabled - conversation ended');
      this.isEnabled = false;
      this.isInWelcomePhase = false;
    });
    
    voiceEventBus.on('welcome.started', () => {
      console.log('[AI Voice] 🎤 Welcome phase started - blocking AI responses');
      this.isInWelcomePhase = true;
    });
    
    voiceEventBus.on('welcome.ended', () => {
      console.log('[AI Voice] ✅ Welcome phase ended - AI responses now allowed');
      this.isInWelcomePhase = false;
      // 🎯 FIX: Log current state for debugging
      console.log('[AI Voice] 🔍 Current state:', {
        isEnabled: this.isEnabled,
        isInWelcomePhase: this.isInWelcomePhase,
        isProcessing: this.isProcessing
      });
    });
  }

  private handleStateChange({ from, to }: { from: string; to: string }): void {
    if (to === 'transcription-only') {
      console.log('[AI Voice] ❌ Disabled for transcription-only mode');
      this.isEnabled = false;
    } else if (from === 'transcription-only' && to === 'idle') {
      console.log('[AI Voice] ⏸️ Idle - staying disabled');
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
    const { text, language } = event;
    console.log('[AI Voice] 📝 ========== TRANSCRIPTION RECEIVED ==========');
    console.log('[AI Voice] 📝 Text:', text);
    console.log('[AI Voice] 🌍 Language:', language);
    console.log('[AI Voice] 🔍 Current state:', {
      isEnabled: this.isEnabled,
      isInWelcomePhase: this.isInWelcomePhase,
      isProcessing: this.isProcessing,
      hasUserId: !!this.userId
    });

    if (language) {
      this.currentLanguage = language as SupportedLanguage;
      console.log('[AI Voice] 🌍 Language updated:', language);
    }

    // 🎯 FIX: Check welcome phase FIRST (most important)
    if (this.isInWelcomePhase) {
      console.log('[AI Voice] ⏭️ BLOCKED: Welcome phase active - ignoring input');
      return;
    }

    // 🎯 FIX: Then check if enabled
    if (!this.isEnabled) {
      console.log('[AI Voice] ⏭️ BLOCKED: Not enabled (conversation not started)');
      return;
    }

    // 🎯 FIX: Then check if already processing
    if (this.isProcessing) {
      console.warn('[AI Voice] ⏭️ BLOCKED: Already processing another request');
      return;
    }

    // 🎯 FIX: Then check user ID
    if (!this.userId) {
      console.error('[AI Voice] ❌ BLOCKED: No user ID set');
      return;
    }

    // 🎯 FIX: Then validate text
    if (!text || text.trim().length === 0) {
      console.log('[AI Voice] ⏭️ BLOCKED: Empty transcription');
      return;
    }

    if (text.trim().length < 3) {
      console.log('[AI Voice] ⏭️ BLOCKED: Transcription too short (likely noise)');
      return;
    }

    // 🎯 ALL CHECKS PASSED - PROCESS THE MESSAGE
    console.log('[AI Voice] ✅ ALL CHECKS PASSED - PROCESSING MESSAGE');

    try {
      this.isProcessing = true;
      this.abortController = new AbortController();

      console.log('[AI Voice] 🤖 Generating AI response...');
      voiceEventBus.emit('ai.thinking');

      const response = await unifiedAIBrain.processMessage(
        text,
        this.userId,
        {
          useStreaming: true,
          language: this.currentLanguage,
          onChunk: (chunk: string) => {
            voiceEventBus.emit('ai.chunk', { text: chunk, isComplete: false });
          }
        }
      );

      voiceEventBus.emit('ai.chunk', { text: '', isComplete: true });
      voiceEventBus.emit('ai.completed', { fullText: response.message });

      // 🎯 FIX: Always check for UI actions
      if (response.uiAction) {
        console.log('[AI Voice] 🎨 ========== UI ACTION DETECTED ==========');
        console.log('[AI Voice] 🎨 Type:', response.uiAction.type);
        console.log('[AI Voice] 🎨 Payload:', JSON.stringify(response.uiAction.payload, null, 2));
        
        voiceEventBus.emit('ai.metadata', {
          uiAction: response.uiAction,
          metadata: {
            action: response.uiAction.type,
            payload: response.uiAction.payload
          }
        });
        
        console.log('[AI Voice] ✅ UI action emitted successfully');
      }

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
    voiceEventBus.off('transcription.completed', this.handleTranscription.bind(this));
    voiceEventBus.off('ai.interrupted', this.handleInterruption.bind(this));
    voiceEventBus.off('state.changed', this.handleStateChange.bind(this));
    voiceEventBus.off('language.changed', this.handleLanguageChange.bind(this));
  }
}