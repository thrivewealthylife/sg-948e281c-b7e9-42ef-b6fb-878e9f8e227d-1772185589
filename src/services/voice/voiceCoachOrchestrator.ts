/**
 * Voice Coach Orchestrator - Improved Architecture
 * 
 * NEW APPROACH:
 * - One voice per language+gender
 * - Context switching only changes TTS settings (tone/speed), not voice
 * - Smoother UX - voice stays consistent throughout session
 */

import { voiceEventBus } from '../voiceEventBus';
import { voiceConfigService } from '../voiceConfigService';
import type { TTSContextSettings } from '../voiceConfigService';
import { SupportedLanguage } from './languageDetectionService';
import { AudioCaptureService } from './audioCaptureService';
import { TranscriptionService } from './transcriptionService';
import { AIResponseService } from './aiResponseService';
import { TTSStreamingService } from './ttsStreamingService';
import { AudioPlaybackService } from './audioPlaybackService';
import { supabase } from '@/integrations/supabase/client';
import { profileService } from '../profileService';

export type VoiceMode = 'transcription-only' | 'full-conversation';

export class VoiceCoachOrchestrator {
  private isInitialized: boolean = false;
  private currentContext: string = 'general';
  private currentGender: 'male' | 'female' = 'female';
  private currentLanguage: SupportedLanguage = 'en';
  private currentVoiceId: string = '';
  private initPromise: Promise<void> | null = null;
  private currentMode: VoiceMode = 'full-conversation';
  private userName: string = 'there'; // Default fallback name
  private isStartingConversation: boolean = false; // 🎯 NEW: Prevent multiple simultaneous starts
  private isInWelcomePhase: boolean = false; // 🎯 NEW: Block AI during welcome
  
  // Voice services (lazy initialized)
  private audioCaptureService?: AudioCaptureService;
  private transcriptionService?: TranscriptionService;
  private aiResponseService?: AIResponseService;
  private ttsStreamingService?: TTSStreamingService;
  private audioPlaybackService?: AudioPlaybackService;

  constructor(initialLanguage: SupportedLanguage = 'en', initialGender: 'male' | 'female' = 'female') {
    this.currentGender = initialGender;
    this.currentLanguage = initialLanguage;
    
    // Initialize asynchronously
    this.initPromise = this.initialize(initialLanguage, initialGender);
    
    // Load user name
    this.loadUserName();
  }

  /**
   * Async initialization method
   */
  private async initialize(initialLanguage: SupportedLanguage, initialGender: 'male' | 'female'): Promise<void> {
    try {
      console.log('[Orchestrator] Starting initialization...');
      
      // Initialize all voice services
      this.audioCaptureService = new AudioCaptureService();
      this.transcriptionService = new TranscriptionService();
      this.aiResponseService = new AIResponseService();
      this.ttsStreamingService = new TTSStreamingService();
      this.audioPlaybackService = new AudioPlaybackService();
      
      console.log('[Orchestrator] ✅ All services initialized');
      
      // 🎯 NEW: Set initial language on transcription service
      if (this.transcriptionService) {
        this.transcriptionService.setLanguage(initialLanguage);
      }
      
      // Load voice profile (one per language+gender)
      await this.loadVoiceProfile(initialLanguage, initialGender);
      
      // Set initial context settings (general by default)
      await this.updateContextSettings('general');
      
      this.isInitialized = true;
      console.log('[Orchestrator] ✅ Initialization complete');
    } catch (error) {
      console.error('[Orchestrator] Initialization failed:', error);
      this.isInitialized = true; // Continue with fallback
      console.warn('[Orchestrator] Continuing with fallback voice configuration');
    }
  }

  /**
   * Load user name from profile
   */
  private async loadUserName(): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('[Orchestrator] No user found, using default name');
        return;
      }
      
      const profile = await profileService.getProfile(user.id);
      if (profile?.full_name) {
        // Extract first name only
        this.userName = profile.full_name.split(' ')[0] || 'there';
        console.log('[Orchestrator] ✅ User name loaded:', this.userName);
      } else {
        console.log('[Orchestrator] No full_name in profile, using default');
      }
    } catch (error) {
      console.error('[Orchestrator] Failed to load user name:', error);
    }
  }

  /**
   * Speak welcome greeting using ElevenLabs TTS
   */
  private async speakWelcomeGreeting(): Promise<void> {
    try {
      // 🎯 CRITICAL: Block AI responses during welcome
      this.isInWelcomePhase = true;
      voiceEventBus.emit('welcome.started');
      
      console.log('[Orchestrator] 🎤 ========== SPEAKING WELCOME GREETING ==========');
      console.log('[Orchestrator] 👤 User name:', this.userName);
      console.log('[Orchestrator] 🗣️ Current voice ID:', this.currentVoiceId);
      console.log('[Orchestrator] 🌍 Current language:', this.currentLanguage);
      console.log('[Orchestrator] 🎯 Current context:', this.currentContext);
      
      const greeting = `Welcome ${this.userName}! How can I support you today?`;
      
      console.log('[Orchestrator] 💬 Greeting text:', greeting);
      
      // 🎯 FIX: Use the SAME context settings as the conversation
      // This ensures consistent voice tone/style
      
      console.log('[Orchestrator] 📡 Calling TTS service directly...');
      
      // Get auth session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('No active session for TTS');
      }
      
      // 🎯 CRITICAL FIX: Get current context settings for consistent voice
      const contextSettings = await this.getCurrentContextSettings();
      
      console.log('[Orchestrator] 🎚️ Using context settings:', {
        context: this.currentContext,
        stability: contextSettings.stability,
        similarity_boost: contextSettings.similarity_boost,
        style: contextSettings.style,
        speed: contextSettings.speed,
        use_speaker_boost: contextSettings.use_speaker_boost,
        tone_instruction: contextSettings.tone_instruction?.substring(0, 50)
      });
      
      // Call ElevenLabs TTS API directly with context settings
      const response = await fetch('/api/elevenlabs/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          text: greeting,
          voice_id: this.currentVoiceId,
          // 🎯 FIX: Use context settings for consistent voice
          stability: contextSettings.stability,
          similarity_boost: contextSettings.similarity_boost,
          style: contextSettings.style,
          speed: contextSettings.speed,
          use_speaker_boost: contextSettings.use_speaker_boost
          // Note: We deliberately don't include tone_instruction for welcome
          // to keep it brief and natural, but all other settings match
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        console.error('[Orchestrator] ❌ TTS API Error:', errorData);
        throw new Error(`TTS failed: ${response.statusText}`);
      }
      
      const audioBuffer = await response.arrayBuffer();
      console.log('[Orchestrator] ✅ Audio received:', {
        size: audioBuffer.byteLength,
        sizeKB: (audioBuffer.byteLength / 1024).toFixed(2)
      });
      
      // Send directly to playback (bypass TTS service queue)
      console.log('[Orchestrator] 🔊 Sending to playback...');
      voiceEventBus.emit('tts.chunk', audioBuffer);
      voiceEventBus.emit('tts.completed');
      
      console.log('[Orchestrator] ✅ Welcome greeting sent to playback');
      
      // 🎯 CRITICAL: Wait for playback to finish before allowing AI responses
      await new Promise<void>((resolve) => {
        const handlePlaybackEnded = () => {
          console.log('[Orchestrator] ✅ Welcome playback finished');
          voiceEventBus.off('playback.ended', handlePlaybackEnded);
          
          // Short delay to ensure clean transition
          setTimeout(() => {
            this.isInWelcomePhase = false;
            voiceEventBus.emit('welcome.ended');
            console.log('[Orchestrator] ✅ Welcome phase complete - AI responses now allowed');
            resolve();
          }, 1000); // 1 second buffer
        };
        
        voiceEventBus.once('playback.ended', handlePlaybackEnded);
        
        // Timeout safety net (10 seconds max)
        setTimeout(() => {
          console.warn('[Orchestrator] ⚠️ Welcome playback timeout - forcing completion');
          voiceEventBus.off('playback.ended', handlePlaybackEnded);
          this.isInWelcomePhase = false;
          voiceEventBus.emit('welcome.ended');
          resolve();
        }, 10000);
      });
      
    } catch (error) {
      console.error('[Orchestrator] ❌ Failed to speak welcome greeting:', error);
      // Ensure we exit welcome phase even on error
      this.isInWelcomePhase = false;
      voiceEventBus.emit('welcome.ended');
      // Don't throw - continue with conversation even if greeting fails
    }
  }

  /**
   * Get current context settings for TTS
   */
  private async getCurrentContextSettings() {
    try {
      const settings = await voiceConfigService.getContextSettings(this.currentContext);
      return settings;
    } catch (error) {
      console.error('[Orchestrator] Failed to get context settings:', error);
      // Return safe defaults
      return {
        stability: 0.50,
        similarity_boost: 0.75,
        style: 0.40,
        speed: 1.0,
        use_speaker_boost: true,
        tone_instruction: null // Fix: Add missing property
      };
    }
  }

  /**
   * Load voice profile for language + gender
   */
  private async loadVoiceProfile(
    language: SupportedLanguage,
    gender: 'male' | 'female'
  ): Promise<void> {
    try {
      console.log(`[Orchestrator] Loading voice profile: ${language}:${gender}`);
      
      const voiceId = await voiceConfigService.getVoiceId(language, gender);
      this.currentVoiceId = voiceId;
      
      console.log(`[Orchestrator] ✅ Voice ID loaded: ${voiceId}`);
      
      // Configure TTS service with voice ID
      if (this.ttsStreamingService) {
        this.ttsStreamingService.setVoiceId(voiceId);
        console.log(`[Orchestrator] ✅ TTS service configured with voice: ${voiceId}`);
      } else {
        console.warn(`[Orchestrator] ⚠️ TTS service not initialized yet`);
      }
      
      console.log(`[Orchestrator] ✅ Voice loaded: ${voiceId}`);
    } catch (error) {
      console.error('[Orchestrator] Failed to load voice profile:', error);
      throw error;
    }
  }

  /**
   * Update context settings (meditation, general, exercise, etc.)
   * Voice stays the same, only TTS settings change
   */
  private async updateContextSettings(context: string): Promise<void> {
    try {
      console.log(`[Orchestrator] 🔄 Updating context settings: ${context}`);
      
      const settings = await voiceConfigService.getContextSettings(context);
      
      console.log(`[Orchestrator] 📊 Context settings loaded:`, {
        context: settings.context,
        speed: settings.speed,
        stability: settings.stability,
        style: settings.style,
        hasToneInstruction: !!settings.tone_instruction
      });
      
      // Configure TTS service with context settings
      if (this.ttsStreamingService) {
        this.ttsStreamingService.setContextSettings(settings);
        console.log(`[Orchestrator] ✅ TTS service updated with context settings`);
      } else {
        console.warn(`[Orchestrator] ⚠️ TTS service not initialized, cannot update settings`);
      }
      
      // Emit event for UI updates
      voiceEventBus.emit('voice.changed', { 
        persona: { 
          voice_id: this.currentVoiceId, 
          language: this.currentLanguage, 
          context, 
          gender: this.currentGender,
          settings
        }
      });
      
      console.log(`[Orchestrator] ✅ Context settings update complete for: ${context}`);
    } catch (error) {
      console.error('[Orchestrator] ❌ Failed to update context settings:', error);
    }
  }

  /**
   * Ensure orchestrator is initialized before use
   */
  private async ensureInitialized(): Promise<void> {
    if (this.initPromise) {
      try {
        await this.initPromise;
      } catch (error) {
        console.error('[Orchestrator] Initialization promise rejected:', error);
        throw new Error(`Orchestrator initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
    if (!this.isInitialized) {
      throw new Error('Orchestrator failed to initialize - check console for details');
    }
  }

  /**
   * Set the context for TTS adjustments (meditation, general, etc.)
   */
  async setContext(context: string): Promise<void> {
    await this.ensureInitialized();
    
    console.log(`[Orchestrator] 🎯 Setting context: ${this.currentContext} → ${context}`);
    
    // Prevent redundant context switches
    if (this.currentContext === context) {
      console.log(`[Orchestrator] ⚠️ Already in ${context} context, skipping switch`);
      return;
    }
    
    this.currentContext = context;
    
    // Update TTS settings for new context
    await this.updateContextSettings(context);
    
    console.log(`[Orchestrator] ✅ Context switched to: ${context}`);
  }

  /**
   * Set gender preference for coach voice
   */
  async setGender(gender: 'male' | 'female'): Promise<void> {
    await this.ensureInitialized();
    this.currentGender = gender;
    
    // Reload voice profile for new gender
    await this.loadVoiceProfile(this.currentLanguage, gender);
    
    // Reapply current context settings
    await this.updateContextSettings(this.currentContext);
  }

  /**
   * Set language manually
   */
  async setLanguage(language: SupportedLanguage): Promise<void> {
    await this.ensureInitialized();
    this.currentLanguage = language;
    
    // 🎯 NEW: Emit event so transcription AND AI service can update
    voiceEventBus.emit('language.changed', { language });
    
    // Update AI service language
    if (this.aiResponseService) {
      this.aiResponseService.setLanguage(language);
    }
    
    // Reload voice profile for new language
    await this.loadVoiceProfile(language, this.currentGender);
    
    // Reapply current context settings
    await this.updateContextSettings(this.currentContext);
  }

  /**
   * Set user ID for AI context
   */
  setUserId(userId: string): void {
    if (this.aiResponseService) {
      this.aiResponseService.setUserId(userId);
    }
  }

  /**
   * Get current voice configuration
   */
  getVoiceConfig(): {
    language: SupportedLanguage;
    context: string;
    gender: 'male' | 'female';
    voiceId: string;
  } {
    return {
      language: this.currentLanguage,
      context: this.currentContext,
      gender: this.currentGender,
      voiceId: this.currentVoiceId
    };
  }

  /**
   * Start transcription-only mode
   */
  async startTranscriptionOnly(): Promise<void> {
    await this.ensureInitialized();

    try {
      console.log('[Orchestrator] Starting transcription-only mode...');
      this.currentMode = 'transcription-only';
      
      if (!this.audioCaptureService) {
        throw new Error('Audio capture service not initialized');
      }
      
      // 🎯 NEW: Emit mode change event to disable AI auto-responses
      voiceEventBus.emit('state.changed', { from: 'idle', to: 'transcription-only' });
      
      await this.audioCaptureService.startRecording();
      voiceEventBus.emit('audio.capture.started');
      
      console.log('[Orchestrator] ✅ Transcription-only mode started');
    } catch (error) {
      console.error('[Orchestrator] Failed to start transcription-only:', error);
      this.currentMode = 'full-conversation';
      throw error;
    }
  }

  /**
   * Stop transcription
   */
  stopTranscription(): void {
    console.log('[Orchestrator] Stopping transcription...');
    
    if (this.audioCaptureService) {
      this.audioCaptureService.stopRecording();
    }
    
    // 🎯 NEW: Emit mode change event to reset state
    voiceEventBus.emit('state.changed', { from: 'transcription-only', to: 'idle' });
  }

  /**
   * Start full voice conversation with welcome greeting
   */
  async startConversation(): Promise<void> {
    await this.ensureInitialized();

    // 🎯 FIX: Prevent multiple simultaneous starts
    if (this.isStartingConversation) {
      console.log('[Orchestrator] ⚠️ Conversation start already in progress, ignoring duplicate call');
      return;
    }

    try {
      this.isStartingConversation = true;
      console.log('[Orchestrator] 🚀 ========== STARTING FULL CONVERSATION ==========');
      this.currentMode = 'full-conversation';
      
      if (!this.audioCaptureService) {
        throw new Error('Audio capture service not initialized');
      }
      
      // 🎤 SPEAK WELCOME GREETING FIRST (and wait for it to complete)
      console.log('[Orchestrator] 🎤 Speaking welcome greeting...');
      await this.speakWelcomeGreeting();
      
      // 🎯 NOW start recording (after welcome is done)
      console.log('[Orchestrator] 🎙️ Starting audio recording...');
      await this.audioCaptureService.startRecording();
      voiceEventBus.emit('conversation.started');
      
      console.log('[Orchestrator] ✅ ========== CONVERSATION STARTED ==========');
    } catch (error) {
      console.error('[Orchestrator] ❌ Failed to start conversation:', error);
      throw error;
    } finally {
      this.isStartingConversation = false;
    }
  }

  /**
   * Stop voice conversation
   */
  stopConversation(): void {
    console.log('[Orchestrator] 🛑 ========== STOPPING CONVERSATION ==========');
    
    // 🎯 FIX: Stop all audio services immediately
    if (this.audioCaptureService) {
      this.audioCaptureService.stopRecording();
    }
    
    if (this.audioPlaybackService) {
      this.audioPlaybackService.stop();
    }
    
    if (this.ttsStreamingService) {
      // Cancel any pending TTS
      voiceEventBus.emit('tts.cancelled');
    }
    
    voiceEventBus.emit('conversation.ended');
    this.currentMode = 'full-conversation';
    this.isStartingConversation = false;
    this.isInWelcomePhase = false; // 🎯 Reset welcome phase
    
    // 🎯 FIX: Forcefully clear AI processing state
    if (this.aiResponseService) {
      // @ts-ignore - accessing private property for emergency cleanup
      this.aiResponseService.isProcessing = false;
    }
    
    console.log('[Orchestrator] ✅ ========== CONVERSATION STOPPED ==========');
  }

  /**
   * Handle playback started - PAUSE RECORDING to prevent echo
   */
  private handlePlaybackStarted(): void {
    if (this.currentMode === 'full-conversation' && this.audioCaptureService) {
      console.log('[Orchestrator] 🔇 AI speaking - pausing recording to prevent echo');
      this.audioCaptureService.stopRecording(); 
      // Note: We use stopRecording() because most browsers don't support true pausing of MediaRecorder 
      // without creating artifacts. We'll restart it cleanly when playback ends.
    }
  }

  /**
   * Handle playback ended - RESUME RECORDING
   */
  private async handlePlaybackEnded(): Promise<void> {
    if (this.currentMode === 'full-conversation' && this.audioCaptureService) {
      console.log('[Orchestrator] 🎤 AI finished - resuming recording');
      // Small delay to ensure audio bleed is gone
      setTimeout(async () => {
         // Check if we are still in conversation mode (user might have hung up during delay)
         if (this.currentMode === 'full-conversation') {
           try {
             await this.audioCaptureService?.startRecording();
           } catch (err) {
             console.error('[Orchestrator] Failed to resume recording:', err);
           }
         }
      }, 500);
    }
  }

  /**
   * Get current mode
   */
  getCurrentMode(): VoiceMode {
    return this.currentMode;
  }

  /**
   * Get current language
   */
  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  /**
   * Cleanup all resources
   */
  cleanup(): void {
    console.log('[Orchestrator] Cleanup called');
    
    this.audioCaptureService?.cleanup();
    this.transcriptionService?.cleanup();
    this.aiResponseService?.cleanup();
    this.ttsStreamingService?.cleanup();
    this.audioPlaybackService?.cleanup();
    
    this.isInitialized = false;
    this.initPromise = null;
  }
}