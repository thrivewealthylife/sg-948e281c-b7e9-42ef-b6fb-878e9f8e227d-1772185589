import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage as ServiceMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi, MessageSquare } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/router";
import { voiceChatService } from "@/services/voiceChatService";
import { unifiedAIBrain } from "@/services/unifiedAIBrain";
import { StreamAdapter } from "@/lib/stream-adapter";
import { useI18n } from "@/contexts/I18nContext";
import { VoiceCoachOrchestrator } from "@/services/voice/voiceCoachOrchestrator";
import { voiceEventBus } from "@/services/voiceEventBus";
import { SupportedLanguage } from "@/services/voice/languageDetectionService";
import { LiveConversationMode } from "@/components/chat/LiveConversationMode";
import { tokenLimitService } from "@/services/tokenLimitService";
import { micPermissionService } from "@/services/voice/micPermissionService";
import { AnimatePresence, motion } from "framer-motion";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { simpleChatService } from "@/services/simpleChatService";

// Context options for coaching
const CONTEXT_OPTIONS = {
  general: { id: 'general', name: 'General Coaching', description: 'Comprehensive life coaching' },
  meditation: { id: 'meditation', name: 'Meditation', description: 'Calm, slow, mindful guidance' },
  exercise: { id: 'exercise', name: 'Exercise', description: 'Energetic, motivating' },
  sleep: { id: 'sleep', name: 'Sleep', description: 'Soothing, relaxing' },
} as const;

export type AICoachMessage = Omit<UIMessage, "role"> & {
  role: ServiceMessage["role"];
  timestamp?: string;
};

export default function AICoachPage() {
  const router = useRouter();
  const { toast } = useToast();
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
  const [isTranscribing, setIsTranscribing] = useState(false);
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
  const [isOrchestratorReady, setIsOrchestratorReady] = useState(false);
  
  // Advanced voice feature states
  const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [currentVoiceId, setCurrentVoiceId] = useState<string>('');
  const [currentContext, setCurrentContext] = useState<string>('general');
  const [currentGender, setCurrentGender] = useState<'male' | 'female'>('female');
  const [suggestedPillar, setSuggestedPillar] = useState<{ suggested: string; confidence: number } | null>(null);
  
  // Track selected voice name for UI
  const [currentVoiceName, setCurrentVoiceName] = useState<string>('AI Coach');

  // Token usage for drawer
  const [tokenUsage, setTokenUsage] = useState<{
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
    plan: string;
  } | null>(null);
  
  // Voice preference state (ElevenLabs voice_id)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('');

  const orchestratorRef = useRef<VoiceCoachOrchestrator | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messageQueueRef = useRef<string[]>([]);
  const isProcessingRef = useRef(false);

  const handleSendMessageRef = useRef<((message: string) => Promise<void>) | null>(null);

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
      const isVoiceActive = listening || isLiveMode;
      let voiceStreamAdapter: StreamAdapter | null = null;

      console.log("[AI Coach] Voice active:", isVoiceActive);

      try {
        // If voice is active, setup TTS streaming
        if (isVoiceActive) {
          console.log("[AI Coach] Setting up voice streaming...");
          voiceStreamAdapter = new StreamAdapter();
          
          // Start TTS streaming (non-blocking)
          const ttsPreferences = {
            provider: (profile?.plan === "free" ? "browser" : "openai") as "browser" | "openai" | "elevenlabs",
            voiceGender: chatPrefs.prefs.coachGender,
            voiceName: chatPrefs.prefs.coachGender === "male" ? "onyx" : "nova",
            speed: 1.0,
            volume: 1.0,
            language: language as 'en' | 'fr' | 'es' | 'ar'
          };

          voiceChatService.streamAIResponse(voiceStreamAdapter, ttsPreferences)
            .then(() => {
                setVoiceStatus("speaking");
            })
            .catch(err => console.error("[AI Coach] TTS error:", err));
        }

        // 🆕 USE NEW SIMPLE CHAT SERVICE
        let accumulatedResponse = "";
        const userName = profile.full_name || undefined;
        
        console.log("[AI Coach] 🌊 Starting simple chat stream...");
        
        const response = await simpleChatService.sendMessageStream(
          message,
          user.id,
          userName,
          (chunk: string) => {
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
        );

        console.log("[AI Coach] ✅ Simple chat stream completed");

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

        const finalMessage = response.message || "I'm here to support you.";

        console.log("[AI Coach] 📝 Final message length:", finalMessage.length);

        // Final update
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.role === "assistant") {
            lastMsg.content = finalMessage;
          }
          return newMessages;
        });
        
        if (response.error) {
          console.error("[AI Coach] Error:", response.error);
          setConnectionError(response.error);
        } else {
          setConnectionError(null);
        }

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
        if (isVoiceActive && !isLiveMode) {
          console.log("[AI Coach] ✅ Message processed - ready for next input");
          setVoiceStatus("idle");
          setListening(false);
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
    [messages, user, profile, language, router, chatPrefs.prefs.coachGender, isLiveMode, listening]
  );
  
  // Update the ref whenever handleSendMessage changes
  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  // Create orchestrator ONCE on mount (depend only on user ID)
  useEffect(() => {
    if (!user?.id || !profile?.id) return;

    console.log("[AI Coach] 🎤 Orchestrator Lifecycle: Mounting/Updating User...");
    
    // Create orchestrator only if it doesn't exist
    if (!orchestratorRef.current) {
      const selectedVoice = chatPrefs.prefs.voiceId;
      console.log("[AI Coach] 🎯 Orchestrator Lifecycle: Creating new instance with voice:", selectedVoice || "default");
      
      const orchestrator = new VoiceCoachOrchestrator(
        currentLanguage, 
        chatPrefs.prefs.coachGender,
        selectedVoice || undefined
      );
      orchestratorRef.current = orchestrator;
      
      // Set user ID for AI context
      orchestrator.setUserId(user.id);
      
      // Wait for initialization
      orchestrator.initPromise.then(() => {
        console.log("[AI Coach] ✅ Orchestrator Lifecycle: Ready");
        setIsOrchestratorReady(true);
        orchestrator.setContext('general').catch(console.error);
        
        // Initial voice name fetch
        import('@/services/voice/voiceSelectionService').then(({ voiceSelectionService }) => {
            try {
            const persona = voiceSelectionService.getCurrentPersona();
            if (persona) {
                setCurrentVoiceName(persona.name);
                setCurrentVoiceId(persona.voiceId);
            }
            } catch (e) {
            // Service might not be ready yet
            }
        });
      }).catch(error => {
        console.error("[AI Coach] ❌ Orchestrator Lifecycle: Init failed:", error);
        setConnectionError("Failed to initialize voice system. Voice features may not work.");
      });
    }

    // Cleanup only on unmount or if user changes
    return () => {
      if (orchestratorRef.current) {
        console.log("[AI Coach] 🧹 Orchestrator Lifecycle: Cleaning up");
        orchestratorRef.current.cleanup();
        orchestratorRef.current = null;
        setIsOrchestratorReady(false);
      }
    };
  }, [user?.id]); // Only recreate if user ID changes (login/logout)

  // Handle language changes separately (without recreating orchestrator)
  useEffect(() => {
    if (orchestratorRef.current && isOrchestratorReady && language) {
      const currentOrchestratorLanguage = orchestratorRef.current.getCurrentLanguage();
      
      if (currentOrchestratorLanguage !== language) {
        console.log(`[AI Coach] 🌍 App language changed: ${currentOrchestratorLanguage} → ${language}`);
        orchestratorRef.current.setLanguage(language as SupportedLanguage)
          .then(() => {
            console.log(`[AI Coach] ✅ Orchestrator language updated to: ${language}`);
          })
          .catch(error => {
            console.error('[AI Coach] ❌ Failed to update orchestrator language:', error);
          });
      }
    }
  }, [language, isOrchestratorReady]);

  // Setup event listeners and welcome message
  useEffect(() => {
    if (!user || !profile) return;

    // 🔥 REMOVED: Old system prompt from openAiService
    // Now simpleChatService handles all prompting internally
    
    const welcomeMessages = {
      'en': `Hi ${profile.full_name || "User"}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
      'fr': `Bonjour ${profile.full_name || "User"} ! Je suis votre coach IA Thrive Wealthy Life. Comment puis-je vous aider aujourd'hui ?`,
      'es': `¡Hola ${profile.full_name || "User"}! Soy tu coach de IA Thrive Wealthy Life. ¿Cómo puedo apoyarte hoy?`,
      'ar': `مرحباً ${profile.full_name || "User"}! أنا مدربك الذكي في Thrive Wealthy Life. كيف يمكنني مساعدتك اليوم؟`
    };

    const welcomeMessage: AICoachMessage = {
      role: "assistant",
      content: welcomeMessages[language as keyof typeof welcomeMessages] || welcomeMessages['en'],
      timestamp: new Date().toISOString(),
    };

    // Only set welcome message if no messages exist (clean slate)
    setMessages(prev => {
       if (prev.length === 0) {
           return [welcomeMessage]; // 🔥 NO SYSTEM MESSAGE - simpleChatService handles it
       }
       return prev;
    });

    setInitialLoading(false);

    // Event handlers
    const handleTranscriptionCompleted = ({ text, context }: { text: string; context?: any }) => {
      // Check orchestrator mode
      const mode = orchestratorRef.current?.getCurrentMode();
        
      console.log("[AI Coach] 📝 Transcription completed:", { text, mode, context });
        
      if (mode === 'transcription-only') {
          // Voice-to-text input: show in input field
          console.log("[AI Coach] 📝 Voice-to-text transcription:", text);
          setInput(text);
          setListening(false);
          setVoiceStatus("idle");
        } else if (mode === 'full-conversation') {
          // Live Mode - display as user message in chat
          console.log("[AI Coach] 📝 Live Mode transcription:", text);
          
          const userMessage: AICoachMessage = {
            role: "user",
            content: text,
            timestamp: new Date().toISOString(),
          };
          
          setMessages((prev) => [...prev, userMessage]);
          setVoiceStatus("thinking");
        }
    };

    const handleAICompleted = ({ fullText }: { fullText: string }) => {
        // Only auto-display in Live Mode
        if (isLiveMode) {
          console.log("[AI Coach] 🤖 Live Mode AI response:", fullText.substring(0, 50));
          const assistantMessage: AICoachMessage = {
            role: "assistant",
            content: fullText,
            timestamp: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, assistantMessage]);
          setVoiceStatus("speaking");
        }
    };

    const handleTranscriptionError = (error: Error) => {
        console.error("[AI Coach] ❌ Transcription error:", error);
        setConnectionError("Voice transcription failed. Please try again.");
        setListening(false);
        setVoiceStatus("idle");
    };

    const handleAIError = (error: Error) => {
        console.error("[AI Coach] ❌ AI error:", error);
        setConnectionError("AI processing failed. Please try again.");
        setVoiceStatus("idle");
    };

    const handleAIThinking = () => {
        if (isLiveMode) {
          setVoiceStatus("thinking");
        }
    };

    const handlePlaybackStarted = () => {
        if (isLiveMode) {
          setVoiceStatus("speaking");
        }
    };

    const handlePlaybackEnded = () => {
        console.log("[AI Coach] ✅ Playback complete");
        setVoiceStatus("idle");
    };

    const handleEmotionDetected = (data: any) => {
        setCurrentEmotion({ emotion: data.emotion, confidence: data.confidence });
    };

    const handleLanguageDetected = (data: any) => {
        console.log("[AI Coach] 🌍 Language detected:", data.language);
        setCurrentLanguage(data.language);
        
        // Auto-update orchestrator language
        if (orchestratorRef.current) {
          orchestratorRef.current.setLanguage(data.language);
        }
    };

    const handleVoiceChanged = (data: any) => {
        console.log('[AI Coach] Voice changed event:', data);
        if (data.persona?.voiceId) {
          setCurrentVoiceId(data.persona.voiceId);
          setCurrentVoiceName(data.persona.name);
        }
    };

    const handlePillarSwitched = (data: any) => {
        console.log('[AI Coach] Context switched:', data.context);
        setCurrentContext(data.context);
        setSuggestedPillar(null);
    };

    const handlePillarSuggested = (data: any) => {
        setSuggestedPillar({ suggested: data.suggested, confidence: data.confidence });
    };

    // Remove old listeners to prevent duplicates
    voiceEventBus.off('transcription.completed', handleTranscriptionCompleted);
    voiceEventBus.off('transcription.error', handleTranscriptionError);
    voiceEventBus.off('ai.thinking', handleAIThinking);
    voiceEventBus.off('ai.completed', handleAICompleted);
    voiceEventBus.off('ai.error', handleAIError);
    voiceEventBus.off('playback.started', handlePlaybackStarted);
    voiceEventBus.off('playback.ended', handlePlaybackEnded);
    voiceEventBus.off('emotion.detected', handleEmotionDetected);
    voiceEventBus.off('language.detected', handleLanguageDetected);
    voiceEventBus.off('voice.changed', handleVoiceChanged);
    voiceEventBus.off('pillar.switched', handlePillarSwitched);
    voiceEventBus.off('pillar.suggested', handlePillarSuggested);
    
    // Attach event listeners
    voiceEventBus.on('transcription.completed', handleTranscriptionCompleted);
    voiceEventBus.on('transcription.error', handleTranscriptionError);
    voiceEventBus.on('ai.thinking', handleAIThinking);
    voiceEventBus.on('ai.completed', handleAICompleted);
    voiceEventBus.on('ai.error', handleAIError);
    voiceEventBus.on('playback.started', handlePlaybackStarted);
    voiceEventBus.on('playback.ended', handlePlaybackEnded);
    voiceEventBus.on('emotion.detected', handleEmotionDetected);
    voiceEventBus.on('language.detected', handleLanguageDetected);
    voiceEventBus.on('voice.changed', handleVoiceChanged);
    voiceEventBus.on('pillar.switched', handlePillarSwitched);
    voiceEventBus.on('pillar.suggested', handlePillarSuggested);
    
    return () => {
      // Cleanup event listeners only
      voiceEventBus.off('transcription.completed', handleTranscriptionCompleted);
      voiceEventBus.off('transcription.error', handleTranscriptionError);
      voiceEventBus.off('ai.thinking', handleAIThinking);
      voiceEventBus.off('ai.completed', handleAICompleted);
      voiceEventBus.off('ai.error', handleAIError);
      voiceEventBus.off('playback.started', handlePlaybackStarted);
      voiceEventBus.off('playback.ended', handlePlaybackEnded);
      voiceEventBus.off('emotion.detected', handleEmotionDetected);
      voiceEventBus.off('language.detected', handleLanguageDetected);
      voiceEventBus.off('voice.changed', handleVoiceChanged);
      voiceEventBus.off('pillar.switched', handlePillarSwitched);
      voiceEventBus.off('pillar.suggested', handlePillarSuggested);
    };
  }, [user, profile, language, isLiveMode]);

  // Toggle listening for VOICE-TO-TEXT INPUT using orchestrator in transcription-only mode
  const toggleListening = useCallback(async () => {
    if (listening || isTranscribing) {
      // Stop transcription
      console.log("[AI Coach] 🛑 Stopping voice-to-text capture...");
      if (orchestratorRef.current) {
        orchestratorRef.current.stopTranscription();
      }
      setListening(false);
      setIsTranscribing(false);
      setVoiceStatus("idle");
    } else {
      // Check microphone permission first
      console.log("[AI Coach] Checking microphone permission...");
      const permissionResult = await micPermissionService.requestPermission();
      
      if (!permissionResult.canCapture) {
        console.error("[AI Coach] ❌ Microphone permission denied");
        setConnectionError(permissionResult.message || "Microphone access denied");
        return;
      }
      
      console.log("[AI Coach] ✅ Microphone permission granted");

      if (!orchestratorRef.current || !isOrchestratorReady) {
        console.error("[AI Coach] Orchestrator not ready for transcription");
        setConnectionError("Voice system not ready. Please wait a moment and try again.");
        return;
      }

      try {
        console.log("[AI Coach] 🎤 Starting voice-to-text capture (transcription-only mode)...");
        
        // Log current voice configuration
        const voiceConfig = orchestratorRef.current.getVoiceConfig();
        console.log("[AI Coach] 🎭 Voice config:", voiceConfig);
        
        // Use orchestrator in transcription-only mode
        await orchestratorRef.current.startTranscriptionOnly();
        setListening(true);
        setIsTranscribing(true);
        setVoiceStatus("listening");
        setConnectionError(null);
        
        console.log("[AI Coach] ✅ Voice-to-text capture started (will auto-stop on silence)");
        
      } catch (error) {
        console.error("[AI Coach] ❌ Failed to start voice-to-text:", error);
        setConnectionError(error instanceof Error ? error.message : "Could not access microphone. Please check permissions.");
        setListening(false);
        setIsTranscribing(false);
        setVoiceStatus("idle");
      }
    }
  }, [listening, isTranscribing, isOrchestratorReady]);

  const startLiveMode = async () => {
    // Check microphone permission first
    console.log("[AI Coach] Checking microphone permission for Live Mode...");
    const permissionResult = await micPermissionService.requestPermission();
    
    if (!permissionResult.canCapture) {
      console.error("[AI Coach] ❌ Microphone permission denied for Live Mode");
      setConnectionError(permissionResult.message || "Microphone access denied");
      return;
    }
    
    console.log("[AI Coach] ✅ Microphone permission granted for Live Mode");

    if (!orchestratorRef.current) {
      console.error("[AI Coach] Orchestrator not initialized");
      setConnectionError("Voice system not ready. Please wait a moment and try again.");
      return;
    }

    if (!isOrchestratorReady) {
      console.error("[AI Coach] Orchestrator not ready yet");
      setConnectionError("Voice system is still initializing. Please wait...");
      return;
    }

    console.log("[AI Coach] 📞 Starting Live Mode...");
    setIsLiveMode(true);
    setConnectionError(null);
    
    try {
      console.log("[AI Coach] 📞 Calling orchestrator.startConversation()...");
      await orchestratorRef.current.startConversation();
      
      console.log("[AI Coach] 📞 Conversation started, setting UI state...");
      setListening(true);
      setVoiceStatus("listening");
      
      console.log("[AI Coach] ✅ Live Mode fully activated");
      
      // Send automatic greeting through AI and TTS
      console.log("[AI Coach] 🎙️ Triggering automatic greeting...");
      
      // Get context-specific greeting
      const greetings = {
        general: "Hello! I'm your AI coach. I'm here to support your growth journey. What would you like to work on today?",
        meditation: "Welcome. Let's create a peaceful space together. Take a deep breath, and when you're ready, tell me what kind of meditation you need today.",
        exercise: "Hey there! Ready to get energized? Let's make today amazing! What kind of workout or motivation are you looking for?",
        sleep: "Good evening. Let's prepare your mind for restful sleep. When you're ready, tell me what's on your mind."
      };
      
      const greeting = greetings[currentContext as keyof typeof greetings] || greetings.general;
      
      // Add greeting as assistant message
      const greetingMessage: AICoachMessage = {
        role: "assistant",
        content: greeting,
        timestamp: new Date().toISOString(),
      };
      
      setMessages((prev) => [...prev, greetingMessage]);
      setVoiceStatus("thinking");
      
      // Process greeting through AI to generate natural speech with proper context
      console.log("[AI Coach] 🌊 Sending greeting through AI brain for natural TTS...");
      
      try {
        await unifiedAIBrain.processMessage(
          `[SYSTEM: Generate a warm greeting for live voice conversation in ${currentContext} context]`,
          user?.id || '',
          {
            useStreaming: true,
            language,
            systemOverride: `You are starting a live voice conversation. Greet the user warmly and invite them to share what they need. Keep it brief (2-3 sentences). Context: ${currentContext}. Be natural and conversational.`,
            onChunk: (chunk: string) => {
              // Update the greeting message with AI-generated content
              setMessages((prev) => {
                const newMessages = [...prev];
                const lastMsg = newMessages[newMessages.length - 1];
                if (lastMsg.role === "assistant") {
                  lastMsg.content += chunk;
                }
                return newMessages;
              });
              
              // Emit ai.chunk event so TTS service picks it up
              voiceEventBus.emit('ai.chunk', { 
                text: chunk, 
                isComplete: false 
              });
            }
          }
        );
        
        // Emit completion event
        voiceEventBus.emit('ai.chunk', { 
          text: '', 
          isComplete: true 
        });
        
        console.log("[AI Coach] ✅ Greeting processed and playing via TTS");
        setVoiceStatus("speaking");
        
      } catch (error) {
        console.error("[AI Coach] ❌ Greeting generation failed:", error);
        // Fallback to simple greeting without AI enhancement
        setVoiceStatus("listening");
      }
      
    } catch (error) {
      console.error("[AI Coach] ❌ Failed to start live mode:", error);
      
      // Provide helpful error message
      let errorMessage = "Could not start voice conversation. ";
      
      if (error instanceof Error) {
        if (error.message.includes("permission") || error.message.includes("denied")) {
          errorMessage += "Microphone access was denied. Please allow microphone access and try again.";
        } else if (error.message.includes("not found") || error.message.includes("device")) {
          errorMessage += "No microphone found. Please connect a microphone and try again.";
        } else if (error.message.includes("failed to start")) {
          errorMessage += "Microphone is busy or unavailable. Please close other apps using the microphone and try again.";
        } else {
          errorMessage += error.message;
        }
      } else {
        errorMessage += "Please check your microphone settings and try again.";
      }
      
      setConnectionError(errorMessage);
      setIsLiveMode(false);
      setListening(false);
      setVoiceStatus("idle");
    }
  };

  const endLiveMode = async () => {
    if (!orchestratorRef.current) return;

    console.log("[AI Coach] 📞 Ending Live Mode...");
    orchestratorRef.current.stopConversation();
    setIsLiveMode(false);
    setListening(false);
    setVoiceStatus("idle");
  };

  const onSend = () => {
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
    
    // Clear local messages (keep only assistant welcome message)
    const welcomeMessages = {
      'en': `Hi ${profile?.full_name || "User"}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
      'fr': `Bonjour ${profile?.full_name || "User"} ! Je suis votre coach IA Thrive Wealthy Life. Comment puis-je vous aider aujourd'hui ?`,
      'es': `¡Hola ${profile?.full_name || "User"}! Soy tu coach de IA Thrive Wealthy Life. ¿Cómo puedo apoyarte hoy?`,
      'ar': `مرحباً ${profile?.full_name || "User"}! أنا مدربك الذكي في Thrive Wealthy Life. كيف يمكنني مساعدتك اليوم؟`
    };

    const welcomeMessage: AICoachMessage = {
      role: "assistant",
      content: welcomeMessages[language as keyof typeof welcomeMessages] || welcomeMessages['en'],
      timestamp: new Date().toISOString(),
    };
    
    setMessages([welcomeMessage]);
    setInput("");
    setConnectionError(null);
    
    // Clear from simple chat service
    simpleChatService.clearHistory(user.id);
    
    // 🔥 REMOVED: Don't use unifiedAIBrain anymore - it's contaminated
    // simpleChatService is the only source of truth now
    
    console.log('[AI Coach] ✅ Conversation history cleared - fresh start with clean system prompt');
  };

  const handleClose = () => {
    router.push("/today");
  };

  // Accept pillar suggestion
  const acceptPillarSuggestion = () => {
    if (suggestedPillar && orchestratorRef.current) {
      const contextId = suggestedPillar.suggested.toLowerCase();
      if (CONTEXT_OPTIONS[contextId as keyof typeof CONTEXT_OPTIONS]) {
        setCurrentContext(contextId);
        orchestratorRef.current.setContext(contextId);
        setSuggestedPillar(null);
      }
    }
  };

  // Handle voice changes from settings
  const handleVoiceChange = useCallback(
    async (voiceId: string) => {
      console.log('[AI Coach] 🎤 Voice changed:', voiceId);
      setSelectedVoiceId(voiceId);
      chatPrefs.setVoiceId(voiceId);
      
      // Update orchestrator with new voice ID
      if (orchestratorRef.current && isOrchestratorReady) {
        try {
          await orchestratorRef.current.setVoiceId(voiceId);
          
          toast({
            title: `✅ Voice updated`,
            description: `Voice changed successfully`,
            duration: 2000
          });
        } catch (error) {
          console.error('[AI Coach] Failed to update orchestrator voice:', error);
          toast({
            title: "⚠️ Voice Update",
            description: "Voice will be used on next session",
            duration: 2000
          });
        }
      } else {
        console.log('[AI Coach] ℹ️ Orchestrator not ready, voice will be used on next session');
      }
    },
    [isOrchestratorReady, chatPrefs, toast]
  );

  // Initialize voice from preferences
  useEffect(() => {
    if (chatPrefs.prefs.voiceId && !selectedVoiceId) {
      setSelectedVoiceId(chatPrefs.prefs.voiceId);
    }
  }, [chatPrefs.prefs.voiceId, selectedVoiceId]);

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

      {/* Disclaimer Message */}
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
        setVoiceId={handleVoiceChange}
        setStreamingEnabled={chatPrefs.setStreamingEnabled}
        setHandsFreeListening={chatPrefs.setHandsFreeListening}
        setTapSuggestions={chatPrefs.setTapSuggestions}
        setToolbarEnabled={chatPrefs.setToolbarEnabled}
        onReset={chatPrefs.reset}
        language={language}
        tokenUsage={tokenUsage || undefined}
      />
      
      {/* Live Conversation Overlay */}
      <LiveConversationMode 
        isActive={isLiveMode}
        onEndCall={endLiveMode}
        coachName={currentVoiceName}
        coachGender={chatPrefs.prefs.coachGender}
        voiceStatus={voiceStatus}
      />
    </div>
  );
}