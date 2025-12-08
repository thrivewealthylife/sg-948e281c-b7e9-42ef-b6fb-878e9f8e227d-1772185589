/**
 * AI Response Service
 * Streams AI responses from OpenAI with intelligent chunking
 * Handles Server-Sent Events (SSE) parsing for robust streaming
 */

import { voiceEventBus } from '../voiceEventBus';

export class AIResponseService {
  private isProcessing: boolean = false;
  private conversationHistory: Array<{ role: string; content: string }> = [];
  private abortController: AbortController | null = null;
  private emotionContext: string = '';
  private languageContext: string = '';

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
      let pendingBuffer = ''; // For incomplete SSE chunks
      let textBuffer = ''; // For accumulating text for sentence detection

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          // Process any remaining text in buffer
          if (textBuffer.trim()) {
            voiceEventBus.emit('ai.chunk', { text: textBuffer, isComplete: false });
          }
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        // Append to pending buffer and split by double newline (standard SSE delimiter)
        const events = (pendingBuffer + chunk).split('\n\n');
        // The last element is potentially incomplete, keep it in buffer
        pendingBuffer = events.pop() || '';

        for (const event of events) {
          if (event.startsWith('data: ')) {
            const data = event.slice(6); // Remove 'data: ' prefix
            
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              // Support both standard OpenAI format and our simplified API format
              const content = parsed.content || parsed.choices?.[0]?.delta?.content || '';
              
              if (content) {
                textBuffer += content;
                fullText += content;

                // Check for sentence boundaries
                const sentences = this.extractSentences(textBuffer);
                
                // Emit all complete sentences
                for (let i = 0; i < sentences.length - 1; i++) {
                  voiceEventBus.emit('ai.chunk', { text: sentences[i], isComplete: false });
                }

                // Keep the last (potentially incomplete) sentence in buffer
                // If we only have one part and it's not a complete sentence, it stays in buffer
                if (sentences.length > 0) {
                   textBuffer = sentences[sentences.length - 1];
                }
              }
            } catch (e) {
              console.warn('Failed to parse SSE event:', data);
            }
          }
        }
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
   * Returns array of sentence segments
   */
  private extractSentences(text: string): string[] {
    // Split by sentence-ending punctuation followed by space or end of string
    // We include the punctuation in the split result
    const regex = /([.!?]+(?:\s+|$))/g;
    
    // This splitting is tricky. Let's do a simpler accumulation approach.
    // We want to return [sentence1, sentence2, ..., incomplete_sentence]
    
    const sentences: string[] = [];
    let currentPos = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const endPos = match.index + match[0].length;
      const sentence = text.substring(currentPos, endPos);
      sentences.push(sentence);
      currentPos = endPos;
    }

    // Add the remaining text (incomplete sentence)
    if (currentPos < text.length) {
      sentences.push(text.substring(currentPos));
    } else if (sentences.length === 0 && text.length > 0) {
      // If no punctuation found at all, entire text is one incomplete sentence
      sentences.push(text);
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
   * Set emotion-aware context enhancement
   */
  setEmotionContext(context: string): void {
    this.emotionContext = context;
  }

  /**
   * Set language-aware context enhancement
   */
  setLanguageContext(context: string): void {
    this.languageContext = context;
  }

  /**
   * Add system message (for context)
   */
  setSystemContext(context: string): void {
    // Remove old system message if exists
    this.conversationHistory = this.conversationHistory.filter(
      (msg) => msg.role !== 'system'
    );

    // Combine base context with emotion and language enhancements
    const enhancedContext = [
      context,
      this.emotionContext,
      this.languageContext,
    ]
      .filter(Boolean)
      .join('\n\n');

    // Add new system message at the beginning
    this.conversationHistory.unshift({
      role: 'system',
      content: enhancedContext,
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