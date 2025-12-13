/**
 * Voice Coach Orchestrator
 * 
 * Coordinates the full voice conversation pipeline:
 * 1. Audio capture (microphone)
 * 2. Transcription (Speech-to-Text)
 * 3. AI response (OpenAI)
 * 4. TTS synthesis (ElevenLabs)
 * 5. Audio playback
 * 
 * Enhanced with:
 * - Emotion detection
 * - Language detection
 * - Dynamic voice selection
 * - Adaptive prompting based on context
 */

import { audioCaptureService } from './audioCaptureService';
import { transcriptionService } from './transcriptionService';
import { aiResponseService } from './aiResponseService';
import { ttsStreamingService } from './ttsStreamingService';
import { audioPlaybackService } from './audioPlaybackService';
import { emotionDetectionService } from './emotionDetectionService';
import { languageDetectionService, SupportedLanguage } from './languageDetectionService';
import { voiceSelectionService } from './voiceSelectionService';
import { advancedPromptingService } from './advancedPromptingService';
import { micPermissionService } from './micPermissionService';
import { voiceEventBus } from '../voiceEventBus';

export class VoiceCoachOrchestrator {
  private isConversationActive = false;
  private conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  
  // Enhanced features
  private currentLanguage: SupportedLanguage = 'en';
  private currentGender: 'male' | 'female' = 'female';
  private currentContext: string = 'general';
  
  constructor(
    private language: SupportedLanguage = 'en',
    private gender: 'male' | 'female' = 'female'
  ) {
    this.currentLanguage = language;
    this.currentGender = gender;
  }

  /**
   * Start a new conversation session
   */
  async startConversation(): Promise<void> {
    // Check microphone permissions first
    const hasPermission = await micPermissionService.checkPermission();
    if (!hasPermission) {
      const granted = await micPermissionService.requestPermission();
      if (!granted) {
        voiceEventBus.emit('permission.denied', { 
          type: 'microphone',
          message: 'Microphone access is required for voice coaching'
        });
        throw new Error('Microphone permission denied');
      }
    }

    this.isConversationActive = true;
    voiceEventBus.emit('conversation.started', {});
    
    // Start audio capture
    await audioCaptureService.startRecording({
      onDataAvailable: async (audioBlob: Blob) => {
        if (!this.isConversationActive) return;
        
        try {
          // Process the captured audio through the pipeline
          await this.processAudio(audioBlob);
        } catch (error) {
          console.error('[Orchestrator] Error processing audio:', error);
          voiceEventBus.emit('conversation.error', { 
            error: error instanceof Error ? error : new Error('Unknown error'),
            stage: 'processing'
          });
        }
      },
    });
  }

  /**
   * Stop the conversation
   */
  stopConversation(): void {
    this.isConversationActive = false;
    audioCaptureService.stopRecording();
    audioPlaybackService.stopPlayback();
    voiceEventBus.emit('conversation.stopped', {});
  }

  /**
   * Process audio through the full pipeline
   */
  private async processAudio(audioBlob: Blob): Promise<void> {
    try {
      // 1. Transcribe audio to text
      voiceEventBus.emit('transcription.started', {});
      const transcription = await transcriptionService.transcribe(audioBlob, this.currentLanguage);
      
      if (!transcription || transcription.trim().length === 0) {
        console.log('[Orchestrator] Empty transcription, skipping...');
        return;
      }

      voiceEventBus.emit('transcription.completed', { text: transcription });

      // 2. Detect emotion from transcription
      const emotion = await emotionDetectionService.detectEmotion(transcription);
      voiceEventBus.emit('emotion.detected', emotion);

      // 3. Detect language (if different from current)
      const detectedLanguage = await languageDetectionService.detectLanguage(transcription);
      if (detectedLanguage !== this.currentLanguage) {
        console.log(`[Orchestrator] Language switched: ${this.currentLanguage} → ${detectedLanguage}`);
        this.currentLanguage = detectedLanguage;
        voiceEventBus.emit('language.detected', { language: detectedLanguage });
      }

      // 4. Select appropriate voice
      const voiceConfig = await voiceSelectionService.selectVoice({
        language: this.currentLanguage,
        gender: this.currentGender,
        emotion: emotion.emotion,
        context: this.currentContext,
      });
      voiceEventBus.emit('voice.changed', voiceConfig);

      // 5. Build enhanced prompt with context
      const enhancedPrompt = await advancedPromptingService.buildPrompt({
        userMessage: transcription,
        conversationHistory: this.conversationHistory,
        emotion: emotion.emotion,
        language: this.currentLanguage,
        context: this.currentContext,
      });

      // Add to history
      this.conversationHistory.push({
        role: 'user',
        content: transcription,
      });

      // 6. Get AI response - 🎯 DISABLE task detection for voice (let it flow naturally)
      voiceEventBus.emit('ai.thinking', {});
      const aiResponse = await aiResponseService.getResponse(
        enhancedPrompt,
        this.conversationHistory,
        {
          language: this.currentLanguage,
          emotion: emotion.emotion,
          context: this.currentContext,
          skipTaskDetection: true, // 🎯 NEW: Natural conversation for voice
        }
      );

      // Add to history
      this.conversationHistory.push({
        role: 'assistant',
        content: aiResponse,
      });

      voiceEventBus.emit('ai.completed', { fullText: aiResponse });

      // 7. Synthesize speech
      voiceEventBus.emit('tts.started', {});
      const audioUrl = await ttsStreamingService.synthesizeSpeech(
        aiResponse,
        voiceConfig.voiceId,
        this.currentLanguage
      );

      // 8. Play audio
      voiceEventBus.emit('playback.started', {});
      await audioPlaybackService.playAudio(audioUrl);
      voiceEventBus.emit('playback.ended', {});

    } catch (error) {
      console.error('[Orchestrator] Pipeline error:', error);
      voiceEventBus.emit('conversation.error', {
        error: error instanceof Error ? error : new Error('Unknown error'),
        stage: 'pipeline',
      });
    }
  }

  /**
   * Set the conversation language
   */
  setLanguage(language: SupportedLanguage): void {
    this.currentLanguage = language;
    voiceEventBus.emit('language.changed', { language });
  }

  /**
   * Set the voice gender
   */
  setGender(gender: 'male' | 'female'): void {
    this.currentGender = gender;
    voiceEventBus.emit('gender.changed', { gender });
  }

  /**
   * Set the coaching context (general, meditation, exercise, etc.)
   */
  setContext(context: string): void {
    const previousContext = this.currentContext;
    this.currentContext = context;
    voiceEventBus.emit('pillar.switched', { 
      context, 
      previous: previousContext 
    });
  }

  /**
   * Get current conversation history
   */
  getConversationHistory(): Array<{ role: 'user' | 'assistant'; content: string }> {
    return [...this.conversationHistory];
  }

  /**
   * Clear conversation history
   */
  clearHistory(): void {
    this.conversationHistory = [];
    voiceEventBus.emit('history.cleared', {});
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    this.stopConversation();
    this.clearHistory();
  }
}