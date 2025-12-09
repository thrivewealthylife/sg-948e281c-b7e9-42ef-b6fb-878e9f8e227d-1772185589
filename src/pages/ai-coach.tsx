import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage as ServiceMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi, Mic, MicOff, MessageSquare } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/router";
import { voiceChatService } from "@/services/voiceChatService";
import { unifiedAIBrain, CoachingTask } from "@/services/unifiedAIBrain";
import { StreamAdapter } from "@/lib/stream-adapter";
import { useI18n } from "@/contexts/I18nContext";
import { VoiceCoachOrchestrator } from "@/services/voice/voiceCoachOrchestrator";
import { voiceEventBus } from "@/services/voiceEventBus";
import { VOICE_PERSONAS, VoicePersona } from "@/services/voice/voiceSelectionService";
import { PILLAR_CONTEXTS, PillarContext } from "@/services/voice/advancedPromptingService";
import { SupportedLanguage } from "@/services/voice/languageDetectionService";
import { LiveConversationMode } from "@/components/chat/LiveConversationMode";
import { tokenLimitService } from "@/services/tokenLimitService";
import { AnimatePresence, motion } from "framer-motion";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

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
  const [isHistoryOpen, setHistoryOpen] = useState(false);
  const [conversationSessions, setConversationSessions] = useState<Array<{
    id: string;
    date: string;
    preview: string;
    messageCount: number;
  }>>([]);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  
  // Advanced voice feature states
  const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [currentVoice, setCurrentVoice] = useState<VoicePersona>(VOICE_PERSONAS['sarah-calm']);
  const [currentPillar, setCurrentPillar] = useState<PillarContext>(PILLAR_CONTEXTS['general']);
  const [suggestedPillar, setSuggestedPillar] = useState<{ suggested: string; confidence: number } | null>(null);
  
  const [tokenUsage, setTokenUsage] = useState<any>(null);
  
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

  // Load token usage
  useEffect(() => {
    if (user && isDrawerOpen) {
      const fetchUsage = async () => {
        const usage = await tokenLimitService.getTokenUsage(user.id);
        const limits = tokenLimitService.getLimitsForPlan(profile?.plan || 'free');
        
        if (usage) {
          setTokenUsage({
            dailyUsed: usage.tokens_used_today,
            dailyLimit: limits.daily,
            monthlyUsed: usage.tokens_used_month,
            monthlyLimit: limits.monthly,
            plan: limits.plan
          });
        }
      };
      fetchUsage();
    }
  }, [user, isDrawerOpen, profile?.plan]);

  // Load conversation history when history drawer opens
  useEffect(() => {
    if (isHistoryOpen && user) {
      loadConversationHistory();
    }
  }, [isHistoryOpen, user]);

  const loadConversationHistory = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("ai_coaching_sessions")
        .select("id, session_date, user_message, metadata")
        .eq("user_id", user.id)
        .order("session_date", { ascending: false })
        .limit(20);

      if (error) throw error;

      // Group by date and create session summaries
      const sessions = data?.reduce((acc: Array<{ id: string; date: string; preview: string; messageCount: number }>, session) => {
        const date = new Date(session.session_date).toLocaleDateString();
        const existingSession = acc.find((s) => s.date === date);
        
        if (existingSession) {
          existingSession.messageCount++;
        } else {
          acc.push({
            id: session.id,
            date,
            preview: session.user_message.substring(0, 60) + "...",
            messageCount: 1
          });
        }
        
        return acc;
      }, []);

      setConversationSessions(sessions || []);
    } catch (error) {
      console.error("Failed to load conversation history:", error);
    }
  };

  const handleHistoryOpen = () => {
    setHistoryOpen(true);
  };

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
      setVoiceStatus("thinking");
      setShowSlowWarning(false);
      setConnectionError(null);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      
      // Simple check: Is voice chat currently active?
      const isVoiceActive = voiceChatService.getState() === "listening" || isLiveMode;
      let voiceStreamAdapter: StreamAdapter | null = null;

      console.log("[AI Coach] Voice active:", isVoiceActive);

      try {
        // If voice is active, setup TTS streaming
        if (isVoiceActive) {
          console.log("[AI Coach] Setting up voice streaming...");
          voiceStreamAdapter = new StreamAdapter();
          
          // Start TTS streaming (non-blocking)
          // Build TTSPreferences based on user's coach gender selection
          const ttsPreferences = {
            provider: (profile?.plan === "free" ? "browser" : "openai") as "browser" | "openai" | "elevenlabs",
            voiceGender: chatPrefs.prefs.coachGender,
            voiceName: chatPrefs.prefs.coachGender === "male" ? "onyx" : "nova",
            speed: 1.0,
            volume: 1.0,
            language: language as 'en' | 'fr' | 'es' | 'ar'
          };

          voiceChatService.streamAIResponse(voiceStreamAdapter, ttsPreferences, message)
            .then(() => {
                setVoiceStatus("speaking");
            })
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
        setVoiceStatus("idle");
        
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
          setVoiceStatus("listening");
          // Only resume if we're not speaking (voiceStreamAdapter handles speech finish event usually)
          // For now, simple timeout
          setTimeout(() => {
            if (isLiveMode || chatPrefs.prefs.handsFreeListening) {
                voiceChatService.resumeListening();
            }
          }, 500);
        } else {
            setVoiceStatus("idle");
        }

        // Process queue
        if (messageQueueRef.current.length > 0) {
          const nextMessage = messageQueueRef.current.shift()!;
          console.log("[AI Coach] Processing queued message");
          setTimeout(() => handleSendMessage(nextMessage), 100);
        }
      }
    },
    [messages, user, profile, language, router, chatPrefs.prefs.coachGender, isLiveMode, chatPrefs.prefs.handsFreeListening]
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
    if (!voiceChatService.isSupported()) {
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
            // Show interim results in input field ONLY if not in Live Mode
            if (!isLiveMode) {
                setInput(text);
            }
            return;
          }

          // Clear any existing timeout
          if (transcriptTimeout.current) {
            clearTimeout(transcriptTimeout.current);
            transcriptTimeout.current = null;
          }

          // Store the final transcript
          pendingTranscript.current = text.trim();

          // Send after a brief delay
          transcriptTimeout.current = window.setTimeout(() => {
            const textToSend = pendingTranscript.current;
            
            if (textToSend) {
              if (!isLiveMode) setInput(textToSend); // Show what we're sending
              handleSendMessage(textToSend);
              pendingTranscript.current = "";
              
              // Clear input after sending
              if (!isLiveMode) setTimeout(() => setInput(""), 500);
            } else {
              // If transcript is empty, resume listening
              voiceChatService.resumeListening();
            }
            
            transcriptTimeout.current = null;
          }, 1000);
        },
        onVolumeChange: (level) => {
          setMicLevel(level);
        },
        onStateChange: (state) => {
          setListening(state === "listening");
          if (state === "listening") setVoiceStatus("listening");
        },
        onError: (error) => {
          console.error("[AI Coach] Voice error:", error);
          setListening(false);
          setVoiceStatus("idle");
        },
      }
    ).catch(err => {
      console.error("[AI Coach] Failed to initialize:", err);
    });

    return () => {
      if (transcriptTimeout.current) {
        clearTimeout(transcriptTimeout.current);
      }
      voiceChatService.cleanup().catch(console.error);
    };
  }, [handleSendMessage, isLiveMode]);

  const toggleListening = useCallback(async () => {
    if (!voiceChatService.isSupported()) {
      alert("Voice chat is not supported in this browser.");
      return;
    }

    if (listening) {
      await voiceChatService.stop();
      setListening(false);
      setVoiceStatus("idle");
      setInput("");
    } else {
      try {
        await voiceChatService.start(user?.id, null, language as 'en' | 'fr' | 'es' | 'ar');
        setListening(true);
      } catch (error) {
        console.error("[AI Coach] Start error:", error);
        alert("Failed to start voice chat.");
      }
    }
  }, [listening, user?.id, language]);

  const startLiveMode = async () => {
    setIsLiveMode(true);
    try {
        await voiceChatService.start(user?.id, null, language as 'en' | 'fr' | 'es' | 'ar');
        setListening(true);
        setVoiceStatus("listening");
    } catch (error) {
        console.error("Failed to start live mode:", error);
        setIsLiveMode(false);
    }
  };

  const endLiveMode = async () => {
    setIsLiveMode(false);
    await voiceChatService.stop();
    setListening(false);
    setVoiceStatus("idle");
  };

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

  // NEW: Accept pillar suggestion
  const acceptPillarSuggestion = () => {
    if (suggestedPillar && orchestratorRef.current) {
      const pillarId = Object.keys(PILLAR_CONTEXTS).find(
        (key) => PILLAR_CONTEXTS[key].name === suggestedPillar.suggested
      );
      if (pillarId) {
        const newPillar = PILLAR_CONTEXTS[pillarId];
        setCurrentPillar(newPillar);
        orchestratorRef.current.setContext(newPillar.systemPrompt);
        setSuggestedPillar(null);
      }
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
    <div className="flex flex-col h-screen bg-background relative">
      <div className="flex-shrink-0 w-full bg-background border-b">
        <div className="max-w-4xl mx-auto">
          <CoachHeader
            title="TWL AI Coach"
            onClear={handleClearThread}
            onHistory={handleHistoryOpen}
            onSettings={() => setDrawerOpen(true)}
            onClose={handleClose}
          />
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

      <div className="flex-1 overflow-hidden relative">
        <div className="h-full max-w-4xl mx-auto flex flex-col">
          <MessageList messages={displayMessages} isLoading={isLoading} />
          
          {/* Pillar Suggestion Alert */}
          <AnimatePresence>
            {suggestedPillar && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-4 right-4 z-10"
              >
                <div className="max-w-md mx-auto p-3 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800 shadow-lg flex items-center justify-between">
                  <p className="text-sm text-blue-900 dark:text-blue-100">
                    💡 Switch topic to <strong>{suggestedPillar.suggested}</strong>?
                  </p>
                  <button 
                    onClick={acceptPillarSuggestion}
                    className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-full font-medium hover:bg-blue-700 transition-colors"
                  >
                    Switch
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
        <div className="max-w-4xl mx-auto">
          <ChatComposer
            input={input}
            setInput={setInput}
            onSend={onSend}
            isLoading={isLoading}
            listening={listening}
            toggleListening={toggleListening}
            onStartLiveCall={startLiveMode}
            micLevel={micLevel}
          />
        </div>
      </div>

      {/* Disclaimer Message - NOW AT BOTTOM */}
      <div className="flex-shrink-0 bg-background/80 backdrop-blur border-t border-slate-100 dark:border-slate-800">
         <div className="max-w-4xl mx-auto px-4 py-2">
            <p className="text-[10px] text-center text-muted-foreground/60 leading-tight">
              TWL AI provides general information only. Not medical, financial, therapeutic, or professional advice.
            </p>
         </div>
      </div>

      {/* Chat History Drawer */}
      <Sheet open={isHistoryOpen} onOpenChange={setHistoryOpen}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Chat History</SheetTitle>
            <SheetDescription>
              Your recent conversations with the AI coach
            </SheetDescription>
          </SheetHeader>
          
          <ScrollArea className="h-[calc(100vh-8rem)] mt-6">
            {conversationSessions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No conversation history yet</p>
                <p className="text-sm mt-2">Start chatting to build your history</p>
              </div>
            ) : (
              <div className="space-y-3">
                {conversationSessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-4 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{session.date}</span>
                      <span className="text-xs text-muted-foreground">
                        {session.messageCount} {session.messageCount === 1 ? "message" : "messages"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {session.preview}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <ChatSettingsDrawer
        open={isDrawerOpen}
        onOpenChange={setDrawerOpen}
        prefs={chatPrefs.prefs}
        setCoachGender={chatPrefs.setCoachGender}
        setStreamingEnabled={chatPrefs.setStreamingEnabled}
        setHandsFreeListening={chatPrefs.setHandsFreeListening}
        setTapSuggestions={chatPrefs.setTapSuggestions}
        setToolbarEnabled={chatPrefs.setToolbarEnabled}
        onReset={chatPrefs.reset}
        tokenUsage={tokenUsage}
      />
      
      {/* Live Conversation Overlay */}
      <LiveConversationMode 
        isActive={isLiveMode}
        onEndCall={endLiveMode}
        coachName={chatPrefs.prefs.coachGender === "male" ? "Marcus" : "Sarah"}
        coachGender={chatPrefs.prefs.coachGender}
        voiceStatus={voiceStatus}
      />
    </div>
  );
}