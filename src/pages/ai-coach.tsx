import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi, Heart, Globe, Brain, PhoneOff } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/router";
import { voiceChatService } from "@/services/voiceChatService";
import { MeditationPicker } from "@/components/chat/MeditationPicker";
import { MeditationMiniPlayer } from "@/components/chat/MeditationMiniPlayer";
import { Badge } from "@/components/ui/badge";
import { meditationLibraryService, type MeditationItem } from "@/services/contentLibraryService";
import { Button } from "@/components/ui/button";
import { FullscreenWaveAnimation } from "@/components/chat/FullscreenWaveAnimation";
import { LiveConversationMode } from "@/components/chat/LiveConversationMode";
import { TranscriptHistoryPanel } from "@/components/chat/TranscriptHistoryPanel";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/contexts/I18nContext";
import { VoiceCoachOrchestrator } from "@/services/voice/voiceCoachOrchestrator";
import { StreamAdapter } from "@/lib/stream-adapter";
import { voiceEventBus } from "@/services/voiceEventBus";
import { micPermissionService } from "@/services/voice/micPermissionService";
import { AnimatePresence, motion } from "framer-motion";
import { VoiceVisualizer } from "@/components/chat/VoiceVisualizer";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { SupportedLanguage } from "@/services/voice/languageDetectionService";
import { tokenLimitService } from "@/services/tokenLimitService";

// Context options for coaching
const CONTEXT_OPTIONS = {
  general: { id: "general", name: "General Coaching", description: "Comprehensive life coaching" },
  meditation: { id: "meditation", name: "Meditation", description: "Calm, slow, mindful guidance" },
  exercise: { id: "exercise", name: "Exercise", description: "Energetic, motivating" },
  sleep: { id: "sleep", name: "Sleep", description: "Soothing, relaxing" },
} as const;

export type AICoachMessage = Omit<UIMessage, "role"> & {
  role: "user" | "assistant";
  timestamp?: string;
};

export default function AICoachPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, profile } = useUniversalAuth();
  const { language } = useI18n();
  const chatPrefs = useChatPreferences();

  // Core Chat State
  const [messages, setMessages] = useState<AICoachMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showSlowWarning, setShowSlowWarning] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  
  // Voice & Audio State
  const [voiceStatus, setVoiceStatus] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  const [listening, setListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [inputAudioLevel, setInputAudioLevel] = useState(0);
  const [outputAudioLevel, setOutputAudioLevel] = useState(0);
  const [showFullscreenWave, setShowFullscreenWave] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [isOrchestratorReady, setIsOrchestratorReady] = useState(false);

  // UI State
  const [isCreditsOpen, setCreditsOpen] = useState(false);
  const [isHistoryOpen, setHistoryOpen] = useState(false);

  // Advanced Voice Feature States
  const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<string>("en");
  const [currentContext, setCurrentContext] = useState<string>("general");
  const [suggestedPillar, setSuggestedPillar] = useState<{ suggested: string; confidence: number } | null>(null);
  const [currentVoiceId, setCurrentVoiceId] = useState<string | null>(null);
  const [currentVoiceName, setCurrentVoiceName] = useState<string | null>(null);
  const [currentGender, setCurrentGender] = useState<"male" | "female">("female");
  const [tokenUsage, setTokenUsage] = useState<{
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
    plan: string;
  } | null>(null);

  // Meditation State
  const [showMeditationPicker, setShowMeditationPicker] = useState(false);
  const [selectedMeditation, setSelectedMeditation] = useState<MeditationItem | null>(null);
  const [availableMeditations, setAvailableMeditations] = useState<MeditationItem[]>([]);
  const [meditationReasoning, setMeditationReasoning] = useState<string>("");

  // Refs
  const orchestratorRef = useRef<VoiceCoachOrchestrator | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isProcessingRef = useRef(false);
  const messageQueueRef = useRef<string[]>([]);

  // --- Handlers ---

  const handleHistoryOpen = () => {
    setHistoryOpen(true);
  };

  const handleSelectHistoryItem = async (item: any) => {
    // Extract session ID - TranscriptHistoryPanel passes full session object
    const sessionId = item?.id || item;
    
    console.log("[AI Coach] Loading history item:", sessionId);
    console.log("[AI Coach] Full item object:", JSON.stringify(item, null, 2));
    setCurrentThreadId(sessionId);
    setHistoryOpen(false);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        console.error("[AI Coach] No auth session");
        toast({
          description: "Authentication Error: Please log in again",
          variant: "destructive"
        });
        return;
      }

      console.log("[AI Coach] Fetching messages for session:", sessionId);
      
      const response = await fetch(`/api/agent/session/${sessionId}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[AI Coach] API error:", response.status, errorText);
        throw new Error(`Failed to load session: ${response.status}`);
      }

      const messagesData = await response.json();
      console.log("[AI Coach] ====== MESSAGE LOADING DEBUG ======");
      console.log("[AI Coach] Raw API response:", JSON.stringify(messagesData, null, 2));
      console.log("[AI Coach] Total messages received:", messagesData.length);
      console.log("[AI Coach] Message roles:", messagesData.map((m: any) => m.role));
      console.log("[AI Coach] User messages:", messagesData.filter((m: any) => m.role === "user").length);
      console.log("[AI Coach] Assistant messages:", messagesData.filter((m: any) => m.role === "assistant").length);
      console.log("[AI Coach] ===================================");
      
      // Convert to chat format and filter out empty assistant messages (from old broken sessions)
      const threadMessages: AICoachMessage[] = messagesData
        .map((msg: any) => ({
          role: msg.role as "user" | "assistant",
          content: msg.content || (msg.role === "assistant" ? "[Message content unavailable - this was from before a system update]" : ""),
          timestamp: msg.created_at
        }))
        .filter((msg: AICoachMessage) => {
          // Keep all user messages
          if (msg.role === "user") return true;
          // Only keep assistant messages that have content or our placeholder
          return msg.content && msg.content.trim().length > 0;
        });

      console.log("[AI Coach] Mapped messages for display:", threadMessages.length);
      console.log("[AI Coach] Filtered messages:", threadMessages.length);
      console.log("[AI Coach] Mapped roles:", threadMessages.map(m => m.role));
      console.log("[AI Coach] Sample content lengths:", threadMessages.map(m => m.content?.length || 0));

      setMessages(threadMessages);
      
      toast({
        title: "Conversation loaded",
        description: `${threadMessages.length} messages loaded`,
        duration: 2000
      });
    } catch (error) {
      console.error("[AI Coach] Failed to load conversation:", error);
      toast({
        description: "Could not load the conversation",
        variant: "destructive"
      });
    }
  };

  const handleClearThread = async () => {
    if (!user) return;

    // Clear thread ID to start fresh conversation
    setCurrentThreadId(null);

    // Clear local messages (keep only assistant welcome message)
    const welcomeMessages = {
      "en": `Hi ${profile?.full_name || "there"}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
      "fr": `Bonjour ${profile?.full_name || "there"} ! Je suis votre coach IA Thrive Wealthy Life. Comment puis-je vous aider aujourd'hui ?`,
      "es": `¡Hola ${profile?.full_name || "there"}! Soy tu coach de IA Thrive Wealthy Life. ¿Cómo puedo apoyarte hoy?`,
      "ar": `مرحباً ${profile?.full_name || "there"}! أنا مدربك الذكي في Thrive Wealthy Life. كيف يمكنني مساعدتك اليوم؟`
    };

    const welcomeMessage: AICoachMessage = {
      role: "assistant",
      content: welcomeMessages[language as keyof typeof welcomeMessages] || welcomeMessages["en"],
      timestamp: new Date().toISOString(),
    };

    setMessages([welcomeMessage]);
    setInput("");
    setConnectionError(null);

    console.log("[AI Coach] ✅ Thread cleared - starting fresh conversation");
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

      console.log("[AI Coach] 📤 Sending message with sessionId:", currentThreadId || "new session");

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
            language: language as "en" | "fr" | "es" | "ar"
          };

          voiceChatService.streamAIResponse(voiceStreamAdapter, ttsPreferences)
            .then(() => {
                setVoiceStatus("speaking");
            })
            .catch(err => console.error("[AI Coach] TTS error:", err));
        }

        // 🆕 USE NEW AGENT CHAT SERVICE WITH THREAD SUPPORT
        let accumulatedResponse = "";
        console.log("[AI Coach] 🌊 Starting agent chat stream with session:", currentThreadId || "new");

        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          throw new Error("Not authenticated");
        }

        const response = await fetch("/api/agent/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            threadId: currentThreadId,
            message,
            metadata: { 
              source: isVoiceActive ? "voice_chat" : "web_ui",
              userName: profile.full_name || undefined,
              voiceMode: isLiveMode ? "live" : (listening ? "voice-to-text" : undefined)
            },
          }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        // 🆕 CAPTURE SESSION ID FROM RESPONSE HEADER IMMEDIATELY
        const sessionIdFromHeader = response.headers.get("X-Session-Id");
        if (sessionIdFromHeader && !currentThreadId) {
          console.log("[AI Coach] 🆔 Captured new session ID from response:", sessionIdFromHeader);
          setCurrentThreadId(sessionIdFromHeader);
        }

        if (!response.body) {
          throw new Error("No response body");
        }

        // Read stream
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          accumulatedResponse += chunk;

          setMessages((prev) => {
            const updated = [...prev];
            const lastMsg = updated[updated.length - 1];
            if (lastMsg && lastMsg.role === "assistant") {
              lastMsg.content = accumulatedResponse;
            }
            return updated;
          });
        }

        console.log("[AI Coach] ✅ Stream completed. Session ID:", currentThreadId || sessionIdFromHeader || "unknown");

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

        console.log("[AI Coach] 📝 Final message length:", accumulatedResponse.length);

        setConnectionError(null);

        // After stream completes, fetch session ID from database if we don't have one
        if (!currentThreadId) {
          try {
            const sessionsResponse = await fetch("/api/agent/sessions");
            if (sessionsResponse.ok) {
              const sessions = await sessionsResponse.json();
              if (sessions && sessions.length > 0) {
                // Get the most recent session
                const latestSession = sessions[0];
                setCurrentThreadId(latestSession.session.id);
              }
            }
          } catch (error) {
            console.error("[AI Coach] Failed to fetch session ID:", error);
          }
        }

        setIsLoading(false);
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
    [messages, user, profile, language, router, chatPrefs.prefs.coachGender, isLiveMode, listening, currentThreadId]
  );

  // --- Effects ---

  // Create orchestrator ONCE on mount
  useEffect(() => {
    if (!user?.id || !profile?.id) return;

    console.log("[AI Coach] 🎤 Orchestrator Lifecycle: Mounting/Updating User...");

    if (!orchestratorRef.current) {
      console.log("[AI Coach] 🎯 Orchestrator Lifecycle: Creating new instance");

      const orchestrator = new VoiceCoachOrchestrator();
      orchestratorRef.current = orchestrator;

      orchestrator.setUserId(user.id);
      orchestrator.setUserName(profile.full_name || "there");

      orchestrator.initPromise.then(() => {
        console.log("[AI Coach] ✅ Orchestrator Lifecycle: Ready");
        setIsOrchestratorReady(true);
      }).catch(error => {
        console.error("[AI Coach] ❌ Orchestrator Lifecycle: Init failed:", error);
        setConnectionError("Failed to initialize voice system. Voice features may not work.");
      });
    }

    return () => {
      if (orchestratorRef.current) {
        console.log("[AI Coach] 🧹 Orchestrator Lifecycle: Cleaning up");
        orchestratorRef.current.cleanup();
        orchestratorRef.current = null;
        setIsOrchestratorReady(false);
      }
    };
  }, [user?.id, profile?.id, profile?.full_name]);

  // Fetch token usage when drawer opens
  useEffect(() => {
    if (!user?.id || !isCreditsOpen) return;

    const fetchUsage = async () => {
      const usage = await tokenLimitService.getTokenUsage(user.id);
      const plan = profile?.plan || "free";
      const limits = tokenLimitService.getLimitsForPlan(plan);
      
      if (usage) {
        setTokenUsage({
          dailyUsed: usage.tokens_used_today,
          dailyLimit: limits.daily,
          monthlyUsed: usage.tokens_used_month,
          monthlyLimit: limits.monthly,
          plan: plan
        });
      } else {
        // Fallback if no usage record yet
        setTokenUsage({
          dailyUsed: 0,
          dailyLimit: limits.daily,
          monthlyUsed: 0,
          monthlyLimit: limits.monthly,
          plan: plan
        });
      }
    };

    fetchUsage();
  }, [user?.id, profile?.plan, isCreditsOpen]);

  // Handle language changes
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
            console.error("[AI Coach] ❌ Failed to update orchestrator language:", error);
          });
      }
    }
  }, [language, isOrchestratorReady]);

  // Setup event listeners and welcome message
  useEffect(() => {
    if (!user || !profile) return;

    const welcomeMessages = {
      "en": `Hi ${profile.full_name || "there"}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
      "fr": `Bonjour ${profile.full_name || "there"} ! Je suis votre coach IA Thrive Wealthy Life. Comment puis-je vous aider aujourd'hui ?`,
      "es": `¡Hola ${profile.full_name || "there"}! Soy tu coach de IA Thrive Wealthy Life. ¿Cómo puedo apoyarte hoy?`,
      "ar": `مرحباً ${profile.full_name || "there"}! أنا مدربك الذكي في Thrive Wealthy Life. كيف يمكنني مساعدتك اليوم؟`
    };

    const welcomeMessage: AICoachMessage = {
      role: "assistant",
      content: welcomeMessages[language as keyof typeof welcomeMessages] || welcomeMessages["en"],
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => {
       if (prev.length === 0) {
           return [welcomeMessage];
       }
       return prev;
    });

    setInitialLoading(false);

    // Event handlers
    const handleTranscriptionCompleted = ({ text, context }: { text: string; context?: any }) => {
      const mode = orchestratorRef.current?.getCurrentMode();
      console.log("[AI Coach] 📝 Transcription completed:", { text, mode, context });

      if (mode === "transcription-only") {
          console.log("[AI Coach] 📝 Voice-to-text transcription:", text);
          setInput(text);
          setListening(false);
          setVoiceStatus("idle");
        } else if (mode === "full-conversation") {
          console.log("[AI Coach] 📝 Live Mode transcription - sending to thread:", text);
          handleSendMessage(text);
        }
    };

    const handleAICompleted = ({ fullText }: { fullText: string }) => {
        if (isLiveMode) {
          console.log("[AI Coach] 🤖 Live Mode AI response complete:", fullText.substring(0, 50));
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

    const handleConversationStarted = () => {
        console.log("[AI Coach] 📞 Conversation started - showing welcome state");
        setVoiceStatus("thinking");
        
        const welcomePlaceholder: AICoachMessage = {
          role: "assistant",
          content: "...",
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, welcomePlaceholder]);
    };

    const handleEmotionDetected = (data: any) => {
        setCurrentEmotion({ emotion: data.emotion, confidence: data.confidence });
    };

    const handleLanguageDetected = (data: any) => {
        console.log("[AI Coach] 🌍 Language detected:", data.language);
        setCurrentLanguage(data.language);
        if (orchestratorRef.current) {
          orchestratorRef.current.setLanguage(data.language);
        }
    };

    const handleVoiceChanged = (data: any) => {
        console.log("[AI Coach] Voice changed event:", data);
        if (data.persona?.voiceId) {
          setCurrentVoiceId(data.persona.voiceId);
          setCurrentVoiceName(data.persona.name);
        }
    };

    const handlePillarSwitched = (data: any) => {
        console.log("[AI Coach] Context switched:", data.context);
        setCurrentContext(data.context);
        setSuggestedPillar(null);
    };

    const handlePillarSuggested = (data: any) => {
        setSuggestedPillar({ suggested: data.suggested, confidence: data.confidence });
    };

    const handleInputLevel = (data: { level: number }) => {
        setInputAudioLevel(data.level);
    };

    const handleOutputLevel = (data: { level: number }) => {
        setOutputAudioLevel(data.level);
    };

    const handleConversationEnded = () => {
        console.log("[AI Coach] 🛑 Conversation ended");
        setIsLiveMode(false);
        setVoiceStatus("idle");
        setInputAudioLevel(0);
        setOutputAudioLevel(0);
        setShowFullscreenWave(false);
    };

    // Attach event listeners
    voiceEventBus.on("transcription.completed", handleTranscriptionCompleted);
    voiceEventBus.on("transcription.error", handleTranscriptionError);
    voiceEventBus.on("ai.thinking", handleAIThinking);
    voiceEventBus.on("ai.completed", handleAICompleted);
    voiceEventBus.on("ai.error", handleAIError);
    voiceEventBus.on("playback.started", handlePlaybackStarted);
    voiceEventBus.on("playback.ended", handlePlaybackEnded);
    voiceEventBus.on("conversation.started", handleConversationStarted);
    voiceEventBus.on("emotion.detected", handleEmotionDetected);
    voiceEventBus.on("language.detected", handleLanguageDetected);
    voiceEventBus.on("voice.changed", handleVoiceChanged);
    voiceEventBus.on("pillar.switched", handlePillarSwitched);
    voiceEventBus.on("pillar.suggested", handlePillarSuggested);
    voiceEventBus.on("audio.input.level", handleInputLevel);
    voiceEventBus.on("audio.output.level", handleOutputLevel);

    return () => {
      voiceEventBus.off("transcription.completed", handleTranscriptionCompleted);
      voiceEventBus.off("transcription.error", handleTranscriptionError);
      voiceEventBus.off("ai.thinking", handleAIThinking);
      voiceEventBus.off("ai.completed", handleAICompleted);
      voiceEventBus.off("ai.error", handleAIError);
      voiceEventBus.off("playback.started", handlePlaybackStarted);
      voiceEventBus.off("playback.ended", handlePlaybackEnded);
      voiceEventBus.off("conversation.started", handleConversationStarted);
      voiceEventBus.off("emotion.detected", handleEmotionDetected);
      voiceEventBus.off("language.detected", handleLanguageDetected);
      voiceEventBus.off("voice.changed", handleVoiceChanged);
      voiceEventBus.off("pillar.switched", handlePillarSwitched);
      voiceEventBus.off("pillar.suggested", handlePillarSuggested);
      voiceEventBus.off("audio.input.level", handleInputLevel);
      voiceEventBus.off("audio.output.level", handleOutputLevel);
    };
  }, [user, profile, language, isLiveMode, listening, currentThreadId]);

  // Voice Functions
  const toggleListening = useCallback(async () => {
    if (listening || isTranscribing) {
      console.log("[AI Coach] 🛑 Stopping voice-to-text capture...");
      if (orchestratorRef.current) {
        orchestratorRef.current.stopTranscription();
      }
      setListening(false);
      setIsTranscribing(false);
      setVoiceStatus("idle");
    } else {
      console.log("[AI Coach] Checking microphone permission...");
      const permissionResult = await micPermissionService.requestPermission();
      
      if (!permissionResult.canCapture) {
        console.error("[AI Coach] ❌ Microphone permission denied");
        setConnectionError(permissionResult.message || "Microphone access denied");
        return;
      }

      if (!orchestratorRef.current || !isOrchestratorReady) {
        console.error("[AI Coach] Orchestrator not ready for transcription");
        setConnectionError("Voice system not ready. Please wait a moment and try again.");
        return;
      }

      try {
        console.log("[AI Coach] 🎤 Starting voice-to-text capture (transcription-only mode)...");
        await orchestratorRef.current.startTranscriptionOnly();
        setListening(true);
        setIsTranscribing(true);
        setVoiceStatus("listening");
        setConnectionError(null);
      } catch (error) {
        console.error("[AI Coach] ❌ Failed to start voice-to-text:", error);
        setConnectionError(error instanceof Error ? error.message : "Could not access microphone.");
        setListening(false);
        setIsTranscribing(false);
        setVoiceStatus("idle");
      }
    }
  }, [listening, isTranscribing, isOrchestratorReady]);

  const handleStopLiveMode = async () => {
    console.log("[AI Coach] 🛑 Stopping Live Mode...");
    try {
      if (orchestratorRef.current) {
        await orchestratorRef.current.stopConversation();
      }
      setIsLiveMode(false);
      setListening(false);
      setVoiceStatus("idle");
      setInputAudioLevel(0);
      setOutputAudioLevel(0);
      setShowFullscreenWave(false);
    } catch (error) {
      console.error("[AI Coach] ❌ Error stopping Live Mode:", error);
      setIsLiveMode(false);
      setListening(false);
      setVoiceStatus("idle");
    }
  };

  const startLiveMode = async () => {
    console.log("[AI Coach] Checking microphone permission for Live Mode...");
    const permissionResult = await micPermissionService.requestPermission();
    
    if (!permissionResult.canCapture) {
      setConnectionError(permissionResult.message || "Microphone access denied");
      return;
    }

    if (!orchestratorRef.current) {
      setConnectionError("Voice system not ready.");
      return;
    }

    if (!isOrchestratorReady) {
      toast({
        title: "Voice System Initializing",
        description: "Please wait a moment for the voice system to finish initializing...",
        variant: "default",
      });
      return;
    }

    console.log("[AI Coach] 📞 Starting Live Mode...");
    setIsLiveMode(true);
    setListening(true);
    setVoiceStatus("listening");
    setShowFullscreenWave(true);

    try {
      await orchestratorRef.current.startConversation(
        user!.id, 
        currentThreadId,
        profile?.full_name?.split(' ')[0] || "Friend"
      );
    } catch (error) {
      console.error("[AI Coach] ❌ Failed to start Live Mode:", error);
      toast({
        title: "Cannot Start Voice Call",
        description: error instanceof Error ? error.message : "Failed to start live mode",
        variant: "destructive",
      });
      handleStopLiveMode();
    }
  };

  const handleVoiceChange = useCallback(
    async (voiceId: string) => {
      console.log("[AI Coach] 🎤 Voice changed:", voiceId);
      setCurrentVoiceId(voiceId);
      chatPrefs.setVoiceId(voiceId);
      toast({
        title: `✅ Voice updated`,
        description: `Voice changed successfully`,
        duration: 2000
      });
    },
    [chatPrefs, toast]
  );

  // Meditation Handlers
  const handleMeditationSelect = (meditation: MeditationItem) => {
    setSelectedMeditation(meditation);
    setShowMeditationPicker(false);
  };

  const handleOpenMeditationPicker = async () => {
    setShowMeditationPicker(true);
    if (availableMeditations.length === 0) {
      try {
        const items = await meditationLibraryService.getAll();
        setAvailableMeditations(items);
      } catch (error) {
        console.error("Failed to load meditations:", error);
      }
    }
  };

  const acceptPillarSuggestion = () => {
    if (suggestedPillar && orchestratorRef.current) {
      const contextId = suggestedPillar.suggested.toLowerCase();
      if (CONTEXT_OPTIONS[contextId as keyof typeof CONTEXT_OPTIONS]) {
        setCurrentContext(contextId);
        setSuggestedPillar(null);
      }
    }
  };

  const retryConnection = () => {
    setConnectionError(null);
    if (input.trim()) {
      handleSendMessage(input);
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

  const displayMessages = messages as UIMessage[];

  return (
    <div className="flex flex-col h-screen bg-background relative">
      <div className="flex-shrink-0 w-full bg-background border-b">
        <div className="max-w-4xl mx-auto">
          <CoachHeader
            title="TWL AI Coach"
            onClear={handleClearThread}
            onHistory={handleHistoryOpen}
            onCredits={() => setCreditsOpen(true)}
            onClose={() => router.push("/today")}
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
              The AI is taking longer than usual. Your request is still processing...
            </AlertDescription>
          </Alert>
        </div>
      )}

      <div className="flex-1 overflow-hidden relative">
        {/* Voice Status Overlay */}
        <AnimatePresence>
          {(voiceStatus !== "idle" || currentEmotion || currentLanguage !== "en" || isLiveMode) && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/60 to-transparent backdrop-blur-sm"
            >
              <div className="max-w-4xl mx-auto px-4 py-3">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {voiceStatus === "listening" && (
                        <>
                          <VoiceVisualizer active={true} bars={12} height={20} />
                          <span className="text-sm font-medium text-white">Listening...</span>
                        </>
                      )}
                      {voiceStatus === "thinking" && (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                          <span className="text-sm font-medium text-white">Thinking...</span>
                        </>
                      )}
                      {voiceStatus === "speaking" && (
                        <>
                          <VoiceVisualizer active={true} bars={12} height={20} />
                          <span className="text-sm font-medium text-white">Speaking...</span>
                        </>
                      )}
                      {isLiveMode && voiceStatus === "idle" && (
                        <span className="text-sm font-medium text-green-400">🔴 Live Mode Active</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {currentEmotion && (
                        <Badge variant="secondary" className="bg-pink-500/20 text-pink-200 border-pink-400/30">
                          <Heart className="h-3 w-3 mr-1" />
                          {currentEmotion.emotion}
                        </Badge>
                      )}
                      {currentLanguage && currentLanguage !== "en" && (
                        <Badge variant="secondary" className="bg-blue-500/20 text-blue-200 border-blue-400/30">
                          <Globe className="h-3 w-3 mr-1" />
                          {currentLanguage.toUpperCase()}
                        </Badge>
                      )}
                      {!isLiveMode && voiceStatus === "idle" && (
                        <button
                          onClick={handleOpenMeditationPicker}
                          className="text-xs text-white/80 hover:text-white underline"
                        >
                          Meditate
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {(voiceStatus === "listening" || inputAudioLevel > 0) && (
                      <div className="flex-1 flex flex-col gap-1">
                        <span className="text-[10px] text-white/60 uppercase tracking-wider">Input</span>
                        <VoiceVisualizer 
                          active={voiceStatus === "listening"} 
                          bars={16} 
                          height={32} 
                          inputLevel={inputAudioLevel}
                          mode="input"
                        />
                      </div>
                    )}
                    {(voiceStatus === "speaking" || outputAudioLevel > 0) && (
                      <div className="flex-1 flex flex-col gap-1">
                        <span className="text-[10px] text-white/60 uppercase tracking-wider">Output</span>
                        <VoiceVisualizer 
                          active={voiceStatus === "speaking"} 
                          bars={16} 
                          height={32} 
                          inputLevel={outputAudioLevel}
                          mode="output"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {isLiveMode && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-lg p-4 mb-4 absolute top-24 left-4 right-4 z-10"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <div className="relative">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                    <div className="absolute inset-0 w-3 h-3 bg-red-500 rounded-full animate-ping opacity-75" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-foreground">
                        {voiceStatus === "listening" ? "Listening..." : voiceStatus === "speaking" ? "AI Speaking..." : "Processing..."}
                      </span>
                    </div>
                  </div>
                </div>
                <Button onClick={handleStopLiveMode} variant="destructive" size="sm" className="gap-2 shrink-0">
                  <PhoneOff className="w-4 h-4" />
                  Hang Up
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="h-full max-w-4xl mx-auto flex flex-col">
          <MessageList messages={displayMessages} isLoading={isLoading} />
        </div>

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

      <div className="border-t border-white/10 bg-black/40 backdrop-blur-md pb-safe">
        <ChatComposer
          onSend={handleSendMessage}
          isStreaming={isLoading}
          listening={listening}
          toggleListening={toggleListening}
          onStartLiveCall={startLiveMode}
          micLevel={micLevel}
        />
      </div>

      <div className="flex-shrink-0 bg-background/80 backdrop-blur border-t border-slate-100 dark:border-slate-800">
         <div className="max-w-4xl mx-auto px-4 py-2">
            <p className="text-[10px] text-center text-muted-foreground/60 leading-tight">
              TWL AI provides general information only. Not medical, financial, or professional advice.
            </p>
         </div>
      </div>

      {showMeditationPicker && (
        <MeditationPicker
          meditations={availableMeditations}
          reasoning={meditationReasoning}
          onSelect={handleMeditationSelect}
          onClose={() => setShowMeditationPicker(false)}
        />
      )}

      {selectedMeditation && (
        <MeditationMiniPlayer
          meditation={selectedMeditation}
          onClose={() => setSelectedMeditation(null)}
        />
      )}

      <LiveConversationMode
        isActive={isLiveMode}
        onEndCall={handleStopLiveMode}
        coachName={currentVoiceName || "AI Coach"}
        coachGender={currentGender}
        voiceStatus={voiceStatus}
      />

      <FullscreenWaveAnimation
        isActive={showFullscreenWave && !isLiveMode}
        onClose={handleStopLiveMode}
        userName={profile?.full_name?.split(' ')[0]}
        audioLevel={Math.max(inputAudioLevel, outputAudioLevel)}
      />

      <Sheet open={isHistoryOpen} onOpenChange={setHistoryOpen}>
        <SheetContent className="w-full sm:max-w-md p-0">
          {user && (
            <TranscriptHistoryPanel
              userId={user.id}
              onSelectSession={handleSelectHistoryItem}
              isOpen={isHistoryOpen}
            />
          )}
        </SheetContent>
      </Sheet>

      <ChatSettingsDrawer
        open={isCreditsOpen}
        onOpenChange={setCreditsOpen}
        usageData={tokenUsage || undefined}
      />
    </div>
  );
}