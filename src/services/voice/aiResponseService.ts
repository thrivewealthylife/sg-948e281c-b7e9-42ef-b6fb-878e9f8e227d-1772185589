/**
 * AI Response Service
 * Delegates to UnifiedAIBrain for intelligent, context-aware responses
 * Streams responses for TTS integration
 * Only activates in full-conversation mode
 */

import { voiceEventBus } from '../voiceEventBus';
import { unifiedAIBrain } from '../unifiedAIBrain';
import type { SupportedLanguage } from './languageDetectionService';

export class AIResponseService {
  private isProcessing: boolean = false;
  private userId: string = '';
  private currentLanguage: SupportedLanguage = 'en'; // 🎯 NEW: Track language
  private abortController: AbortController | null = null;
  private isEnabled: boolean = false; // Default to false, only enable for full conversation
  private isInWelcomePhase: boolean = false; // 🎯 NEW: Block during welcome

  constructor() {
    // Listen for transcription completion
    voiceEventBus.on('transcription.completed', this.handleTranscription.bind(this));
    
    // Listen for interruptions
    voiceEventBus.on('ai.interrupted', this.handleInterruption.bind(this));
    
    // Listen for mode changes
    voiceEventBus.on('state.changed', this.handleStateChange.bind(this));
    
    // 🎯 NEW: Listen for language changes
    voiceEventBus.on('language.changed', this.handleLanguageChange.bind(this));
    
    // Listen for conversation mode changes
    voiceEventBus.on('conversation.started', () => {
      console.log('[AI Voice] ✅ Enabled for full conversation');
      this.isEnabled = true;
    });
    
    voiceEventBus.on('conversation.ended', () => {
      console.log('[AI Voice] ❌ Disabled - conversation ended');
      this.isEnabled = false;
      this.isInWelcomePhase = false;
    });
    
    // 🎯 NEW: Listen for welcome phase
    voiceEventBus.on('welcome.started', () => {
      console.log('[AI Voice] 🎤 Welcome phase started - blocking AI responses');
      this.isInWelcomePhase = true;
    });
    
    voiceEventBus.on('welcome.ended', () => {
      console.log('[AI Voice] ✅ Welcome phase ended - AI responses now allowed');
      this.isInWelcomePhase = false;
    });
  }

  /**
   * Handle state changes to enable/disable AI responses based on mode
   */
  private handleStateChange({ from, to }: { from: string; to: string }): void {
    if (to === 'transcription-only') {
      console.log('[AI Voice] ❌ Disabled for transcription-only mode');
      this.isEnabled = false;
    } else if (from === 'transcription-only' && to === 'idle') {
      console.log('[AI Voice] ⏸️ Idle - staying disabled');
      this.isEnabled = false;
    }
  }

  /**
   * 🎯 NEW: Handle language changes
   */
  private handleLanguageChange({ language }: { language: string }): void {
    this.currentLanguage = language as SupportedLanguage;
    console.log('[AI Voice] 🌍 Language changed to:', language);
  }

  /**
   * Set user ID for AI context
   */
  setUserId(userId: string): void {
    this.userId = userId;
    console.log('[AI Voice] User ID set:', userId);
  }

  /**
   * 🎯 NEW: Set language for AI responses
   */
  setLanguage(language: SupportedLanguage): void {
    this.currentLanguage = language;
    console.log('[AI Voice] 🌍 Language set to:', language);
  }

  /**
   * Handle transcription result - delegate to UnifiedAIBrain
   */
  private async handleTranscription(event: any): Promise<void> {
    const { text, language } = event;
    console.log('[AI Voice] 📝 Received transcription:', { text, language });

    // 🎯 NEW: Update language if detected from transcription
    if (language) {
      this.currentLanguage = language as SupportedLanguage;
      console.log('[AI Voice] 🌍 Language detected from transcription:', language);
    }

    // Block if in welcome phase
    if (this.isInWelcomePhase) {
      console.log('[AI Voice] ⏭️ Skipping AI response - welcome phase active');
      return;
    }

    // Skip if not enabled
    if (!this.isEnabled) {
      console.log('[AI Voice] ⏭️ Skipping AI response - not enabled (conversation not started)');
      return;
    }

    if (this.isProcessing) {
      console.warn('[AI Voice] ⏭️ Already processing, ignoring new transcription');
      return;
    }

    if (!this.userId) {
      console.error('[AI Voice] ❌ No user ID set - cannot process transcription');
      return;
    }

    if (!text || text.trim().length === 0) {
      console.log('[AI Voice] ⏭️ Empty transcription, skipping');
      return;
    }

    // 🎯 NEW: Extra validation - ignore very short transcriptions during startup
    if (text.trim().length < 3) {
      console.log('[AI Voice] ⏭️ Transcription too short, likely noise/silence');
      return;
    }

    try {
      this.isProcessing = true;
      this.abortController = new AbortController();

      console.log('[AI Voice] 🤖 ========== GENERATING AI RESPONSE ==========');
      console.log('[AI Voice] 📝 User said:', text);
      console.log('[AI Voice] 🌍 Using language:', this.currentLanguage);
      
      voiceEventBus.emit('ai.thinking');

      // 🎯 FIXED: Pass language to AI Brain
      const response = await unifiedAIBrain.processMessage(
        text,
        this.userId,
        {
          useStreaming: true,
          language: this.currentLanguage, // 🎯 NEW: Pass language!
          onChunk: (chunk) => {
            // Send chunks to TTS
            voiceEventBus.emit('ai.chunk', { text: chunk, isComplete: false });
          }
        }
      );

      // Signal completion
      voiceEventBus.emit('ai.chunk', { text: '', isComplete: true });
      voiceEventBus.emit('ai.completed', { fullText: response.message });

      // 🎯 CRITICAL: Emit UI action as metadata if present
      if (response.uiAction) {
        console.log('[AI Voice] 🎨 ========== EMITTING UI ACTION ==========');
        console.log('[AI Voice] 🎨 Action type:', response.uiAction.type);
        console.log('[AI Voice] 🎨 Payload:', response.uiAction.payload);
        
        voiceEventBus.emit('ai.metadata', {
          uiAction: response.uiAction,
          metadata: {
            action: response.uiAction.type,
            payload: response.uiAction.payload
          }
        });
        
        console.log('[AI Voice] ✅ UI action emitted successfully');
      } else {
        console.log('[AI Voice] ℹ️ No UI action in response');
      }

      console.log('[AI Voice] ✅ Response complete:', response.message.substring(0, 50) + '...');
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
    }
  }

  /**
   * Handle interruption (user speaks while AI is responding)
   */
  private handleInterruption(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.isProcessing = false;
  }

  /**
   * Check if currently processing
   */
  getIsProcessing(): boolean {
    return this.isProcessing;
  }

  /**
   * Cleanup resources
   */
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