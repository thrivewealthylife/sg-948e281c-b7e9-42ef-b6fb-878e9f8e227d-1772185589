/**
 * AI Response Service
 * Delegates to AgentChatService for intelligent, context-aware responses
 * Streams responses for TTS integration
 * Only activates in full-conversation mode
 */

import { voiceEventBus } from '../voiceEventBus';
import { supabase } from '@/integrations/supabase/client';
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
      
      console.log('[AI Voice] 🌊 Calling /api/agent/chat stream...');
      
      // Get session token for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('No active session found');
      }

      // Call streaming API
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          message: text,
          metadata: {
            source: 'voice_mode',
            language: this.currentLanguage
          }
        }),
        signal: this.abortController.signal
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('No response body from API');
      }

      // Read the stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          chunkCount++;
          streamedText += chunk;
          
          // 🎯 FIX: Emit chunk with BOTH parameters for TTS
          console.log(`[AI Voice] 📤 Emitting ai.chunk #${chunkCount}:`, chunk.substring(0, 30));
          voiceEventBus.emit('ai.chunk', { text: chunk, isComplete: false });
        }
      }

      console.log('[AI Voice] ✅ Streaming complete, total chunks:', chunkCount);

      // 🎯 FIX: Emit final completion chunk for TTS
      console.log('[AI Voice] 🏁 Emitting final ai.chunk (isComplete: true)');
      voiceEventBus.emit('ai.chunk', { text: '', isComplete: true });
      
      console.log('[AI Voice] ✅ Emitting ai.completed with full text');
      voiceEventBus.emit('ai.completed', { fullText: streamedText });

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

  /**
   * Generate AI response for a given prompt (used for welcome messages)
   * Streams the response and emits events for TTS
   */
  async generateResponse(
    prompt: string, 
    userId: string, 
    threadId: string | null
  ): Promise<{ text: string; threadId: string | null }> {
    console.log('[AI Voice] 🎤 Generating response for prompt:', prompt.substring(0, 50));
    
    if (!userId && !this.userId) {
      throw new Error('User ID not set');
    }

    const targetUserId = userId || this.userId;

    try {
      this.isProcessing = true;
      this.abortController = new AbortController();

      voiceEventBus.emit('ai.thinking');

      let streamedText = '';
      let chunkCount = 0;
      
      console.log('[AI Voice] 🌊 Calling /api/agent/chat stream for welcome message...');
      
      // Get session token for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('No active session found');
      }

      // Call streaming API
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          message: prompt,
          metadata: {
            source: 'voice_mode',
            language: this.currentLanguage,
            isWelcome: true,
            threadId: threadId // Pass threadId if available
          }
        }),
        signal: this.abortController.signal
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('No response body from API');
      }

      // Read the stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      // We need to capture the thread ID from the response headers if possible, 
      // or assume the API handles it. The streaming endpoint might not return metadata easily 
      // in the body until the end. For now, we'll return the text.
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          chunkCount++;
          streamedText += chunk;
          
          // Emit chunk for TTS
          // console.log(`[AI Voice] 📤 Emitting ai.chunk #${chunkCount}:`, chunk.substring(0, 30));
          voiceEventBus.emit('ai.chunk', { text: chunk, isComplete: false });
        }
      }

      console.log('[AI Voice] ✅ Welcome message generation complete, total chunks:', chunkCount);

      // Emit final completion chunk for TTS
      console.log('[AI Voice] 🏁 Emitting final ai.chunk (isComplete: true)');
      voiceEventBus.emit('ai.chunk', { text: '', isComplete: true });
      
      console.log('[AI Voice] ✅ Emitting ai.completed with full text');
      voiceEventBus.emit('ai.completed', { fullText: streamedText });

      return { 
        text: streamedText,
        threadId: threadId // Return the threadId we used
      };
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        console.log('[AI Voice] ⚠️ Welcome message generation aborted');
      } else {
        console.error('[AI Voice] ❌ Error generating welcome message:', error);
        voiceEventBus.emit('ai.error', error as Error);
      }
      throw error;
    } finally {
      this.isProcessing = false;
      this.abortController = null;
    }
  }
}

export const aiResponseService = new AIResponseService();
