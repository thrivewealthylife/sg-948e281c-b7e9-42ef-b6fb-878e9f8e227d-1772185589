import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi, Heart, Globe, Brain, PhoneOff, Phone, Send, Settings, Sparkles, Volume2, X } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/router";
import { voiceChatService } from "@/services/voiceChatService";
import { ScrollArea } from "@/components/ui/scroll-area";
import { VoicePersonaSelector } from "@/components/settings/VoicePersonaSelector";
import { MeditationPicker } from "@/components/chat/MeditationPicker";
import { MeditationMiniPlayer } from "@/components/chat/MeditationMiniPlayer";
import { Badge } from "@/components/ui/badge";
import { meditationLibraryService, type MeditationItem } from "@/services/contentLibraryService";
import { ThreadSidebar } from "@/components/chat/ThreadSidebar";
import { Button } from "@/components/ui/button";
import { VoiceCoach } from "@/components/chat/VoiceCoach";
import { FullscreenWaveAnimation } from "@/components/chat/FullscreenWaveAnimation";
import { LiveConversationMode } from "@/components/chat/LiveConversationMode";
import { TranscriptHistoryPanel } from "@/components/chat/TranscriptHistoryPanel";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/contexts/I18nContext";
import { VoiceCoachOrchestrator } from "@/services/voice/voiceCoachOrchestrator";
import { tokenLimitService } from "@/services/tokenLimitService";
import { StreamAdapter } from "@/lib/stream-adapter";
import { voiceEventBus } from "@/services/voiceEventBus";
import { micPermissionService } from "@/services/voice/micPermissionService";
import { AnimatePresence, motion } from "framer-motion";
import { VoiceVisualizer } from "@/components/chat/VoiceVisualizer";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { SupportedLanguage } from "@/services/voice/languageDetectionService";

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

  // 🎯 NEW: Real-time audio visualization levels
  const [inputAudioLevel, setInputAudioLevel] = useState(0);
  const [outputAudioLevel, setOutputAudioLevel] = useState(0);
  const [showFullscreenWave, setShowFullscreenWave] = useState(false);

  // Thread management state
  const [threads, setThreads] = useState<{
    today: Array<{ id: string; title: string; created_at: string }>;
    past: Array<{ id: string; title: string; created_at: string }>;
  }>({ today: [], past: [] });
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);

  // Advanced voice feature states
  const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>("en");
  const [currentVoiceId, setCurrentVoiceId] = useState<string>("");
  const [currentContext, setCurrentContext] = useState<string>("general");
  const [currentGender, setCurrentGender] = useState<"male" | "female">("female");
  const [suggestedPillar, setSuggestedPillar] = useState<{ suggested: string; confidence: number } | null>(null);

  // Meditation state
  const [showMeditationPicker, setShowMeditationPicker] = useState(false);
  const [selectedMeditation, setSelectedMeditation] = useState<MeditationItem | null>(null);
  const [availableMeditations, setAvailableMeditations] = useState<MeditationItem[]>([]);
  const [meditationReasoning, setMeditationReasoning] = useState("Recommended meditations based on your session.");

  // Track selected voice name for UI
  const [currentVoiceName, setCurrentVoiceName] = useState<string>("AI Coach");

  // Token usage for drawer
  const [tokenUsage, setTokenUsage] = useState<{
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
    plan: string;
  } | null>(null);

  // Voice preference state (ElevenLabs voice_id)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>("");

  const orchestratorRef = useRef<VoiceCoachOrchestrator | null>(null);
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
        const limits = tokenLimitService.getLimitsForPlan(profile?.plan || "free");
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
      console.log("[AI Coach] History drawer opened, loading threads...");
      loadConversationHistory();
    }
  }, [isHistoryOpen, user]);

  const loadConversationHistory = async () => {
    if (!user) {
      console.log("[AI Coach] Cannot load history - no user");
      return;
    }

    console.log("[AI Coach] Loading conversation history for user:", user.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        console.log("[AI Coach] No session token available");
        return;
      }

      console.log("[AI Coach] Fetching from /api/agent/threads...");
      const response = await fetch("/api/agent/threads", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      console.log("[AI Coach] Threads API response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[AI Coach] Threads API error:", errorText);
        throw new Error("Failed to load threads");
      }

      const threadsData = await response.json();
      console.log("[AI Coach] Received threads data:", threadsData);

      setThreads({
        today: threadsData.today || [],
        past: threadsData.past || []
      });

      console.log("[AI Coach] Thread state updated:", {
        todayCount: threadsData.today?.length || 0,
        pastCount: threadsData.past?.length || 0
      });
    } catch (error) {
      console.error("[AI Coach] Failed to load conversation history:", error);
      toast({
        title: "Failed to load history",
        description: "Could not load conversation history. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleHistoryOpen = () => {
    setHistoryOpen(true);
  };

  const handleSelectThread = async (threadId: string) => {
    console.log("[AI Coach] Loading thread:", threadId);
    setCurrentThreadId(threadId);
    setHistoryOpen(false);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const response = await fetch(`/api/agent/thread/${threadId}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to load thread");

      const threadData = await response.json();
      
      // Convert thread messages to chat format
      const threadMessages: AICoachMessage[] = threadData.messages.map((msg: any) => ({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.content,
        timestamp: msg.created_at
      }));

      setMessages(threadMessages);
      
      toast({
        title: "Thread loaded",
        description: threadData.title || "Previous conversation",
        duration: 2000
      });
    } catch (error) {
      console.error("[AI Coach] Failed to load thread:", error);
      toast({
        title: "Failed to load thread",
        description: "Could not load the conversation. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteThread = async (threadId: string) => {
    console.log("[AI Coach] Deleting thread:", threadId);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const response = await fetch(`/api/agent/thread/${threadId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to delete thread");

      // Remove from local state
      setThreads(prev => ({
        today: prev.today.filter(t => t.id !== threadId),
        past: prev.past.filter(t => t.id !== threadId)
      }));

      // If we deleted the current thread, clear messages
      if (threadId === currentThreadId) {
        handleClearThread();
        setCurrentThreadId(null);
      }

      toast({
        title: "Thread deleted",
        description: "Conversation deleted successfully",
        duration: 2000
      });
    } catch (error) {
      console.error("[AI Coach] Failed to delete thread:", error);
      toast({
        title: "Failed to delete",
        description: "Could not delete the conversation. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleRenameThread = async (threadId: string, newTitle: string) => {
    console.log("[AI Coach] Renaming thread:", threadId, newTitle);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const response = await fetch(`/api/agent/thread/${threadId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ title: newTitle })
      });

      if (!response.ok) throw new Error("Failed to rename thread");

      // Update local state
      setThreads(prev => ({
        today: prev.today.map(t => t.id === threadId ? { ...t, title: newTitle } : t),
        past: prev.past.map(t => t.id === threadId ? { ...t, title: newTitle } : t)
      }));

      toast({
        title: "Thread renamed",
        description: newTitle,
        duration: 2000
      });
    } catch (error) {
      console.error("[AI Coach] Failed to rename thread:", error);
      toast({
        title: "Failed to rename",
        description: "Could not rename the conversation. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleNewThread = () => {
    console.log("[AI Coach] Starting new thread");
    setCurrentThreadId(null);
    handleClearThread();
    setHistoryOpen(false);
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
        console.log("[AI Coach] 🌊 Starting agent chat stream with thread:", currentThreadId || "new");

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
            threadId: currentThreadId, // Pass current thread or null to create new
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

        if (!response.body) {
          throw new Error("No response body");
        }

        // Read stream
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          
          // Check if this is a thread metadata chunk (JSON)
          if (chunk.startsWith('{"threadId":')) {
            try {
              const metadata = JSON.parse(chunk);
              if (metadata.threadId && !currentThreadId) {
                console.log("[AI Coach] 🆕 New thread created:", metadata.threadId);
                setCurrentThreadId(metadata.threadId);
                
                // Reload thread list to show new thread
                if (user) {
                  loadConversationHistory();
                }
              }
              continue; // Skip metadata chunks from accumulation
            } catch (e) {
              // Not JSON, treat as regular text
            }
          }
          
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

        console.log("[AI Coach] ✅ Agent chat stream completed");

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

  // Create orchestrator ONCE on mount (depend only on user ID)
  useEffect(() => {
    if (!user?.id || !profile?.id) return;

    console.log("[AI Coach] 🎤 Orchestrator Lifecycle: Mounting/Updating User...");

    // Create orchestrator only if it doesn't exist
    if (!orchestratorRef.current) {
      console.log("[AI Coach] 🎯 Orchestrator Lifecycle: Creating new instance");

      const orchestrator = new VoiceCoachOrchestrator();
      orchestratorRef.current = orchestrator;

      // Set user context
      orchestrator.setUserId(user.id);
      orchestrator.setUserName(profile.full_name || "there");

      // Wait for initialization
      orchestrator.initPromise.then(() => {
        console.log("[AI Coach] ✅ Orchestrator Lifecycle: Ready");
        setIsOrchestratorReady(true);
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
  }, [user?.id, profile?.id, profile?.full_name]); // Include user name for personalization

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

    // Only set welcome message if no messages exist (clean slate)
    setMessages(prev => {
       if (prev.length === 0) {
           return [welcomeMessage];
       }
       return prev;
    });

    setInitialLoading(false);

    // Event handlers
    const handleTranscriptionCompleted = ({ text, context }: { text: string; context?: any }) => {
      // Check orchestrator mode
      const mode = orchestratorRef.current?.getCurrentMode();
      console.log("[AI Coach] 📝 Transcription completed:", { text, mode, context });

      if (mode === "transcription-only") {
          // Voice-to-text input: show in input field
          console.log("[AI Coach] 📝 Voice-to-text transcription:", text);
          setInput(text);
          setListening(false);
          setVoiceStatus("idle");
        } else if (mode === "full-conversation") {
          // Live Mode - send directly to chat API (will be saved to thread)
          console.log("[AI Coach] 📝 Live Mode transcription - sending to thread:", text);
          handleSendMessage(text);
        }
    };

    const handleAICompleted = ({ fullText }: { fullText: string }) => {
        // In Live Mode, AI responses are already handled by handleSendMessage
        // This event is redundant but kept for potential future use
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
        
        // Add a temporary welcome message placeholder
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
        // Auto-update orchestrator language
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

    // 🎯 NEW: Audio level handlers for real-time visualization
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

    // Remove old listeners to prevent duplicates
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
    
    // 🎯 NEW: Audio level events
    voiceEventBus.on("audio.input.level", handleInputLevel);
    voiceEventBus.on("audio.output.level", handleOutputLevel);

    return () => {
      // Cleanup event listeners only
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
      
      // 🎯 NEW: Cleanup audio level events
      voiceEventBus.off("audio.input.level", handleInputLevel);
      voiceEventBus.off("audio.output.level", handleOutputLevel);
    };
  }, [user, profile, language, isLiveMode, listening, currentThreadId]);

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

  // Define handleStopLiveMode BEFORE it's used in startLiveMode or JSX
  const handleStopLiveMode = async () => {
    console.log("[AI Coach] 🛑 Stopping Live Mode...");
    
    try {
      if (orchestratorRef.current) {
        console.log("[AI Coach] 🔄 Calling orchestrator.stopConversation()...");
        await orchestratorRef.current.stopConversation();
        console.log("[AI Coach] ✅ Orchestrator stopped");
      }
      
      // Reset all state
      setIsLiveMode(false);
      setListening(false);
      setVoiceStatus("idle");
      setInputAudioLevel(0);
      setOutputAudioLevel(0);
      setShowFullscreenWave(false);
      
      console.log("[AI Coach] ✅ Live Mode stopped successfully");
    } catch (error) {
      console.error("[AI Coach] ❌ Error stopping Live Mode:", error);
      
      // Force reset state even on error
      setIsLiveMode(false);
      setListening(false);
      setVoiceStatus("idle");
      setInputAudioLevel(0);
      setOutputAudioLevel(0);
      setShowFullscreenWave(false);
    }
  };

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

    // CRITICAL: Wait for orchestrator to be ready
    if (!isOrchestratorReady) {
      console.error("[AI Coach] Orchestrator not ready yet");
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
      console.log("[AI Coach] 📞 Calling orchestrator.startConversation()...");
      await orchestratorRef.current.startConversation(
        user!.id, 
        currentThreadId,
        profile?.full_name?.split(' ')[0] || "Friend"
      );
      console.log("[AI Coach] 📞 Conversation started, setting UI state...");
      setListening(true);
      setVoiceStatus("listening");
      console.log("[AI Coach] ✅ Live Mode fully activated");
    } catch (error) {
      console.error("[AI Coach] ❌ Failed to start Live Mode:", error);
      
      const errorMessage = error instanceof Error ? error.message : "Failed to start live mode";
      
      toast({
        title: "Cannot Start Voice Call",
        description: errorMessage,
        variant: "destructive",
      });
      
      setIsLiveMode(false);
      setListening(false);
      setVoiceStatus("idle");
      setShowFullscreenWave(false);
    }
  };

  const endLiveMode = async () => {
    await handleStopLiveMode();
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

  const handleClose = () => {
    router.push("/today");
  };

  // Meditation handlers
  const handleMeditationSelect = (meditation: MeditationItem) => {
    setSelectedMeditation(meditation);
    setShowMeditationPicker(false);
  };

  const handleCloseMeditationPlayer = () => {
    setSelectedMeditation(null);
  };

  const handleOpenMeditationPicker = async () => {
    setShowMeditationPicker(true);
    // Load some default meditations if empty
    if (availableMeditations.length === 0) {
      try {
        // Fetch all active meditations
        const items = await meditationLibraryService.getAll();
        setAvailableMeditations(items);
      } catch (error) {
        console.error("Failed to load meditations:", error);
      }
    }
  };

  // Accept pillar suggestion
  const acceptPillarSuggestion = () => {
    if (suggestedPillar && orchestratorRef.current) {
      const contextId = suggestedPillar.suggested.toLowerCase();
      if (CONTEXT_OPTIONS[contextId as keyof typeof CONTEXT_OPTIONS]) {
        setCurrentContext(contextId);
        setSuggestedPillar(null);
      }
    }
  };

  // Handle voice changes from settings
  const handleVoiceChange = useCallback(
    async (voiceId: string) => {
      console.log("[AI Coach] 🎤 Voice changed:", voiceId);
      setSelectedVoiceId(voiceId);
      chatPrefs.setVoiceId(voiceId);

      // Update orchestrator with new voice ID
      if (orchestratorRef.current && isOrchestratorReady) {
        try {
          toast({
            title: `✅ Voice updated`,
            description: `Voice changed successfully`,
            duration: 2000
          });
        } catch (error) {
          console.error("[AI Coach] Failed to update orchestrator voice:", error);
          toast({
            title: "⚠️ Voice Update",
            description: "Voice will be used on next session",
            duration: 2000
          });
        }
      } else {
        console.log("[AI Coach] ℹ️ Orchestrator not ready, voice will be used on next session");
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

  const handleGenderChange = (gender: "male" | "female") => {
    chatPrefs.setCoachGender(gender);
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
        {/* Voice Status Bar */}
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
                  {/* Top Row: Status and Badges */}
                  <div className="flex items-center justify-between">
                    {/* Left: Voice Status */}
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

                    {/* Right: Badges and Actions */}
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
                      {currentContext !== "general" && (
                        <Badge variant="secondary" className="bg-purple-500/20 text-purple-200 border-purple-400/30">
                          <Brain className="h-3 w-3 mr-1" />
                          {currentContext}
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

                  {/* Bottom Row: Audio Visualizers */}
                  <div className="flex gap-2">
                    {/* Input Visualizer (Microphone) */}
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

                    {/* Output Visualizer (Speaker) */}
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
              className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-lg p-4 mb-4"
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
                        {voiceStatus === "listening" && "Listening..."}
                        {voiceStatus === "thinking" && "Processing..."}
                        {voiceStatus === "speaking" && "AI Speaking..."}
                      </span>
                    </div>
                    
                    <div className="flex gap-2">
                      {voiceStatus === "listening" && inputAudioLevel > 0 && (
                        <VoiceVisualizer 
                          audioLevel={inputAudioLevel} 
                          color="blue"
                          label="Your Voice"
                        />
                      )}
                      {voiceStatus === "speaking" && outputAudioLevel > 0 && (
                        <VoiceVisualizer 
                          audioLevel={outputAudioLevel} 
                          color="purple"
                          label="AI Voice"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Hang Up Button */}
                <Button
                  onClick={handleStopLiveMode}
                  variant="destructive"
                  size="sm"
                  className="gap-2 shrink-0"
                >
                  <PhoneOff className="w-4 h-4" />
                  Hang Up
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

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
        <SheetContent className="w-full sm:max-w-md p-0">
          <ThreadSidebar
            threads={threads}
            currentThreadId={currentThreadId}
            onSelectThread={handleSelectThread}
            onNewThread={handleNewThread}
            onDeleteThread={handleDeleteThread}
            onRenameThread={handleRenameThread}
          />
          <ScrollArea className="h-full">
            <div className="p-4 space-y-6">
              <div>
                <h3 className="text-sm font-medium mb-2">Coach Voice</h3>
                <VoicePersonaSelector
                  value={chatPrefs.prefs.coachGender || "female"}
                  onValueChange={handleGenderChange}
                />
              </div>

              {/* Call History */}
              {user && (
                <div>
                  <TranscriptHistoryPanel
                    userId={user.id}
                    onSelectTranscript={(transcript) => {
                      console.log("Selected transcript:", transcript);
                      // Optionally load transcript into chat view
                    }}
                  />
                </div>
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Settings Drawer */}
      <ChatSettingsDrawer
        isOpen={isDrawerOpen}
        onClose={() => setDrawerOpen(false)}
        currentGender={chatPrefs.prefs.coachGender}
        onGenderChange={chatPrefs.setCoachGender}
        selectedVoiceId={selectedVoiceId}
        onVoiceChange={handleVoiceChange}
        tokenUsage={tokenUsage}
      />

      {/* Meditation Picker Modal */}
      {showMeditationPicker && (
        <MeditationPicker
          meditations={availableMeditations}
          reasoning={meditationReasoning}
          onSelect={handleMeditationSelect}
          onClose={() => setShowMeditationPicker(false)}
        />
      )}

      {/* Meditation Mini Player */}
      {selectedMeditation && (
        <MeditationMiniPlayer
          meditation={selectedMeditation}
          onClose={handleCloseMeditationPlayer}
        />
      )}

      {/* Live Conversation Mode Overlay */}
      <LiveConversationMode
        isActive={isLiveMode}
        onEndCall={handleStopLiveMode}
        coachName={currentVoiceName || "AI Coach"}
        coachGender={currentGender}
        voiceStatus={voiceStatus}
      />

      {/* Fullscreen Wave Animation */}
      <FullscreenWaveAnimation
        isActive={showFullscreenWave && !isLiveMode}
        onClose={handleStopLiveMode}
        userName={profile?.full_name?.split(' ')[0]}
        audioLevel={Math.max(inputAudioLevel, outputAudioLevel)}
      />
    </div>
  );
}