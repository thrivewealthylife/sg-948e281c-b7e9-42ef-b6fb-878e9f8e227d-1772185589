import { useState, useEffect, useCallback, useRef } from "react";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage as ServiceMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/router";
import { voiceChatService } from "@/services/voiceChatService";
import { hybridTtsService, TTSPreferences } from "@/services/hybridTtsService";

export type AICoachMessage = Omit<UIMessage, "role"> & {
  role: ServiceMessage["role"];
  timestamp?: string;
};

export default function AICoachPage() {
  const router = useRouter();
  const { user, profile } = useUniversalAuth();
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
  const [ttsPreferences, setTtsPreferences] = useState<TTSPreferences | null>(null);
  
  // Voice chat state management
  const voiceChatInitialized = useRef(false);
  const pendingTranscript = useRef("");
  const transcriptTimeout = useRef<number | null>(null);

  // Request queuing and cancellation
  const abortControllerRef = useRef<AbortController | null>(null);
  const messageQueueRef = useRef<string[]>([]);
  const isProcessingRef = useRef(false);

  // Load TTS preferences
  useEffect(() => {
    if (!user) return;

    hybridTtsService.getUserTTSPreferences(user.id).then(prefs => {
      if (prefs) {
        setTtsPreferences(prefs);
      }
    }).catch(err => {
      console.error("[AI Coach] Failed to load TTS preferences:", err);
    });
  }, [user]);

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

      // Cancel previous request if still in flight
      if (abortControllerRef.current) {
        console.log("[AI Coach] Cancelling previous request");
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }

      // Add to queue if already processing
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

      const newMessages: AICoachMessage[] = [...messages, userMessage];
      setMessages(newMessages);
      setInput("");
      setIsLoading(true);
      setShowSlowWarning(false);
      setConnectionError(null);

      // CRITICAL: Pause voice chat while processing to prevent loops
      if (listening) {
        await voiceChatService.pauseForSpeech();
      }

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Request timeout")), 30000)
      );

      try {
        const responsePromise = openAiService.sendMessage(
          message,
          { userId: user.id, userName: profile.full_name || "User" },
          newMessages as ServiceMessage[]
        );

        const response = await Promise.race([responsePromise, timeout]);

        if (abortController.signal.aborted) {
          console.log("[AI Coach] Request was aborted");
          return;
        }

        if (response.metadata?.error) {
          throw new Error(response.message);
        }

        const assistantMessage: AICoachMessage = {
          role: "assistant",
          content: response.message,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        setConnectionError(null);

        // CRITICAL: Speak response if voice chat is active
        // Use cached preferences from service which are validated against user tier
        const activePrefs = voiceChatService.getCachedTTSPreferences() || ttsPreferences;
        
        if (listening && activePrefs) {
          console.log("[AI Coach] Speaking response via TTS", activePrefs.provider);
          await hybridTtsService.speak(response.message, activePrefs, "general");
          
          // Wait for TTS to finish before resuming listening
          await new Promise<void>((resolve) => {
            const checkTTS = setInterval(() => {
              if (!hybridTtsService.isSpeaking()) {
                clearInterval(checkTTS);
                resolve();
              }
            }, 100);
            
            setTimeout(() => {
              clearInterval(checkTTS);
              resolve();
            }, 10000);
          });

          // Resume listening after TTS finishes
          await voiceChatService.resumeAfterSpeech();
        }
      } catch (error) {
        if (abortController.signal.aborted) {
          return;
        }

        let errorContent =
          "I'm having trouble connecting right now. Please try again in a moment.";
        let errorDetails = "";

        if (error instanceof Error) {
          if (error.message === "Request timeout") {
            errorContent =
              "The request took too long to process. This might be due to high server load.";
            errorDetails = "Try again with a shorter message or wait a moment.";
          } else if (error.message.includes("Network") || error.message.includes("connect")) {
            errorContent = "Unable to connect to the AI service.";
            errorDetails = "Please check your internet connection and try again.";
          } else if (
            error.message.includes("API key") ||
            error.message.includes("authentication")
          ) {
            errorContent = "There's a configuration issue with the AI service.";
            errorDetails = "Please contact support if this persists.";
          } else {
            errorContent = error.message;
          }
        }

        setConnectionError(`${errorContent} ${errorDetails}`.trim());

        const errorMessage: AICoachMessage = {
          role: "assistant",
          content: errorContent,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errorMessage]);

        // Resume listening after error
        if (listening) {
          await voiceChatService.resumeAfterSpeech();
        }
      } finally {
        setIsLoading(false);
        setShowSlowWarning(false);
        abortControllerRef.current = null;
        isProcessingRef.current = false;

        // Process next message in queue
        if (messageQueueRef.current.length > 0) {
          const nextMessage = messageQueueRef.current.shift()!;
          console.log("[AI Coach] Processing queued message");
          setTimeout(() => handleSendMessage(nextMessage), 100);
        }
      }
    },
    [messages, user, profile, listening, ttsPreferences]
  );

  useEffect(() => {
    if (user && profile) {
      const userContext: UserContext = {
        userId: user.id,
        userName: profile.full_name || "User",
        primaryFocus: (profile.metadata as any)?.primary_focus || "personal growth",
      };

      const systemMessage = openAiService.buildSystemPrompt(userContext);

      const welcomeMessage: AICoachMessage = {
        role: "assistant",
        content: `Hi ${userContext.userName}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
        timestamp: new Date().toISOString(),
      };

      setMessages([
        { role: "system", content: systemMessage, timestamp: new Date().toISOString() },
        welcomeMessage,
      ]);

      setInitialLoading(false);
    } else if (user && !profile) {
      console.log("[AI Coach] Waiting for profile to load...");
    }
  }, [user, profile]);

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

  // Initialize voice chat service
  useEffect(() => {
    if (!voiceChatService.isSupported() || voiceChatInitialized.current) return;

    voiceChatService.initialize(
      {
        language: "en-US",
        confidenceThreshold: 0.6, // Higher threshold for better accuracy
      },
      {
        onTranscript: (text, isFinal) => {
          console.log(`[AI Coach] Transcript (final: ${isFinal}): "${text}"`);
          
          if (!isFinal) {
            // Show interim results
            setInput(text);
            pendingTranscript.current = text;
            return;
          }

          // Final transcript - accumulate and wait for silence
          if (transcriptTimeout.current) {
            clearTimeout(transcriptTimeout.current);
          }

          pendingTranscript.current = text;
          setInput(text);

          // Wait 1.5 seconds of silence before sending
          transcriptTimeout.current = window.setTimeout(() => {
            if (pendingTranscript.current.trim()) {
              console.log("[AI Coach] Sending accumulated transcript:", pendingTranscript.current);
              handleSendMessage(pendingTranscript.current);
              pendingTranscript.current = "";
              setInput("");
            }
          }, 1500);
        },
        onVolumeChange: (level) => {
          setMicLevel(level);
        },
        onStateChange: (state) => {
          console.log("[AI Coach] Voice chat state:", state);
          setListening(state === "listening" || state === "speaking");
        },
        onError: (error) => {
          console.error("[AI Coach] Voice chat error:", error);
          setListening(false);
        },
      }
    ).then(() => {
      voiceChatInitialized.current = true;
      console.log("[AI Coach] Voice chat service initialized");
    }).catch(err => {
      console.error("[AI Coach] Failed to initialize voice chat:", err);
    });

    return () => {
      voiceChatService.cleanup().catch(err => {
        console.error("[AI Coach] Error cleaning up voice chat:", err);
      });
    };
  }, [handleSendMessage]);

  const toggleListening = useCallback(async () => {
    if (!voiceChatService.isSupported()) {
      console.warn("[AI Coach] Voice chat not supported");
      return;
    }

    if (listening) {
      // Stop listening
      await voiceChatService.stop();
      setListening(false);
      setInput("");
      pendingTranscript.current = "";
      if (transcriptTimeout.current) {
        clearTimeout(transcriptTimeout.current);
        transcriptTimeout.current = null;
      }
    } else {
      // Start listening with greeting
      // Pass null for preferences to force service to fetch and validate based on user tier
      try {
        await voiceChatService.start(user?.id, null);
        setListening(true);
      } catch (error) {
        console.error("[AI Coach] Failed to start voice chat:", error);
        setListening(false);
      }
    }
  }, [listening, user?.id]);

  const onSend = () => {
    // Clear any pending transcript timeout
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
      {/* Header */}
      <div className="flex-shrink-0 w-full bg-background border-b">
        <div className="max-w-4xl mx-auto">
          <CoachHeader
            title="TWL AI Coach"
            onHistory={() => setDrawerOpen(true)}
            onClear={handleClearThread}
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
              The AI is taking longer than usual ({loadingDuration}s). This might be due to high
              server load. Your request is still processing...
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Message list */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full max-w-4xl mx-auto">
          <MessageList messages={displayMessages} isLoading={isLoading} />
        </div>
      </div>

      {/* ChatComposer */}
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

      {/* Disclaimer footer */}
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