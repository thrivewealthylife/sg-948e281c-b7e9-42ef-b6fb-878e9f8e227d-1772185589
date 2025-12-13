/**
 * Voice Coach Orchestrator
 * 
 * Coordinates the full voice conversation pipeline:
 * 1. Audio capture (microphone)
 * 2. Transcription (Speech-to-Text)
 * 3. AI response (via unifiedAIBrain)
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
import { unifiedAIBrain } from '../unifiedAIBrain';

export class VoiceCoachOrchestrator {
  private isConversationActive = false;
  private conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  
  // Enhanced features
  private currentLanguage: SupportedLanguage = 'en';
  private currentGender: 'male' | 'female' = 'female';
  private currentContext: string = 'general';
  private currentMode: 'full-conversation' | 'transcription-only' = 'full-conversation';
  private userId: string = '';
  
  // Initialization promise for UI to wait on
  public initPromise: Promise<void>;

  constructor(
    language: SupportedLanguage = 'en',
    gender: 'male' | 'female' = 'female'
  ) {
    this.currentLanguage = language;
    this.currentGender = gender;
    
    // Initialize services
    this.initPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    console.log('[Orchestrator] 🎬 Initializing services...');
    
    // Connect TTS streaming to AI events
    this.setupEventListeners();
    
    console.log('[Orchestrator] ✅ Initialized');
  }

  /**
   * Setup event listeners for TTS and audio playback
   */
  private setupEventListeners(): void {
    // Listen for AI completions and trigger TTS
    voiceEventBus.on('ai.completed', async ({ fullText }: { fullText: string }) => {
      console.log('[Orchestrator] 🎤 AI completed, starting TTS for:', fullText.substring(0, 50));
      
      try {
        // NEW: Use voiceSelectionService to determine persona and voiceId
        const persona = voiceSelectionService.getCurrentPersona();
        const voiceId = persona.voiceId;
        
        console.log('[Orchestrator] 🗣️ Using persona:', {
          id: persona.id,
          name: persona.name,
          voiceId: persona.voiceId,
          language: persona.language,
          tone: persona.tone
        });
        
        // Let ttsStreamingService handle the stream via ai.chunk events in normal flows.
        // For completed messages coming from unifiedAIBrain, we manually emit a single chunk.
        voiceEventBus.emit('ai.chunk', { text: fullText, isComplete: true });
      } catch (error) {
        console.error('[Orchestrator] ❌ TTS playback error:', error);
        voiceEventBus.emit('tts.error', error as Error);
      }
    });
    
    console.log('[Orchestrator] 🎧 Event listeners configured');
  }

  /**
   * Start a new conversation session
   */
  async startConversation(): Promise<void> {
    if (this.isConversationActive) {
      console.log('[Orchestrator] ⚠️ Already in conversation mode');
      return;
    }

    console.log('[Orchestrator] 🎙️ Starting full conversation mode...');
    this.isConversationActive = true;
    this.currentMode = 'full-conversation';
    
    voiceEventBus.emit('state.changed', { from: 'idle', to: 'full-conversation' });
    voiceEventBus.emit('conversation.started');

    const welcomeMessages = {
      en: "Hi! I'm here to help. What's on your mind?",
      fr: "Bonjour ! Je suis là pour vous aider. Qu'avez-vous en tête ?",
      es: "¡Hola! Estoy aquí para ayudar. ¿Qué tienes en mente?",
      ar: "مرحباً! أنا هنا للمساعدة. ما الذي يدور في ذهنك؟"
    };

    const welcomeMessage = welcomeMessages[this.currentLanguage] || welcomeMessages.en;
    
    console.log('[Orchestrator] 👋 Playing welcome message:', welcomeMessage);
    
    try {
      // Show thinking status briefly
      voiceEventBus.emit('ai.thinking');
      await new Promise(resolve => setTimeout(resolve, 100));

      // Send welcome text through the same TTS pipeline used for AI answers
      // ttsStreamingService listens to ai.chunk events, not just ai.completed
      voiceEventBus.emit('ai.chunk', { text: welcomeMessage, isComplete: true });

      console.log('[Orchestrator] ⏳ Waiting for welcome playback to complete...');
      await new Promise<void>((resolve) => {
        let resolved = false;
        
        const handlePlaybackEnded = () => {
          if (!resolved) {
            console.log('[Orchestrator] ✅ Welcome playback ended');
            resolved = true;
            voiceEventBus.off('playback.ended', handlePlaybackEnded);
            resolve();
          }
        };
        
        voiceEventBus.on('playback.ended', handlePlaybackEnded);
        
        setTimeout(() => {
          if (!resolved) {
            console.log('[Orchestrator] ⏱️ Welcome playback timeout (10s)');
            resolved = true;
            voiceEventBus.off('playback.ended', handlePlaybackEnded);
            resolve();
          }
        }, 10000);
      });

      console.log('[Orchestrator] 🎙️ Starting audio capture...');
      await audioCaptureService.startRecording();
      
      console.log('[Orchestrator] ✅ Full conversation mode active - ready for user input');
      
    } catch (error) {
      console.error('[Orchestrator] ❌ Error starting conversation:', error);
      this.isConversationActive = false;
      voiceEventBus.emit('conversation.ended');
      throw error;
    }
  }

  /**
   * Start transcription only mode (Voice to Text)
   */
  async startTranscriptionOnly(): Promise<void> {
    console.log('[Orchestrator] 📝 Starting transcription-only mode...');
    this.currentMode = 'transcription-only';
    voiceEventBus.emit('state.changed', { from: 'idle', to: 'transcription-only' });
    
    // Check permissions
    const permissionResult = await micPermissionService.requestPermission();
    if (!permissionResult.canCapture) {
      voiceEventBus.emit('permission.denied', { 
        type: 'microphone',
        message: permissionResult.message || 'Microphone access is required for transcription'
      });
      throw new Error('Microphone permission denied');
    }

    this.isConversationActive = true;
    
    // Start audio capture with VAD
    await audioCaptureService.startRecording();
    
    console.log('[Orchestrator] ✅ Transcription-only mode active');
  }

  /**
   * Stop transcription/recording
   */
  stopTranscription(): void {
    console.log('[Orchestrator] 🛑 Stopping transcription');
    this.stopConversation();
  }

  /**
   * Stop the conversation
   */
  stopConversation(): void {
    console.log('[Orchestrator] 🛑 Stopping conversation...');
    this.isConversationActive = false;
    this.currentMode = 'idle';
    audioCaptureService.stopRecording();
    audioPlaybackService.stop();
    voiceEventBus.emit('conversation.stopped');
    voiceEventBus.emit('state.changed', { from: 'full-conversation', to: 'idle' });
    console.log('[Orchestrator] ✅ Conversation stopped');
  }

  /**
   * Set user ID for context
   */
  setUserId(userId: string): void {
    this.userId = userId;
    aiResponseService.setUserId(userId);
    console.log('[Orchestrator] 👤 User ID set:', userId);
  }

  /**
   * Set the conversation language
   */
  async setLanguage(language: SupportedLanguage): Promise<void> {
    this.currentLanguage = language;
    voiceEventBus.emit('language.changed', { language });
    aiResponseService.setLanguage(language);
    transcriptionService.setLanguage(language);
    console.log('[Orchestrator] 🌍 Language set to:', language);
  }

  /**
   * Get current language
   */
  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  /**
   * Set the voice gender
   */
  setGender(gender: 'male' | 'female'): void {
    this.currentGender = gender;
    voiceEventBus.emit('gender.changed', { gender });
    console.log('[Orchestrator] 🎭 Gender set to:', gender);
  }

  /**
   * Set the coaching context (general, meditation, exercise, etc.)
   */
  async setContext(context: string): Promise<void> {
    const previousContext = this.currentContext;
    this.currentContext = context;
    voiceEventBus.emit('pillar.switched', { 
      context,
      previous: previousContext 
    });
    console.log('[Orchestrator] 🎯 Context switched:', { from: previousContext, to: context });
  }

  /**
   * Get current mode
   */
  getCurrentMode(): 'full-conversation' | 'transcription-only' {
    return this.currentMode;
  }

  /**
   * Get current voice configuration
   */
  getVoiceConfig(): any {
    return {
      language: this.currentLanguage,
      gender: this.currentGender,
      context: this.currentContext
    };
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
    voiceEventBus.emit('history.cleared');
    console.log('[Orchestrator] 🧹 History cleared');
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    console.log('[Orchestrator] 🧹 Cleaning up...');
    this.stopConversation();
    this.clearHistory();
    
    // Note: specific event handlers are registered in setupEventListeners
    // and rely on inline callbacks. For now we avoid generic off-calls
    // without handler references to keep types and behavior correct.
    
    console.log('[Orchestrator] ✅ Cleanup complete');
  }
}