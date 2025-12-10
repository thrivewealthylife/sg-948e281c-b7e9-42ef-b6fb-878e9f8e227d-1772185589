/**
 * TTS Text Reshaper Service
 * 
 * Transforms AI-generated text into TTS-optimized formats based on mode.
 * 
 * Purpose:
 * - AI writes naturally (its strength)
 * - This service optimizes for speech synthesis (our control)
 * - ElevenLabs receives perfectly formatted text
 * 
 * Modes:
 * 1. Conversation: Short sentences, few breaks, direct
 * 2. Coaching: Clear steps, gentle emphasis, occasional pauses
 * 3. Meditation: Line breaks, ellipses, fewer words, softer language
 */

export type TTSMode = 'conversation' | 'coaching' | 'meditation' | 'general';

export interface ReshapeConfig {
  mode: TTSMode;
  language?: 'en' | 'fr' | 'es' | 'ar';
  preserveMarkdown?: boolean;
  maxLineLength?: number;
  addPauses?: boolean;
}

export interface ReshapeResult {
  text: string;
  mode: TTSMode;
  originalLength: number;
  reshapedLength: number;
  transformations: string[];
}

class TTSTextReshaper {
  /**
   * Main reshape entry point
   */
  reshape(text: string, config: ReshapeConfig): ReshapeResult {
    const originalLength = text.length;
    const transformations: string[] = [];
    
    // Clean text first (remove markdown, extra spaces, etc.)
    let cleanedText = this.cleanText(text, config.preserveMarkdown || false);
    transformations.push('cleaned');
    
    // Apply mode-specific transformation
    let reshapedText: string;
    switch (config.mode) {
      case 'conversation':
        reshapedText = this.reshapeConversation(cleanedText);
        transformations.push('conversation-format');
        break;
      case 'coaching':
        reshapedText = this.reshapeCoaching(cleanedText);
        transformations.push('coaching-format');
        break;
      case 'meditation':
        reshapedText = this.reshapeMeditation(cleanedText);
        transformations.push('meditation-format');
        break;
      case 'general':
      default:
        reshapedText = this.reshapeGeneral(cleanedText);
        transformations.push('general-format');
        break;
    }
    
    // Final cleanup
    reshapedText = this.finalCleanup(reshapedText);
    
    return {
      text: reshapedText,
      mode: config.mode,
      originalLength,
      reshapedLength: reshapedText.length,
      transformations
    };
  }
  
  /**
   * MODE 1: CONVERSATION
   * - Short sentences (15-20 words max)
   * - Few line breaks (1-2 per paragraph)
   * - Remove filler words
   * - Direct and clear
   */
  private reshapeConversation(text: string): string {
    // Split into sentences
    let sentences = this.splitIntoSentences(text);
    
    // Remove filler words
    sentences = sentences.map(s => this.removeFillerWords(s));
    
    // Shorten long sentences
    sentences = sentences.flatMap(s => this.shortenSentence(s, 20));
    
    // Group into short paragraphs (3-4 sentences)
    const paragraphs: string[] = [];
    for (let i = 0; i < sentences.length; i += 3) {
      const group = sentences.slice(i, i + 3);
      paragraphs.push(group.join(' '));
    }
    
    // Join with single line break between paragraphs
    return paragraphs.join('\n\n');
  }
  
  /**
   * MODE 2: COACHING
   * - Clear steps (numbered or bulleted)
   * - Gentle emphasis (*italics* become slight pauses)
   * - Occasional pauses (...) between steps
   * - Action-oriented language
   */
  private reshapeCoaching(text: string): string {
    // Split into sentences
    let sentences = this.splitIntoSentences(text);
    
    // Add emphasis to key action words
    sentences = sentences.map(s => this.addCoachingEmphasis(s));
    
    // Add pauses after important statements
    sentences = sentences.map(s => this.addCoachingPauses(s));
    
    // Detect if this looks like steps/instructions
    const hasSteps = this.detectSteps(sentences);
    
    if (hasSteps) {
      // Format as clear steps
      const steps = this.formatAsSteps(sentences);
      return steps.join('\n\n');
    } else {
      // Format as motivational paragraphs with pauses
      const paragraphs: string[] = [];
      for (let i = 0; i < sentences.length; i += 2) {
        const group = sentences.slice(i, i + 2);
        paragraphs.push(group.join(' '));
      }
      return paragraphs.join('\n\n');
    }
  }
  
  /**
   * MODE 3: MEDITATION
   * - Frequent line breaks (every 5-10 words)
   * - Ellipses for pauses (...)
   * - Remove extra words (trim 20-30%)
   * - Softer language (replace commanding → inviting)
   */
  private reshapeMeditation(text: string): string {
    // Split into sentences
    let sentences = this.splitIntoSentences(text);
    
    // Soften language (imperative → inviting)
    sentences = sentences.map(s => this.softenLanguage(s));
    
    // Trim unnecessary words
    sentences = sentences.map(s => this.trimWords(s));
    
    // Break into small phrases (5-10 words each)
    const phrases: string[] = [];
    for (const sentence of sentences) {
      const words = sentence.split(/\s+/);
      
      // Break into chunks of 5-10 words
      for (let i = 0; i < words.length; i += 7) {
        const chunk = words.slice(i, i + 7);
        if (chunk.length > 0) {
          phrases.push(chunk.join(' '));
        }
      }
    }
    
    // Add ellipses between phrases for pauses
    return phrases.join('...\n\n') + '...';
  }
  
  /**
   * MODE 4: GENERAL (minimal transformation)
   */
  private reshapeGeneral(text: string): string {
    // Just basic cleanup - preserve natural flow
    const sentences = this.splitIntoSentences(text);
    
    // Group into natural paragraphs
    const paragraphs: string[] = [];
    for (let i = 0; i < sentences.length; i += 4) {
      const group = sentences.slice(i, i + 4);
      paragraphs.push(group.join(' '));
    }
    
    return paragraphs.join('\n\n');
  }
  
  /**
   * Clean text before transformation
   */
  private cleanText(text: string, preserveMarkdown: boolean): string {
    let cleaned = text;
    
    if (!preserveMarkdown) {
      // Remove markdown formatting
      cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, '$1'); // Bold
      cleaned = cleaned.replace(/\*([^*]+)\*/g, '$1'); // Italic
      cleaned = cleaned.replace(/^#{1,6}\s+/gm, ''); // Headers
      cleaned = cleaned.replace(/^[\-\*\+]\s+/gm, ''); // Lists
      cleaned = cleaned.replace(/^\d+\.\s+/gm, ''); // Numbered lists
    }
    
    // Remove URLs
    cleaned = cleaned.replace(/https?:\/\/[^\s]+/g, '');
    
    // Normalize whitespace
    cleaned = cleaned.replace(/\s+/g, ' ');
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
    
    return cleaned.trim();
  }
  
  /**
   * Split text into sentences
   */
  private splitIntoSentences(text: string): string[] {
    // Split on periods, exclamation marks, question marks
    const sentences = text
      .split(/([.!?]+\s+)/)
      .filter(s => s.trim().length > 0)
      .map(s => s.trim())
      .filter(s => !s.match(/^[.!?]+$/)); // Remove punctuation-only strings
    
    return sentences;
  }
  
  /**
   * Remove filler words for conversation mode
   */
  private removeFillerWords(sentence: string): string {
    const fillers = [
      'actually', 'basically', 'essentially', 'literally', 
      'you know', 'I mean', 'like', 'sort of', 'kind of',
      'really', 'very', 'quite', 'rather'
    ];
    
    let cleaned = sentence;
    for (const filler of fillers) {
      const regex = new RegExp(`\\b${filler}\\b`, 'gi');
      cleaned = cleaned.replace(regex, '');
    }
    
    // Clean up extra spaces
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    
    return cleaned;
  }
  
  /**
   * Shorten long sentences
   */
  private shortenSentence(sentence: string, maxWords: number): string[] {
    const words = sentence.split(/\s+/);
    
    if (words.length <= maxWords) {
      return [sentence];
    }
    
    // Find natural break points (commas, conjunctions)
    const breakWords = ['and', 'but', 'or', 'so', 'yet', 'while', 'because'];
    const result: string[] = [];
    let current: string[] = [];
    
    for (let i = 0; i < words.length; i++) {
      current.push(words[i]);
      
      // Check if we should break here
      const shouldBreak = 
        current.length >= maxWords ||
        (current.length >= maxWords / 2 && breakWords.includes(words[i].toLowerCase())) ||
        words[i].endsWith(',');
      
      if (shouldBreak && current.length > 0) {
        result.push(current.join(' ').replace(/,$/, ''));
        current = [];
      }
    }
    
    // Add remaining words
    if (current.length > 0) {
      result.push(current.join(' '));
    }
    
    return result.length > 0 ? result : [sentence];
  }
  
  /**
   * Add coaching emphasis to key words
   */
  private addCoachingEmphasis(sentence: string): string {
    // Emphasize action verbs and power words
    const emphasisWords = [
      'focus', 'breathe', 'believe', 'achieve', 'create', 'manifest',
      'powerful', 'strong', 'capable', 'worthy', 'abundant'
    ];
    
    let emphasized = sentence;
    for (const word of emphasisWords) {
      const regex = new RegExp(`\\b(${word})\\b`, 'gi');
      emphasized = emphasized.replace(regex, (match) => {
        // Add slight pause before emphasized word
        return `*${match}*`;
      });
    }
    
    return emphasized;
  }
  
  /**
   * Add coaching pauses
   */
  private addCoachingPauses(sentence: string): string {
    // Add pause after complete thoughts
    if (sentence.match(/\b(remember|know|realize|understand)\b/i)) {
      return sentence + '...';
    }
    return sentence;
  }
  
  /**
   * Detect if text contains steps/instructions
   */
  private detectSteps(sentences: string[]): boolean {
    // Look for numbered patterns, first/next/then/finally
    const stepWords = /\b(first|second|third|next|then|finally|lastly|step)\b/i;
    const numberPattern = /^\d+[.):]/;
    
    const hasStepWords = sentences.some(s => stepWords.test(s));
    const hasNumbers = sentences.some(s => numberPattern.test(s));
    
    return hasStepWords || hasNumbers || sentences.length >= 3;
  }
  
  /**
   * Format sentences as clear steps
   */
  private formatAsSteps(sentences: string[]): string[] {
    return sentences.map((s, i) => {
      // Remove existing numbers
      let step = s.replace(/^\d+[.):]\s*/, '');
      
      // Add step number and pause
      return `Step ${i + 1}: ${step}...`;
    });
  }
  
  /**
   * Soften commanding language for meditation
   */
  private softenLanguage(sentence: string): string {
    const replacements: Record<string, string> = {
      // Commanding → Inviting
      'take a breath': 'allow a breath',
      'breathe in': 'breathe in gently',
      'focus on': 'notice',
      'do': 'allow',
      'try to': 'simply',
      'you should': 'you might',
      'you must': 'you can',
      'concentrate': 'rest your attention',
      'force': 'gently invite',
      'push': 'ease',
      'hold': 'rest',
      
      // Add gentleness
      'quickly': 'gently',
      'now': 'now... softly',
      'begin': 'begin gently'
    };
    
    let softened = sentence;
    for (const [harsh, gentle] of Object.entries(replacements)) {
      const regex = new RegExp(`\\b${harsh}\\b`, 'gi');
      softened = softened.replace(regex, gentle);
    }
    
    return softened;
  }
  
  /**
   * Trim unnecessary words for meditation
   */
  private trimWords(sentence: string): string {
    // Remove unnecessary adverbs and adjectives
    const unnecessary = [
      'really', 'very', 'quite', 'absolutely', 'completely',
      'totally', 'definitely', 'certainly', 'surely',
      'simply', 'just', 'only', 'actually', 'basically'
    ];
    
    let trimmed = sentence;
    for (const word of unnecessary) {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      trimmed = trimmed.replace(regex, '');
    }
    
    // Clean up extra spaces
    trimmed = trimmed.replace(/\s+/g, ' ').trim();
    
    return trimmed;
  }
  
  /**
   * Final cleanup pass
   */
  private finalCleanup(text: string): string {
    let cleaned = text;
    
    // Fix spacing around punctuation
    cleaned = cleaned.replace(/\s+([.!?,;:])/g, '$1');
    cleaned = cleaned.replace(/([.!?])\s*\.\.\./g, '$1...');
    
    // Normalize ellipses
    cleaned = cleaned.replace(/\.{4,}/g, '...');
    
    // Fix multiple spaces
    cleaned = cleaned.replace(/\s{2,}/g, ' ');
    
    // Fix multiple line breaks (preserve double breaks, remove triple+)
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
    
    // Trim
    cleaned = cleaned.trim();
    
    return cleaned;
  }
  
  /**
   * Get transformation preview (for debugging/testing)
   */
  preview(text: string, mode: TTSMode): {
    original: string;
    transformed: string;
    diff: {
      originalWords: number;
      transformedWords: number;
      reductionPercent: number;
    };
  } {
    const result = this.reshape(text, { mode });
    
    const originalWords = text.split(/\s+/).length;
    const transformedWords = result.text.split(/\s+/).length;
    const reductionPercent = Math.round(
      ((originalWords - transformedWords) / originalWords) * 100
    );
    
    return {
      original: text,
      transformed: result.text,
      diff: {
        originalWords,
        transformedWords,
        reductionPercent
      }
    };
  }
}

// Export singleton
export const ttsTextReshaper = new TTSTextReshaper();