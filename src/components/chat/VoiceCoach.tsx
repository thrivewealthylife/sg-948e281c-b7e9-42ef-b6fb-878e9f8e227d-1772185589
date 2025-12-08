import { useState, useEffect, useRef } from 'react';
import { VoiceCoachOrchestrator } from '@/services/voice/voiceCoachOrchestrator';
import { voiceEventBus } from '@/services/voiceEventBus';
import { VOICE_PERSONAS, VoicePersona } from '@/services/voice/voiceSelectionService';
import { PILLAR_CONTEXTS, PillarContext } from '@/services/voice/advancedPromptingService';
import { SupportedLanguage } from '@/services/voice/languageDetectionService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Mic, MicOff, Volume2, Loader2, AlertCircle, Settings, Heart, Globe, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export function VoiceCoach() {
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState<string>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [aiResponse, setAiResponse] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  
  // New: Emotion, Language, Voice, Pillar states
  const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [currentVoice, setCurrentVoice] = useState<VoicePersona>(VOICE_PERSONAS['sarah-calm']);
  const [currentPillar, setCurrentPillar] = useState<PillarContext>(PILLAR_CONTEXTS['general']);
  const [suggestedPillar, setSuggestedPillar] = useState<{ suggested: string; confidence: number } | null>(null);
  
  const orchestratorRef = useRef<VoiceCoachOrchestrator | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Orchestrator on mount
  useEffect(() => {
    orchestratorRef.current = new VoiceCoachOrchestrator(currentLanguage);
    
    // Set initial context
    orchestratorRef.current.setContext(PILLAR_CONTEXTS['general'].systemPrompt);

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
      setCurrentVoice(data.persona);
    };

    // New: Pillar switched
    const handlePillarSwitched = (data: any) => {
      setCurrentPillar(data.pillar);
      setSuggestedPillar(null);
    };

    // New: Pillar suggested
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
    voiceEventBus.on('ai.error', handleAiError);
    voiceEventBus.on('tts.started', handleTtsStarted);
    voiceEventBus.on('playback.started', handlePlaybackStarted);
    voiceEventBus.on('playback.ended', handlePlaybackEnded);
    voiceEventBus.on('emotion.detected', handleEmotionDetected);
    voiceEventBus.on('language.detected', handleLanguageDetected);
    voiceEventBus.on('voice.changed', handleVoiceChanged);
    voiceEventBus.on('pillar.switched', handlePillarSwitched);
    voiceEventBus.on('pillar.suggested', handlePillarSuggested);

    return () => {
      voiceEventBus.off('transcription.started', handleTranscriptionStarted);
      voiceEventBus.off('transcription.completed', handleTranscriptionCompleted);
      voiceEventBus.off('transcription.error', handleTranscriptionError);
      voiceEventBus.off('ai.thinking', handleAiThinking);
      voiceEventBus.off('ai.chunk', handleAiChunk);
      voiceEventBus.off('ai.completed', handleAiCompleted);
      voiceEventBus.off('ai.error', handleAiError);
      voiceEventBus.off('tts.started', handleTtsStarted);
      voiceEventBus.off('playback.started', handlePlaybackStarted);
      voiceEventBus.off('playback.ended', handlePlaybackEnded);
      voiceEventBus.off('emotion.detected', handleEmotionDetected);
      voiceEventBus.off('language.detected', handleLanguageDetected);
      voiceEventBus.off('voice.changed', handleVoiceChanged);
      voiceEventBus.off('pillar.switched', handlePillarSwitched);
      voiceEventBus.off('pillar.suggested', handlePillarSuggested);
    };
  }, []);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiResponse]);

  const toggleRecording = async () => {
    if (!orchestratorRef.current) return;

    if (isRecording) {
      orchestratorRef.current.stopConversation();
      setIsRecording(false);
    } else {
      try {
        setError(null);
        await orchestratorRef.current.startConversation();
        setIsRecording(true);
        setStatus('listening');
      } catch (err) {
        console.error('Failed to start recording:', err);
        setError('Could not access microphone');
        setStatus('error');
      }
    }
  };

  const handleVoiceChange = (voiceId: string) => {
    const newVoice = VOICE_PERSONAS[voiceId];
    if (newVoice) {
      setCurrentVoice(newVoice);
      // Voice selection service will handle the switch via events
    }
  };

  const handleLanguageChange = (language: SupportedLanguage) => {
    orchestratorRef.current?.setLanguage(language);
  };

  const handlePillarChange = (pillarId: string) => {
    const newPillar = PILLAR_CONTEXTS[pillarId];
    if (newPillar && orchestratorRef.current) {
      setCurrentPillar(newPillar);
      orchestratorRef.current.setContext(newPillar.systemPrompt);
      setSuggestedPillar(null);
    }
  };

  const acceptPillarSuggestion = () => {
    if (suggestedPillar) {
      const pillarId = Object.keys(PILLAR_CONTEXTS).find(
        (key) => PILLAR_CONTEXTS[key].name === suggestedPillar.suggested
      );
      if (pillarId) {
        handlePillarChange(pillarId);
      }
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

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="h-6 w-6 text-primary" />
              AI Voice Coach
            </CardTitle>
            <CardDescription>Have a natural conversation with your AI coach</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={cn("text-white transition-all duration-300", getStatusColor())}>
              {getStatusText()}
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
                    <Select value={currentVoice.id} onValueChange={handleVoiceChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(VOICE_PERSONAS).map((voice) => (
                          <SelectItem key={voice.id} value={voice.id}>
                            {voice.name} - {voice.description}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Current: {currentVoice.tone} tone, {currentVoice.gender}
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

                  {/* Pillar Selection */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Coaching Pillar</label>
                    <Select value={currentPillar.id} onValueChange={handlePillarChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(PILLAR_CONTEXTS).map((pillar) => (
                          <SelectItem key={pillar.id} value={pillar.id}>
                            {pillar.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Focus: {currentPillar.focusAreas.join(', ')}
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

          {/* Pillar Badge */}
          <Badge variant="secondary">
            <Brain className="h-3 w-3 mr-1" />
            {currentPillar.name}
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
                <p>Tap the microphone to start talking.</p>
                <p className="text-sm mt-2">Try: &quot;{currentPillar.conversationStarters[0]}&quot;</p>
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

        {/* Controls */}
        <div className="flex justify-center pt-2">
          <Button
            size="lg"
            variant={isRecording ? "destructive" : "default"}
            className={cn(
              "rounded-full h-16 w-16 shadow-xl transition-all duration-300 transform hover:scale-105", 
              isRecording && "ring-4 ring-destructive/30"
            )}
            onClick={toggleRecording}
          >
            {isRecording ? (
              <MicOff className="h-8 w-8" />
            ) : status === 'thinking' || status === 'speaking' ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </Button>
        </div>
        
        <div className="text-center text-xs text-muted-foreground">
          {isRecording ? "Tap to stop recording" : "Tap to speak"}
        </div>
      </CardContent>
    </Card>
  );
}