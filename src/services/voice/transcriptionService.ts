/**
 * Transcription Service
 * Converts audio to text using OpenAI Whisper
 */

import { voiceEventBus } from '../voiceEventBus';

export interface TranscriptionContext {
  text: string;
  language: string;
  utteranceType: 'command' | 'question' | 'conversation';
  wordCount: number;
  confidence: 'high' | 'medium' | 'low';
  isLikelyComplete: boolean;
}

export class TranscriptionService {
  private isProcessing: boolean = false;
  private currentLanguage: string = 'en'; // 🎯 NEW: Track current language

  // 🎯 NEW: Command keywords for smart detection
  private commandKeywords = [
    'start', 'stop', 'pause', 'resume', 'continue', 'repeat',
    'help', 'cancel', 'yes', 'no', 'okay', 'thanks', 'thank you'
  ];

  constructor() {
    // Listen for captured audio
    // @ts-ignore - Event bus types are strict but runtime works
    voiceEventBus.on('audio.captured', this.handleAudioCaptured.bind(this));
    
    // 🎯 NEW: Listen for language changes
    voiceEventBus.on('language.changed', this.handleLanguageChange.bind(this));
  }

  /**
   * 🎯 NEW: Handle language change events
   */
  private handleLanguageChange(data: { language: string }): void {
    console.log('[Transcription] 🌍 Language changed to:', data.language);
    this.currentLanguage = data.language;
  }

  /**
   * 🎯 NEW: Set language manually
   */
  setLanguage(language: string): void {
    console.log('[Transcription] 🌍 Setting language to:', language);
    this.currentLanguage = language;
  }

  /**
   * Handle captured audio buffer
   */
  private async handleAudioCaptured(data: { buffer: ArrayBuffer; mimeType: string } | ArrayBuffer, legacyMimeType?: string): Promise<void> {
    // Handle both new object format and legacy separate arguments (for robustness)
    let audioBuffer: ArrayBuffer;
    let mimeType: string = 'audio/webm';

    if (data && 'buffer' in (data as any) && 'mimeType' in (data as any)) {
      // New format
      const payload = data as { buffer: ArrayBuffer; mimeType: string };
      audioBuffer = payload.buffer;
      mimeType = payload.mimeType;
    } else {
      // Legacy format or direct call
      audioBuffer = data as ArrayBuffer;
      if (legacyMimeType) mimeType = legacyMimeType;
    }

    if (this.isProcessing) {
      console.warn('[Transcription] Already processing audio, ignoring new capture');
      return;
    }

    // Validate audio buffer size
    if (audioBuffer.byteLength < 1024) {
      console.warn('[Transcription] Audio buffer too small, skipping transcription');
      return;
    }

    try {
      this.isProcessing = true;
      voiceEventBus.emit('transcription.started');

      // ✅ Use the MIME type from capture or default to webm
      const audioMimeType = mimeType || 'audio/webm';
      
      // ✅ Get file extension from MIME type
      const extension = this.getFileExtension(audioMimeType);
      
      console.log('[Transcription] Processing audio:', {
        size: audioBuffer.byteLength,
        mimeType: audioMimeType,
        extension: extension
      });

      // Convert ArrayBuffer to Blob
      const audioBlob = new Blob([audioBuffer], { type: audioMimeType });

      // Create FormData for API request
      const formData = new FormData();
      formData.append('file', audioBlob, `audio.${extension}`);
      formData.append('model', 'whisper-1');
      formData.append('language', this.currentLanguage); // 🎯 FIX: Use dynamic language instead of hardcoded 'en'

      console.log('[Transcription] Sending to API:', {
        size: audioBlob.size,
        type: audioBlob.type,
        filename: `audio.${extension}`,
        language: this.currentLanguage // 🎯 NEW: Log the language being used
      });

      // Send to transcription API
      const response = await fetch('/api/openai/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Transcription failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();

      if (!data.text || data.text.trim().length === 0) {
        console.warn('[Transcription] Empty transcription result - user may not have spoken');
        // Don't emit error, just silently ignore empty transcriptions
        return;
      }

      console.log('[Transcription] ✅ Transcription complete:', data.text.substring(0, 50));

      // 🎯 NEW: Analyze transcription context
      const context = this.analyzeTranscription(data.text, data.language || 'en');
      
      console.log('[Transcription] Context analysis:', {
        utteranceType: context.utteranceType,
        wordCount: context.wordCount,
        confidence: context.confidence,
        isLikelyComplete: context.isLikelyComplete
      });

      // Emit transcription result with context
      voiceEventBus.emit('transcription.completed', {
        text: context.text,
        language: context.language,
        context // 🎯 NEW: Include context for smarter routing
      });
    } catch (error) {
      console.error('[Transcription] Error:', error);
      
      // Only emit error if it's not an empty transcription issue
      if (error instanceof Error && !error.message.includes('Empty transcription')) {
        voiceEventBus.emit('transcription.error', error as Error);
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * ✅ NEW: Get file extension from MIME type
   */
  private getFileExtension(mimeType: string): string {
    // Remove codecs parameter if present
    const baseType = mimeType.split(';')[0].trim();
    
    const extensionMap: Record<string, string> = {
      'audio/webm': 'webm',
      'audio/ogg': 'ogg',
      'audio/wav': 'wav',
      'audio/mp3': 'mp3',
      'audio/mpeg': 'mp3',
      'audio/mp4': 'm4a',
      'audio/m4a': 'm4a',
    };

    return extensionMap[baseType] || 'webm';
  }

  /**
   * 🎯 NEW: Analyze transcription to understand user intent
   */
  private analyzeTranscription(text: string, language: string): TranscriptionContext {
    const trimmedText = text.trim();
    const words = trimmedText.split(/\s+/);
    const wordCount = words.length;
    const lowerText = trimmedText.toLowerCase();

    // Determine utterance type
    let utteranceType: 'command' | 'question' | 'conversation' = 'conversation';
    
    // Check if it's a command (1-3 words + contains command keyword)
    if (wordCount <= 3 && this.commandKeywords.some(keyword => lowerText.includes(keyword))) {
      utteranceType = 'command';
    }
    // Check if it's a question (contains question words or ends with ?)
    else if (
      lowerText.startsWith('what') ||
      lowerText.startsWith('how') ||
      lowerText.startsWith('why') ||
      lowerText.startsWith('when') ||
      lowerText.startsWith('where') ||
      lowerText.startsWith('can you') ||
      lowerText.startsWith('could you') ||
      lowerText.startsWith('would you') ||
      trimmedText.endsWith('?')
    ) {
      utteranceType = 'question';
    }

    // Determine confidence based on length and completeness
    let confidence: 'high' | 'medium' | 'low' = 'medium';
    
    if (wordCount >= 5 && this.endsWithPunctuation(trimmedText)) {
      confidence = 'high';
    } else if (wordCount < 3) {
      confidence = 'low';
    }

    // Check if utterance seems complete
    const isLikelyComplete = this.endsWithPunctuation(trimmedText) || wordCount >= 10;

    return {
      text: trimmedText,
      language,
      utteranceType,
      wordCount,
      confidence,
      isLikelyComplete
    };
  }

  /**
   * Check if text ends with sentence-ending punctuation
   */
  private endsWithPunctuation(text: string): boolean {
    return /[.!?]$/.test(text.trim());
  }

  /**
   * Manual transcription (for testing)
   */
  async transcribe(audioBuffer: ArrayBuffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const handleComplete = ({ text }: { text: string }) => {
        voiceEventBus.off('transcription.completed', handleComplete);
        voiceEventBus.off('transcription.error', handleError);
        resolve(text);
      };

      const handleError = (error: Error) => {
        voiceEventBus.off('transcription.completed', handleComplete);
        voiceEventBus.off('transcription.error', handleError);
        reject(error);
      };

      voiceEventBus.once('transcription.completed', handleComplete);
      voiceEventBus.once('transcription.error', handleError);

      this.handleAudioCaptured(audioBuffer);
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
    this.isProcessing = false;
    voiceEventBus.off('audio.captured', this.handleAudioCaptured.bind(this));
    voiceEventBus.off('language.changed', this.handleLanguageChange.bind(this)); // 🎯 NEW: Remove language listener
  }
}

export const transcriptionService = new TranscriptionService();