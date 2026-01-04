import { useState, useEffect, useRef } from 'react';
import { VoiceCoachOrchestrator } from '@/services/voice/voiceCoachOrchestrator';
import { voiceEventBus } from '@/services/voiceEventBus';
import { SupportedLanguage } from '@/services/voice/languageDetectionService';
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Mic, Volume2, Loader2, AlertCircle, Settings, Heart, Globe, Brain, Phone, PhoneOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { MeditationPicker } from './MeditationPicker';
import { MeditationMiniPlayer } from './MeditationMiniPlayer';
import { LiveConversationMode } from './LiveConversationMode';
import type { MeditationItem } from '@/services/contentLibraryService';
import { supabase } from '@/integrations/supabase/client';

// Context options for coaching
const CONTEXT_OPTIONS = {
  conversation: { id: 'conversation', name: 'Conversation', description: 'Quick, natural dialogue', icon: '💬' },
  coaching: { id: 'coaching', name: 'Coaching', description: 'Encouraging, motivational', icon: '🎯' },
  meditation: { id: 'meditation', name: 'Meditation', description: 'Calm, slow, soothing', icon: '🧘' },
  general: { id: 'general', name: 'General', description: 'Comprehensive coaching', icon: '💡' },
  exercise: { id: 'exercise', name: 'Exercise', description: 'Energetic, motivating', icon: '💪' },
  sleep: { id: 'sleep', name: 'Sleep', description: 'Soothing, relaxing', icon: '😴' },
} as const;

export function VoiceCoach() {
  const { toast } = useToast();
  const { user } = useUniversalAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [isLiveCall, setIsLiveCall] = useState(false);
  const [status, setStatus] = useState<string>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [aiResponse, setAiResponse] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  
  // Voice and context configuration
  const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [currentVoiceId, setCurrentVoiceId] = useState<string>('');
  const [currentContext, setCurrentContext] = useState<string>('conversation');
  const [contextSwitchAnimation, setContextSwitchAnimation] = useState(false);
  const [currentGender, setCurrentGender] = useState<'male' | 'female'>('female');
  const [suggestedPillar, setSuggestedPillar] = useState<{ suggested: string; confidence: number } | null>(null);
  
  // Load voices from database
  const [availableVoices, setAvailableVoices] = useState<Array<{
    id: string;
    voice_id: string;
    voice_name: string;
    voice_description: string | null;
    language: string;
    gender: string;
    agent_id: string | null;
  }>>([]);
  const [loadingVoices, setLoadingVoices] = useState(true);
  
  // Meditation picker state
  const [showMeditationPicker, setShowMeditationPicker] = useState(false);
  const [meditationOptions, setMeditationOptions] = useState<MeditationItem[]>([]);
  const [meditationReasoning, setMeditationReasoning] = useState<string>('');
  
  // Mini player state
  const [playingMeditation, setPlayingMeditation] = useState<MeditationItem | null>(null);
  
  const orchestratorRef = useRef<VoiceCoachOrchestrator | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load voices from voice_profiles table
  useEffect(() => {
    const loadVoices = async () => {
      try {
        setLoadingVoices(true);
        
        const { data, error } = await supabase
          .from('voice_profiles')
          .select('*')
          .eq('is_active', true)
          .order('language', { ascending: true })
          .order('gender', { ascending: true });

        if (error) {
          console.error('[VoiceCoach] Error loading voices:', error);
          return;
        }

        if (data && data.length > 0) {
          setAvailableVoices(data);
          
          // Set default voice (first available for current language and gender)
          const defaultVoice = data.find(
            v => v.language === currentLanguage && v.gender === currentGender
          ) || data[0];
          
          if (defaultVoice) {
            setCurrentVoiceId(defaultVoice.voice_id);
            console.log('[VoiceCoach] Default voice set:', defaultVoice.voice_name);
          }
        }
      } catch (error) {
        console.error('[VoiceCoach] Failed to load voices:', error);
      } finally {
        setLoadingVoices(false);
      }
    };

    loadVoices();
  }, []);

  // Initialize Orchestrator on mount
  useEffect(() => {
    const initOrchestrator = async () => {
      try {
        setIsInitializing(true);
        setError(null);
        
        orchestratorRef.current = new VoiceCoachOrchestrator(currentLanguage, currentGender);
        
        // Wait for initialization
        await orchestratorRef.current.initPromise;
        
        // Set initial context
        orchestratorRef.current.setContext('general');
        
        setIsInitializing(false);
        console.log('[VoiceCoach] ✅ Orchestrator initialized successfully');
      } catch (err) {
        console.error('[VoiceCoach] ❌ Orchestrator initialization failed:', err);
        setError('Failed to initialize voice coach. Please refresh the page.');
        setIsInitializing(false);
      }
    };

    initOrchestrator();

    return () => {
      orchestratorRef.current?.cleanup();
    };
  }, []);

  // Subscribe to events
  useEffect(() => {
    const handleTranscriptionStarted = () => {
      setStatus('transcribing');
      setError(null);
    };

    const handleTranscriptionCompleted = ({ text }: { text: string }) => {
      setTranscript(text);
      setMessages(prev => [...prev, { role: 'user', content: text }]);
      setStatus('thinking');
    };

    const handleTranscriptionError = (err: Error) => {
      setStatus('error');
      setError(`Transcription failed: ${err.message}`);
      setIsRecording(false);
    };

    const handleAiThinking = () => {
      setStatus('thinking');
      setAiResponse('');
    };

    const handleAiChunk = ({ text }: { text: string }) => {
      setAiResponse(prev => prev + text);
    };

    const handleAiCompleted = ({ fullText }: { fullText: string }) => {
      setMessages(prev => [...prev, { role: 'assistant', content: fullText }]);
      setAiResponse('');
    };

    // Handle meditation metadata
    const handleAiMetadata = (data: any) => {
      console.log('[VoiceCoach] ========== AI METADATA RECEIVED ==========');
      console.log('[VoiceCoach] Full data:', JSON.stringify(data, null, 2));
      
      // Check for meditation picker action - handle both formats
      const action = data.metadata?.action || data.uiAction?.type;
      const payload = data.metadata?.payload || data.uiAction?.payload;
      
      console.log('[VoiceCoach] 🔍 Extracted:', { action, hasPayload: !!payload });
      
      if (action === 'show_meditation_picker' && payload) {
        const { meditations, reasoning } = payload;
        console.log('[VoiceCoach] 🎨 ========== SHOWING MEDITATION PICKER ==========');
        console.log('[VoiceCoach] 🎨 Meditations count:', meditations?.length);
        console.log('[VoiceCoach] 🎨 Reasoning:', reasoning);
        
        if (meditations && Array.isArray(meditations)) {
          setMeditationOptions(meditations);
          setMeditationReasoning(reasoning || 'Selected meditations for you');
          setShowMeditationPicker(true);
          console.log('[VoiceCoach] ✅ Meditation picker state updated');
        } else {
          console.error('[VoiceCoach] ❌ Invalid meditations data:', meditations);
        }
      } else {
        console.log('[VoiceCoach] ℹ️ Not a meditation picker action');
      }
    };

    const handleAiError = (err: Error) => {
      setStatus('error');
      setError(`AI Error: ${err.message}`);
    };

    const handleTtsStarted = () => setStatus('synthesizing');
    
    const handlePlaybackStarted = () => setStatus('speaking');
    
    const handlePlaybackEnded = () => setStatus('idle');

    // New: Emotion detection
    const handleEmotionDetected = (data: any) => {
      setCurrentEmotion({ emotion: data.emotion, confidence: data.confidence });
    };

    // New: Language detection
    const handleLanguageDetected = (data: any) => {
      setCurrentLanguage(data.language);
    };

    // New: Voice changed
    const handleVoiceChanged = (data: any) => {
      console.log('[VoiceCoach] Voice changed event:', data);
    };

    // New: Context switched
    const handleContextSwitched = (data: any) => {
      console.log('[VoiceCoach] Context switched:', data);
      setCurrentContext(data.context);
      setSuggestedPillar(null);
      
      // Trigger animation
      setContextSwitchAnimation(true);
      setTimeout(() => setContextSwitchAnimation(false), 2000);
    };

    // New: Pillar suggested (keeping for potential future use)
    const handlePillarSuggested = (data: any) => {
      setSuggestedPillar({ suggested: data.suggested, confidence: data.confidence });
    };

    // Attach listeners
    voiceEventBus.on('transcription.started', handleTranscriptionStarted);
    voiceEventBus.on('transcription.completed', handleTranscriptionCompleted);
    voiceEventBus.on('transcription.error', handleTranscriptionError);
    voiceEventBus.on('ai.thinking', handleAiThinking);
    voiceEventBus.on('ai.chunk', handleAiChunk);
    voiceEventBus.on('ai.completed', handleAiCompleted);
    voiceEventBus.on('ai.metadata', handleAiMetadata);
    voiceEventBus.on('ai.error', handleAiError);
    voiceEventBus.on('tts.started', handleTtsStarted);
    voiceEventBus.on('playback.started', handlePlaybackStarted);
    voiceEventBus.on('playback.ended', handlePlaybackEnded);
    voiceEventBus.on('emotion.detected', handleEmotionDetected);
    voiceEventBus.on('language.detected', handleLanguageDetected);
    voiceEventBus.on('voice.changed', handleVoiceChanged);
    voiceEventBus.on('pillar.switched', handleContextSwitched);
    voiceEventBus.on('pillar.suggested', handlePillarSuggested);

    return () => {
      voiceEventBus.off('transcription.started', handleTranscriptionStarted);
      voiceEventBus.off('transcription.completed', handleTranscriptionCompleted);
      voiceEventBus.off('transcription.error', handleTranscriptionError);
      voiceEventBus.off('ai.thinking', handleAiThinking);
      voiceEventBus.off('ai.chunk', handleAiChunk);
      voiceEventBus.off('ai.completed', handleAiCompleted);
      voiceEventBus.off('ai.metadata', handleAiMetadata);
      voiceEventBus.off('ai.error', handleAiError);
      voiceEventBus.off('tts.started', handleTtsStarted);
      voiceEventBus.off('playback.started', handlePlaybackStarted);
      voiceEventBus.off('playback.ended', handlePlaybackEnded);
      voiceEventBus.off('emotion.detected', handleEmotionDetected);
      voiceEventBus.off('language.detected', handleLanguageDetected);
      voiceEventBus.off('voice.changed', handleVoiceChanged);
      voiceEventBus.off('pillar.switched', handleContextSwitched);
      voiceEventBus.off('pillar.suggested', handlePillarSuggested);
    };
  }, []);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiResponse]);

  // Handle voice-to-text (microphone button)
  const toggleRecording = async () => {
    if (!orchestratorRef.current) {
      setError('Voice coach not initialized');
      return;
    }

    if (isRecording) {
      orchestratorRef.current.stopConversation();
      setIsRecording(false);
    } else {
      try {
        if (!user) {
          setError('User not authenticated');
          return;
        }
        setError(null);
        // Start voice-to-text recording (NOT live call)
        console.log('[VoiceCoach] Starting voice-to-text recording...');
        // TODO: Implement voice-to-text only mode
        toast({
          title: "Voice-to-Text",
          description: "Microphone will transcribe your speech to text",
          duration: 2000
        });
        setIsRecording(true);
        setStatus('listening');
      } catch (err) {
        console.error('Failed to start recording:', err);
        setError('Could not access microphone. Please check your permissions.');
        setStatus('error');
      }
    }
  };

  // Handle live call (phone button) - Uses ElevenLabs Agent
  const toggleLiveCall = async () => {
    if (!orchestratorRef.current) {
      setError('Voice coach not initialized');
      return;
    }

    if (isLiveCall) {
      // End live call
      console.log('[VoiceCoach] 📞 Ending live call...');
      orchestratorRef.current.stopConversation();
      setIsLiveCall(false);
      setStatus('idle');
    } else {
      try {
        if (!user) {
          setError('User not authenticated');
          return;
        }

        // Check if current voice has agent_id
        const currentVoice = availableVoices.find(v => v.voice_id === currentVoiceId);
        if (!currentVoice?.agent_id) {
          setError('No ElevenLabs agent configured for this voice. Please configure in Admin → Voice Management.');
          toast({
            title: "⚠️ Agent Not Configured",
            description: "Please set up an ElevenLabs agent in Voice Management settings",
            variant: "destructive",
            duration: 5000
          });
          return;
        }

        setError(null);
        console.log('[VoiceCoach] 📞 Starting live call with ElevenLabs agent...');
        
        // Start live conversation with ElevenLabs agent
        await orchestratorRef.current.startConversation(
          user.id, 
          null, // Thread ID
          user.email?.split('@')[0] || "Friend" // User Name
        );
        
        setIsLiveCall(true);
        setStatus('speaking');
        
        toast({
          title: "📞 Live Call Started",
          description: "Connected to your TWL AI Coach",
          duration: 2000
        });
      } catch (err) {
        console.error('[VoiceCoach] Failed to start live call:', err);
        setError('Could not start live call. Please check your microphone permissions and internet connection.');
        setStatus('error');
      }
    }
  };

  const handleVoiceChange = (voiceId: string) => {
    const voice = availableVoices.find(v => v.voice_id === voiceId);
    if (voice && orchestratorRef.current) {
      setCurrentVoiceId(voiceId);
      setCurrentLanguage(voice.language as SupportedLanguage);
      setCurrentGender(voice.gender as 'male' | 'female');
      
      // Update orchestrator with new voice settings
      orchestratorRef.current.setLanguage(voice.language as SupportedLanguage);
      orchestratorRef.current.setGender(voice.gender as 'male' | 'female');
      
      console.log('[VoiceCoach] Voice changed to:', voice.voice_name);
    }
  };

  const handleLanguageChange = (language: SupportedLanguage) => {
    orchestratorRef.current?.setLanguage(language);
    setCurrentLanguage(language);
  };

  const handleContextChange = (contextId: string) => {
    if (orchestratorRef.current) {
      setCurrentContext(contextId);
      orchestratorRef.current.setContext(contextId);
      setSuggestedPillar(null);
      
      // Trigger animation
      setContextSwitchAnimation(true);
      setTimeout(() => setContextSwitchAnimation(false), 2000);
      
      // Show toast feedback
      const contextInfo = CONTEXT_OPTIONS[contextId as keyof typeof CONTEXT_OPTIONS];
      if (contextInfo) {
        toast({
          title: `${contextInfo.icon} ${contextInfo.name} Mode`,
          description: contextInfo.description,
          duration: 2000
        });
      }
    }
  };

  const acceptPillarSuggestion = () => {
    if (suggestedPillar) {
      handleContextChange(suggestedPillar.suggested);
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'listening': return 'bg-red-500 animate-pulse';
      case 'transcribing': return 'bg-yellow-500';
      case 'thinking': return 'bg-purple-500 animate-pulse';
      case 'speaking': return 'bg-green-500 animate-pulse';
      case 'error': return 'bg-destructive';
      default: return 'bg-slate-500';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'listening': return 'Listening...';
      case 'transcribing': return 'Transcribing...';
      case 'thinking': return 'Thinking...';
      case 'synthesizing': return 'Preparing Voice...';
      case 'speaking': return 'Speaking...';
      case 'error': return 'Error';
      default: return 'Ready';
    }
  };

  const getEmotionColor = () => {
    if (!currentEmotion) return 'bg-slate-500';
    switch (currentEmotion.emotion) {
      case 'happy': return 'bg-yellow-500';
      case 'excited': return 'bg-orange-500';
      case 'calm': return 'bg-blue-500';
      case 'sad': return 'bg-indigo-500';
      case 'anxious': return 'bg-purple-500';
      case 'stressed': return 'bg-red-500';
      case 'frustrated': return 'bg-pink-500';
      default: return 'bg-slate-500';
    }
  };

  // Handle meditation selection
  const handleMeditationSelect = async (meditation: MeditationItem) => {
    console.log('[VoiceCoach] Meditation selected:', meditation.title);
    setShowMeditationPicker(false);
    
    // Add user message
    setMessages(prev => [...prev, { 
      role: 'user', 
      content: meditation.title 
    }]);
    
    // Add AI confirmation
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: `Great choice! Starting ${meditation.title} now. Find a comfortable position and close your eyes when you're ready.`
    }]);
    
    // Start playback in mini player
    if (meditation.audio_url) {
      console.log('[VoiceCoach] 🎵 Starting meditation playback');
      setPlayingMeditation(meditation);
    } else {
      console.warn('[VoiceCoach] ⚠️ No audio for meditation');
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "This meditation doesn't have audio available yet."
      }]);
    }
  };
  
  // Handle mini player close
  const handleMiniPlayerClose = () => {
    console.log('[VoiceCoach] 🛑 Meditation stopped');
    setPlayingMeditation(null);
    
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: "How was that meditation? Would you like to explore another practice?"
    }]);
  };

  // Get current voice name for display
  const currentVoiceName = availableVoices.find(v => v.voice_id === currentVoiceId)?.voice_name || 'Loading...';
  const hasAgentConfigured = availableVoices.find(v => v.voice_id === currentVoiceId)?.agent_id;

  return (
    <>
      {/* Show fullscreen live call mode when active */}
      {isLiveCall && (
        <LiveConversationMode
          isActive={isLiveCall}
          onEndCall={toggleLiveCall}
          coachName={currentVoiceName}
          coachGender={currentGender}
          voiceStatus={status as "idle" | "listening" | "thinking" | "speaking"}
        />
      )}

      {/* Main Voice Coach Card - Hidden during live call */}
      <Card className={cn("w-full max-w-2xl mx-auto shadow-lg", isLiveCall && "hidden")}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Volume2 className="h-6 w-6 text-primary" />
                AI Voice Coach
              </CardTitle>
              <CardDescription>
                Voice-to-text or live calls with ElevenLabs Agent
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={cn("text-white transition-all duration-300", getStatusColor())}>
                {isInitializing ? 'Initializing...' : getStatusText()}
              </Badge>
              
              {/* Settings Sheet */}
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Settings className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Voice Coach Settings</SheetTitle>
                    <SheetDescription>
                      Customize your coaching experience
                    </SheetDescription>
                  </SheetHeader>
                  <div className="space-y-6 py-6">
                    {/* Voice Selection */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Voice Persona</label>
                      {loadingVoices ? (
                        <div className="flex items-center gap-2 p-3 border rounded-md">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm text-muted-foreground">Loading voices...</span>
                        </div>
                      ) : availableVoices.length === 0 ? (
                        <div className="p-3 border rounded-md text-sm text-muted-foreground">
                          No voices configured. Please set up voices in Admin → Voice Management.
                        </div>
                      ) : (
                        <Select value={currentVoiceId} onValueChange={handleVoiceChange}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {availableVoices.map((voice) => (
                              <SelectItem key={voice.id} value={voice.voice_id}>
                                {voice.voice_name} - {voice.voice_description || `${voice.language.toUpperCase()} ${voice.gender}`}
                                {voice.agent_id && ' 📞'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {currentVoiceId ? (
                          <>
                            Current: {currentVoiceName} ({currentGender})
                            {hasAgentConfigured ? ' 📞 Live call ready' : ' ⚠️ No agent configured'}
                          </>
                        ) : (
                          'No voice selected'
                        )}
                      </p>
                    </div>

                    {/* Language Selection */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Language</label>
                      <Select value={currentLanguage} onValueChange={(val) => handleLanguageChange(val as SupportedLanguage)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en">English</SelectItem>
                          <SelectItem value="fr">Français</SelectItem>
                          <SelectItem value="es">Español</SelectItem>
                          <SelectItem value="ar">العربية</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Context Selection */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Coaching Context</label>
                      <Select value={currentContext} onValueChange={handleContextChange}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.values(CONTEXT_OPTIONS).map((context) => (
                            <SelectItem key={context.id} value={context.id}>
                              {context.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        {CONTEXT_OPTIONS[currentContext as keyof typeof CONTEXT_OPTIONS].description}
                      </p>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Context Indicators */}
          <div className="flex flex-wrap gap-2 mt-4">
            {/* Emotion Badge */}
            {currentEmotion && (
              <Badge variant="secondary" className={cn("text-white", getEmotionColor())}>
                <Heart className="h-3 w-3 mr-1" />
                {currentEmotion.emotion} ({Math.round(currentEmotion.confidence * 100)}%)
              </Badge>
            )}

            {/* Language Badge */}
            <Badge variant="secondary">
              <Globe className="h-3 w-3 mr-1" />
              {currentLanguage.toUpperCase()}
            </Badge>

            {/* Voice Badge */}
            <Badge variant="secondary">
              <Volume2 className="h-3 w-3 mr-1" />
              {currentVoiceName}
            </Badge>

            {/* Context Badge with Animation */}
            <Badge 
              variant="secondary" 
              className={cn(
                "transition-all duration-300",
                contextSwitchAnimation && "ring-2 ring-primary ring-offset-2 scale-110"
              )}
            >
              <Brain className="h-3 w-3 mr-1" />
              <span className="mr-1">
                {CONTEXT_OPTIONS[currentContext as keyof typeof CONTEXT_OPTIONS]?.icon || '💡'}
              </span>
              {CONTEXT_OPTIONS[currentContext as keyof typeof CONTEXT_OPTIONS]?.name || 'General'}
            </Badge>
          </div>

          {/* Pillar Suggestion */}
          <AnimatePresence>
            {suggestedPillar && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-md border border-blue-200 dark:border-blue-800"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-blue-900 dark:text-blue-100">
                    💡 Detected topic: <strong>{suggestedPillar.suggested}</strong>
                  </p>
                  <Button size="sm" variant="outline" onClick={acceptPillarSuggestion}>
                    Switch
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Messages Area */}
          <ScrollArea className="h-[400px] w-full rounded-md border p-4 bg-slate-50 dark:bg-slate-900/50">
            <div className="flex flex-col gap-4">
              {messages.length === 0 && !aiResponse && (
                <div className="text-center text-muted-foreground py-10">
                  <div className="space-y-4">
                    <Phone className="h-16 w-16 mx-auto text-primary/50" />
                    <div>
                      <p className="font-medium">Ready to start?</p>
                      <p className="text-sm mt-2">📞 <strong>Live Call</strong>: Real-time conversation with AI coach</p>
                      <p className="text-sm mt-1">🎤 <strong>Voice-to-Text</strong>: Transcribe your speech to chat</p>
                    </div>
                  </div>
                </div>
              )}
              
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex w-max max-w-[80%] flex-col gap-2 rounded-lg px-3 py-2 text-sm",
                    msg.role === "user"
                      ? "ml-auto bg-primary text-primary-foreground"
                      : "bg-muted"
                  )}
                >
                  {msg.content}
                </motion.div>
              ))}
              
              {/* Streaming Response */}
              {aiResponse && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex w-max max-w-[80%] flex-col gap-2 rounded-lg px-3 py-2 text-sm bg-muted"
                >
                  <span className="flex gap-1">
                    {aiResponse}
                    <span className="w-1.5 h-4 bg-primary/50 animate-pulse inline-block ml-1"/>
                  </span>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Error Display */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 text-destructive bg-destructive/10 p-3 rounded-md text-sm"
              >
                <AlertCircle className="h-4 w-4" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Controls - Two Buttons Side by Side */}
          <div className="flex justify-center gap-4 pt-2">
            {/* Live Call Button (Phone Icon) */}
            <div className="flex flex-col items-center gap-2">
              <Button
                size="lg"
                variant={isLiveCall ? "destructive" : "default"}
                className={cn(
                  "rounded-full h-16 w-16 shadow-xl transition-all duration-300 transform hover:scale-105",
                  isLiveCall && "ring-4 ring-destructive/30",
                  !hasAgentConfigured && "opacity-50 cursor-not-allowed"
                )}
                onClick={toggleLiveCall}
                disabled={isInitializing || isRecording || !hasAgentConfigured}
                title={hasAgentConfigured ? "Start live call" : "No agent configured"}
              >
                {isLiveCall ? (
                  <PhoneOff className="h-8 w-8" />
                ) : (
                  <Phone className="h-8 w-8" />
                )}
              </Button>
              <span className="text-xs text-muted-foreground">Live Call</span>
            </div>

            {/* Voice-to-Text Button (Microphone Icon) */}
            <div className="flex flex-col items-center gap-2">
              <Button
                size="lg"
                variant={isRecording ? "destructive" : "secondary"}
                className={cn(
                  "rounded-full h-16 w-16 shadow-xl transition-all duration-300 transform hover:scale-105",
                  isRecording && "ring-4 ring-destructive/30"
                )}
                onClick={toggleRecording}
                disabled={isInitializing || isLiveCall}
              >
                {isRecording ? (
                  <Mic className="h-8 w-8" />
                ) : (
                  <Mic className="h-8 w-8" />
                )}
              </Button>
              <span className="text-xs text-muted-foreground">Voice-to-Text</span>
            </div>
          </div>
          
          <div className="text-center text-xs text-muted-foreground space-y-1">
            {isInitializing ? (
              <p>Connecting to voice services...</p>
            ) : isLiveCall ? (
              <p>Live call in progress - Tap phone to end</p>
            ) : isRecording ? (
              <p>Recording voice - Tap mic to stop</p>
            ) : (
              <>
                <p>📞 <strong>Live Call</strong>: Real-time AI coach conversation {!hasAgentConfigured && '(setup required)'}</p>
                <p>🎤 <strong>Voice-to-Text</strong>: Transcribe speech to chat messages</p>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Meditation Picker Overlay */}
      {showMeditationPicker && (
        <MeditationPicker
          meditations={meditationOptions}
          reasoning={meditationReasoning}
          onSelect={handleMeditationSelect}
          onClose={() => setShowMeditationPicker(false)}
        />
      )}
      
      {/* Meditation Mini Player */}
      {playingMeditation && (
        <MeditationMiniPlayer
          meditation={playingMeditation}
          onClose={handleMiniPlayerClose}
        />
      )}
    </>
  );
}