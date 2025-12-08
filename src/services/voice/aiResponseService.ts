/**
 * AI Response Service
 * Streams AI responses from OpenAI with intelligent chunking
 */

import { voiceEventBus } from '../voiceEventBus';

export class AIResponseService {
  private isProcessing: boolean = false;
  private conversationHistory: Array<{ role: string; content: string }> = [];
  private abortController: AbortController | null = null;

  constructor() {
    // Listen for transcription completion
    voiceEventBus.on('transcription.completed', this.handleTranscription.bind(this));
    
    // Listen for interruptions
    voiceEventBus.on('ai.interrupted', this.handleInterruption.bind(this));
  }

  /**
   * Handle transcription result
   */
  private async handleTranscription({ text }: { text: string }): Promise<void> {
    if (this.isProcessing) {
      console.warn('[AI] Already processing, ignoring new transcription');
      return;
    }

    try {
      this.isProcessing = true;
      this.abortController = new AbortController();

      // Add user message to history
      this.conversationHistory.push({
        role: 'user',
        content: text,
      });

      voiceEventBus.emit('ai.thinking');

      // Stream AI response
      const response = await fetch('/api/openai/chat-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: this.conversationHistory,
          stream: true,
        }),
        signal: this.abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`AI request failed: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response stream available');
      }

      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          // Send any remaining buffer
          if (buffer.trim()) {
            voiceEventBus.emit('ai.chunk', { text: buffer, isComplete: false });
          }
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;

        // Emit chunks at sentence boundaries for better TTS
        const sentences = this.extractSentences(buffer);
        
        for (let i = 0; i < sentences.length - 1; i++) {
          voiceEventBus.emit('ai.chunk', { text: sentences[i], isComplete: false });
          fullText += sentences[i];
        }

        // Keep the last incomplete sentence in buffer
        buffer = sentences[sentences.length - 1];
      }

      // Add assistant response to history
      this.conversationHistory.push({
        role: 'assistant',
        content: fullText,
      });

      voiceEventBus.emit('ai.chunk', { text: '', isComplete: true });
      voiceEventBus.emit('ai.completed', { fullText });
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        console.log('[AI] Request aborted');
      } else {
        console.error('[AI] Error:', error);
        voiceEventBus.emit('ai.error', error as Error);
      }
    } finally {
      this.isProcessing = false;
      this.abortController = null;
    }
  }

  /**
   * Extract complete sentences from text buffer
   */
  private extractSentences(text: string): string[] {
    // Split by sentence-ending punctuation
    const regex = /[.!?]+\s+/g;
    const parts = text.split(regex);
    
    if (parts.length === 1) {
      // No complete sentences yet
      return [text];
    }

    // Reconstruct sentences with their punctuation
    const sentences: string[] = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const sentence = text.substring(lastIndex, match.index + match[0].length);
      sentences.push(sentence);
      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      sentences.push(text.substring(lastIndex));
    }

    return sentences;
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
   * Get conversation history
   */
  getConversationHistory(): Array<{ role: string; content: string }> {
    return [...this.conversationHistory];
  }

  /**
   * Clear conversation history
   */
  clearHistory(): void {
    this.conversationHistory = [];
  }

  /**
   * Add system message (for context)
   */
  setSystemContext(context: string): void {
    // Remove old system message if exists
    this.conversationHistory = this.conversationHistory.filter(
      (msg) => msg.role !== 'system'
    );

    // Add new system message at the beginning
    this.conversationHistory.unshift({
      role: 'system',
      content: context,
    });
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
    voiceEventBus.off('transcription.completed', this.handleTranscription.bind(this));
    voiceEventBus.off('ai.interrupted', this.handleInterruption.bind(this));
  }
}