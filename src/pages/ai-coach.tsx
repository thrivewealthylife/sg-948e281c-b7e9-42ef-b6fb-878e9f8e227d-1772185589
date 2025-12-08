import { useState, useEffect, useCallback, useRef } from "react";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage as ServiceMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi, Heart, Globe, Brain, Settings } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRouter } from "next/router";
import { voiceChatService } from "@/services/voiceChatService";
import { hybridTtsService, TTSPreferences } from "@/services/hybridTtsService";
import { unifiedAIBrain, CoachingTask } from "@/services/unifiedAIBrain";
import { StreamAdapter } from "@/lib/stream-adapter";
import { useI18n } from "@/contexts/I18nContext";
import { VoiceCoachOrchestrator } from "@/services/voice/voiceCoachOrchestrator";
import { voiceEventBus } from "@/services/voiceEventBus";
import { VOICE_PERSONAS, VoicePersona } from "@/services/voice/voiceSelectionService";
import { PILLAR_CONTEXTS, PillarContext } from "@/services/voice/advancedPromptingService";
import { SupportedLanguage } from "@/services/voice/languageDetectionService";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export type AICoachMessage = Omit<UIMessage, "role"> & {
  role: ServiceMessage["role"];
  timestamp?: string;
};

export default function AICoachPage() {
  const router = useRouter();
  const { user, profile } = useUniversalAuth();
  const { language } = useI18n();
  const chatPrefs = useChatPreferences();
  const [messages, setMessages] = useState<AICoachMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingDuration, setLoadingDuration] = useState(0);
  const [showSlowWarning, setShowSlowWarning] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  
  // NEW: Advanced voice feature states
  const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [currentVoice, setCurrentVoice] = useState<VoicePersona>(VOICE_PERSONAS['sarah-calm']);
  const [currentPillar, setCurrentPillar] = useState<PillarContext>(PILLAR_CONTEXTS['general']);
  const [suggestedPillar, setSuggestedPillar] = useState<{ suggested: string; confidence: number } | null>(null);
  const [isVoiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  
  const [currentExercise, setCurrentExercise] = useState<CoachingTask | null>(null);
  const [showActionButtons, setShowActionButtons] = useState(false);
  const [actionButtonType, setActionButtonType] = useState<'exercise-followup' | 'redirect' | null>(null);
  
  const orchestratorRef = useRef<VoiceCoachOrchestrator | null>(null);
  const voiceChatInitialized = useRef(false);
  const pendingTranscript = useRef("");
  const transcriptTimeout = useRef<number | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messageQueueRef = useRef<string[]>([]);
  const isProcessingRef = useRef(false);

  useEffect(() => {
    if (!isLoading) {
      setLoadingDuration(0);
      setShowSlowWarning(false);
      return;
    }

    const startTime = Date.now();
    const interval = setInterval(() => {
      const duration = Math.floor((Date.now() - startTime) / 1000);
      setLoadingDuration(duration);

      if (duration >= 10) {
        setShowSlowWarning(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isLoading]);

  const handleSendMessage = useCallback(
    async (message: string) => {
      if (!message.trim() || !user || !profile) return;

      if (abortControllerRef.current) {
        console.log("[AI Coach] Cancelling previous request");
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }

      if (isProcessingRef.current) {
        console.log("[AI Coach] Request queued:", message.substring(0, 50));
        messageQueueRef.current.push(message);
        return;
      }

      isProcessingRef.current = true;

      const userMessage: AICoachMessage = {
        role: "user",
        content: message,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMessage]);
      
      const assistantPlaceholder: AICoachMessage = {
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantPlaceholder]);
      
      setInput("");
      setIsLoading(true);
      setShowSlowWarning(false);
      setConnectionError(null);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      
      // Simple check: Is voice chat currently active?
      const isVoiceActive = voiceChatService.getState() === "listening";
      let voiceStreamAdapter: StreamAdapter | null = null;

      console.log("[AI Coach] Voice active:", isVoiceActive);

      try {
        // If voice is active, setup TTS streaming
        if (isVoiceActive) {
          console.log("[AI Coach] Setting up voice streaming...");
          voiceStreamAdapter = new StreamAdapter();
          
          // Start TTS streaming (non-blocking)
          voiceChatService.streamAIResponse(voiceStreamAdapter, undefined, message)
            .catch(err => console.error("[AI Coach] TTS error:", err));
        }

        // Call AI brain with streaming
        let accumulatedResponse = "";
        
        const response = await unifiedAIBrain.processMessage(
          message, 
          user.id,
          {
            useStreaming: true,
            language,
            onChunk: (chunk) => {
              if (abortController.signal.aborted) return;
              
              accumulatedResponse += chunk;
              
              // Update UI
              setMessages((prev) => {
                const newMessages = [...prev];
                const lastMsg = newMessages[newMessages.length - 1];
                if (lastMsg.role === "assistant") {
                  lastMsg.content = accumulatedResponse;
                }
                return newMessages;
              });
              
              // Send to voice if active
              if (voiceStreamAdapter && isVoiceActive) {
                voiceStreamAdapter.push(chunk);
              }
            },
            onTaskDetected: (task, confidence) => {
              console.log(`[AI Coach] Task: ${task}`);
              setCurrentExercise(task);
            },
            onExerciseComplete: (exerciseType) => {
              console.log(`[AI Coach] Exercise complete: ${exerciseType}`);
              setShowActionButtons(true);
              setActionButtonType('exercise-followup');
              setCurrentExercise(null);
            }
          }
        );

        if (abortController.signal.aborted) {
          if (voiceStreamAdapter) {
            voiceStreamAdapter.close();
          }
          return;
        }

        // Close voice stream
        if (voiceStreamAdapter) {
          voiceStreamAdapter.close();
        }

        const finalMessage = response.message || accumulatedResponse || "I apologize, but I didn't receive a complete response. Please try again.";

        // Final update
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.role === "assistant") {
            lastMsg.content = finalMessage;
          }
          return newMessages;
        });
        
        if (response.metadata?.redirectToDailyProgram) {
          setTimeout(() => {
            console.log("[AI Coach] Redirecting to daily program...");
            router.push("/today");
          }, 3000);
        }
        
        setConnectionError(null);

      } catch (error) {
        if (voiceStreamAdapter) {
          voiceStreamAdapter.close();
        }
        
        if (abortController.signal.aborted) {
          return;
        }
        
        console.error("[AI Coach] Error:", error);

        let errorContent = "I'm having trouble connecting right now. Please try again in a moment.";
        if (error instanceof Error) {
           errorContent = error.message;
        }

        setConnectionError(errorContent);
        
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.role === "assistant") {
            lastMsg.content = errorContent;
          }
          return newMessages;
        });
      } finally {
        setIsLoading(false);
        setShowSlowWarning(false);
        abortControllerRef.current = null;
        isProcessingRef.current = false;

        // Resume listening if voice was active
        if (isVoiceActive) {
          console.log("[AI Coach] ✅ Message processed - resuming listening");
          setTimeout(() => {
            voiceChatService.resumeListening();
          }, 500);
        }

        // Process queue
        if (messageQueueRef.current.length > 0) {
          const nextMessage = messageQueueRef.current.shift()!;
          console.log("[AI Coach] Processing queued message");
          setTimeout(() => handleSendMessage(nextMessage), 100);
        }
      }
    },
    [messages, user, profile, language, router]
  );

  useEffect(() => {
    if (user && profile) {
      const userContext: UserContext = {
        userId: user.id,
        userName: profile.full_name || "User",
        primaryFocus: (profile.metadata as any)?.primary_focus || "personal growth",
      };

      const systemMessage = openAiService.buildSystemPrompt(userContext);

      const welcomeMessages = {
        'en': `Hi ${userContext.userName}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
        'fr': `Bonjour ${userContext.userName} ! Je suis votre coach IA Thrive Wealthy Life. Comment puis-je vous aider aujourd'hui ?`,
        'es': `¡Hola ${userContext.userName}! Soy tu coach de IA Thrive Wealthy Life. ¿Cómo puedo apoyarte hoy?`,
        'ar': `مرحباً ${userContext.userName}! أنا مدربك الذكي في Thrive Wealthy Life. كيف يمكنني مساعدتك اليوم؟`
      };

      const welcomeMessage: AICoachMessage = {
        role: "assistant",
        content: welcomeMessages[language] || welcomeMessages['en'],
        timestamp: new Date().toISOString(),
      };

      setMessages([
        { role: "system", content: systemMessage, timestamp: new Date().toISOString() },
        welcomeMessage,
      ]);

      setInitialLoading(false);
      
      // Initialize VoiceCoachOrchestrator
      if (!orchestratorRef.current) {
        orchestratorRef.current = new VoiceCoachOrchestrator(currentLanguage);
        orchestratorRef.current.setContext(PILLAR_CONTEXTS['general'].systemPrompt);
        
        // Setup event listeners for advanced features
        voiceEventBus.on('emotion.detected', (data: any) => {
          setCurrentEmotion({ emotion: data.emotion, confidence: data.confidence });
        });
        
        voiceEventBus.on('language.detected', (data: any) => {
          setCurrentLanguage(data.language);
        });
        
        voiceEventBus.on('voice.changed', (data: any) => {
          setCurrentVoice(data.persona);
        });
        
        voiceEventBus.on('pillar.switched', (data: any) => {
          setCurrentPillar(data.pillar);
          setSuggestedPillar(null);
        });
        
        voiceEventBus.on('pillar.suggested', (data: any) => {
          setSuggestedPillar({ suggested: data.suggested, confidence: data.confidence });
        });
      }
    }
    
    return () => {
      // Cleanup event listeners
      voiceEventBus.off('emotion.detected', setCurrentEmotion as any);
      voiceEventBus.off('language.detected', setCurrentLanguage as any);
      voiceEventBus.off('voice.changed', setCurrentVoice as any);
      voiceEventBus.off('pillar.switched', setCurrentPillar as any);
      voiceEventBus.off('pillar.suggested', setSuggestedPillar as any);
    };
  }, [user, profile, language]);

  useEffect(() => {
    if (typeof window === "undefined" || messages.length <= 1) return;
    try {
      const handoffRaw = window.sessionStorage.getItem("twl-ai-handoff");
      if (handoffRaw) {
        const handoff = JSON.parse(handoffRaw);
        if (handoff.message) {
          handleSendMessage(handoff.message);
        }
        window.sessionStorage.removeItem("twl-ai-handoff");
      }
    } catch {
      // ignore
    }
  }, [messages.length, handleSendMessage]);

  useEffect(() => {
    if (!voiceChatService.isSupported()) {
      console.warn("[AI Coach] Voice chat not supported");
      return;
    }
    
    if (voiceChatInitialized.current) {
      return;
    }

    console.log("[AI Coach] Setting up voice chat...");
    voiceChatInitialized.current = true;
    
    voiceChatService.initialize(
      {
        language: "en-US",
        confidenceThreshold: 0.3,
      },
      {
        onTranscript: (text, isFinal) => {
          console.log(`[AI Coach] Transcript: "${text}", isFinal: ${isFinal}`);
          
          if (!isFinal) {
            // Show interim results in input field
            setInput(text);
            return;
          }

          // Clear any existing timeout
          if (transcriptTimeout.current) {
            clearTimeout(transcriptTimeout.current);
            transcriptTimeout.current = null;
          }

          // Store the final transcript
          pendingTranscript.current = text.trim();
          console.log(`[AI Coach] Stored final transcript: "${pendingTranscript.current}"`);

          // Send after a brief delay to allow for multiple final results
          transcriptTimeout.current = window.setTimeout(() => {
            const textToSend = pendingTranscript.current;
            
            console.log(`[AI Coach] Sending transcript: "${textToSend}"`);
            
            if (textToSend) {
              setInput(textToSend); // Show what we're sending
              handleSendMessage(textToSend);
              pendingTranscript.current = "";
              
              // Clear input after sending
              setTimeout(() => setInput(""), 500);
            } else {
              // If transcript is empty, resume listening immediately
              console.log("[AI Coach] Empty transcript - resuming listening");
              voiceChatService.resumeListening();
            }
            
            transcriptTimeout.current = null;
          }, 1000); // Reduced from 1500ms to 1000ms for faster response
        },
        onVolumeChange: (level) => {
          setMicLevel(level);
        },
        onStateChange: (state) => {
          console.log("[AI Coach] Voice state:", state);
          setListening(state === "listening");
        },
        onError: (error) => {
          console.error("[AI Coach] Voice error:", error);
          setListening(false);
        },
      }
    ).catch(err => {
      console.error("[AI Coach] Failed to initialize:", err);
    });

    return () => {
      // Cleanup on unmount
      if (transcriptTimeout.current) {
        clearTimeout(transcriptTimeout.current);
        transcriptTimeout.current = null;
      }
      pendingTranscript.current = "";
      
      voiceChatService.cleanup().catch(err => {
        console.error("[AI Coach] Cleanup error:", err);
      });
    };
  }, [handleSendMessage]);

  const toggleListening = useCallback(async () => {
    if (!voiceChatService.isSupported()) {
      alert("Voice chat is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    console.log("[AI Coach] Toggle listening");

    if (listening) {
      await voiceChatService.stop();
      setListening(false);
      setInput("");
      pendingTranscript.current = "";
      if (transcriptTimeout.current) {
        clearTimeout(transcriptTimeout.current);
        transcriptTimeout.current = null;
      }
    } else {
      try {
        await voiceChatService.start(user?.id, null, language as 'en' | 'fr' | 'es' | 'ar');
        await new Promise(resolve => setTimeout(resolve, 200));
        
        if (voiceChatService.getState() === "listening") {
          setListening(true);
          console.log("[AI Coach] ✅ Voice started");
        } else {
          console.error("[AI Coach] Failed to start");
          alert("Failed to start voice chat. Please check microphone permissions.");
        }
      } catch (error) {
        console.error("[AI Coach] Start error:", error);
        setListening(false);
        alert(`Failed to start voice chat: ${error instanceof Error ? error.message : "Unknown error"}`);
      }
    }
  }, [listening, user?.id, language]);

  const onSend = () => {
    if (transcriptTimeout.current) {
      clearTimeout(transcriptTimeout.current);
      transcriptTimeout.current = null;
    }
    pendingTranscript.current = "";
    
    handleSendMessage(input);
  };

  const retryConnection = () => {
    setConnectionError(null);
    if (input.trim()) {
      handleSendMessage(input);
    }
  };

  const handleQuickExercise = (prompt: string) => {
    handleSendMessage(prompt);
  };

  const handleClearThread = () => {
    if (!user) return;
    setMessages((prev) =>
      prev.filter((m) => m.role === "system").length
        ? prev.filter((m) => m.role === "system")
        : []
    );
    setInput("");
    setConnectionError(null);
  };

  const handleClose = () => {
    router.push("/today");
  };

  const handleAnotherExercise = () => {
    setShowActionButtons(false);
    handleSendMessage("Yes, I'd like another exercise please.");
  };

  const handleContinueProgram = () => {
    setShowActionButtons(false);
    handleSendMessage("Let's continue with my daily program.");
  };
  
  // NEW: Handlers for advanced features
  const handleVoiceChange = (voiceId: string) => {
    const newVoice = VOICE_PERSONAS[voiceId];
    if (newVoice && orchestratorRef.current) {
      setCurrentVoice(newVoice);
      // Voice selection service will handle the switch via events
    }
  };

  const handleLanguageChange = (language: SupportedLanguage) => {
    orchestratorRef.current?.setLanguage(language);
    setCurrentLanguage(language);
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

  if (initialLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4 bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        <p className="text-sm text-muted-foreground">Initializing your AI coach...</p>
      </div>
    );
  }

  const displayMessages = messages.filter((m) => m.role !== "system") as UIMessage[];

  return (
    <div className="flex flex-col h-screen bg-background">
      <div className="flex-shrink-0 w-full bg-background border-b">
        <div className="max-w-4xl mx-auto">
          <CoachHeader
            title="TWL AI Coach"
            onHistory={() => setDrawerOpen(true)}
            onClear={handleClearThread}
            onClose={handleClose}
          />
          
          {/* NEW: Context Indicators */}
          <div className="px-4 pb-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
            <div className="flex flex-wrap gap-2">
              {/* Emotion Badge */}
              {currentEmotion && (
                <Badge variant="secondary" className={cn("text-white transition-all duration-300", getEmotionColor())}>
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
            
            {/* Voice Settings Button */}
            <Sheet open={isVoiceSettingsOpen} onOpenChange={setVoiceSettingsOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Voice Settings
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
          
          {/* NEW: Pillar Suggestion Alert */}
          <AnimatePresence>
            {suggestedPillar && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="px-4 pb-3"
              >
                <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-md border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-blue-900 dark:text-blue-100">
                      💡 Detected topic: <strong>{suggestedPillar.suggested}</strong>
                    </p>
                    <Button size="sm" variant="outline" onClick={acceptPillarSuggestion}>
                      Switch
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {connectionError && (
        <div className="flex-shrink-0 px-4 py-2">
          <Alert variant="destructive" className="border-red-500/50">
            <Wifi className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span className="text-sm">{connectionError}</span>
              <button
                onClick={retryConnection}
                className="ml-4 flex items-center gap-2 text-sm underline hover:no-underline"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {showSlowWarning && !connectionError && (
        <div className="flex-shrink-0 px-4 py-2">
          <Alert
            variant="default"
            className="border-yellow-500/50 bg-yellow-50 dark:bg-yellow-950/20"
          >
            <AlertCircle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-sm text-yellow-800 dark:text-yellow-200">
              The AI is taking longer than usual ({loadingDuration}s). Your request is still processing...
            </AlertDescription>
          </Alert>
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        <div className="h-full max-w-4xl mx-auto">
          <MessageList messages={displayMessages} isLoading={isLoading} />
          
          {showActionButtons && actionButtonType === 'exercise-followup' && (
            <div className="px-4 pb-4 flex gap-2 justify-center">
              <button
                onClick={handleAnotherExercise}
                className="px-6 py-3 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-primary/90 transition-colors shadow-md"
              >
                🔄 Another Exercise
              </button>
              <button
                onClick={handleContinueProgram}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md"
              >
                ▶️ Continue Daily Program
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-shrink-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
        <div className="max-w-4xl mx-auto">
          <ChatComposer
            input={input}
            setInput={setInput}
            onSend={onSend}
            isLoading={isLoading}
            listening={listening}
            toggleListening={toggleListening}
            onQuickExercise={handleQuickExercise}
            micLevel={micLevel}
          />
        </div>
      </div>

      <div className="flex-shrink-0 border-t bg-background/80 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 py-2">
          <p className="text-[9px] sm:text-[10px] text-center text-muted-foreground/60 leading-tight">
            TWL AI provides general information only. Not medical, financial, therapeutic, or professional advice.
          </p>
        </div>
      </div>

      <ChatSettingsDrawer
        open={isDrawerOpen}
        onOpenChange={setDrawerOpen}
        prefs={chatPrefs.prefs}
        setModel={chatPrefs.setModel}
        setCustomModelId={chatPrefs.setCustomModelId}
        setSystemPrompt={chatPrefs.setSystemPrompt}
        setTemperature={chatPrefs.setTemperature}
        setMaxTokens={chatPrefs.setMaxTokens}
        setStreamingEnabled={chatPrefs.setStreamingEnabled}
        setHandsFreeListening={chatPrefs.setHandsFreeListening}
        setTapSuggestions={chatPrefs.setTapSuggestions}
        setToolbarEnabled={chatPrefs.setToolbarEnabled}
        onReset={chatPrefs.reset}
      />
    </div>
  );
}