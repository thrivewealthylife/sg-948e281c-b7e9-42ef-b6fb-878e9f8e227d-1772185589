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
import { unifiedAIBrain, CoachingTask } from "@/services/unifiedAIBrain";
import { StreamAdapter } from "@/lib/stream-adapter";
import { useI18n } from "@/contexts/I18nContext";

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
  
  // Voice chat state management
  const voiceChatInitialized = useRef(false);
  const pendingTranscript = useRef("");
  const transcriptTimeout = useRef<number | null>(null);

  // Request queuing and cancellation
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

      // Optimistically add user message
      setMessages((prev) => [...prev, userMessage]);
      
      // Add placeholder for assistant message that we'll stream into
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

      // 🎯 CRITICAL FIX: Check voice chat state MORE carefully
      const voiceState = voiceChatService.getState();
      // Check BOTH the component state AND the service state
      const isVoiceChatActive = listening || voiceState === "listening" || voiceState === "speaking";
      
      console.log("[AI Coach] 🎤 Voice chat detection:", {
        componentListening: listening,
        serviceState: voiceState,
        serviceIsActive: voiceChatService.isActive(),
        finalDecision: isVoiceChatActive
      });

      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      
      // Initialize stream adapter for Voice Chat
      const voiceStreamAdapter = new StreamAdapter();

      try {
        // 1. Start Audio Streaming immediately if voice is active
        if (isVoiceChatActive) {
          console.log("[AI Coach] 🎙️ Voice is active, will stream to TTS");
          console.log("[AI Coach] Starting audio stream pipe...");
          // We don't await this - it runs in parallel consuming the stream
          voiceChatService.streamAIResponse(voiceStreamAdapter, undefined, message)
            .catch(err => {
              console.error("[AI Coach] Audio streaming error:", err);
              // 🎯 CRITICAL: If audio streaming fails, force resume listening
              console.log("[AI Coach] Forcing resume after audio error...");
              setTimeout(() => {
                if (voiceChatService.getState() !== "listening") {
                  voiceChatService.resumeAfterSpeech().catch(resumeErr => 
                    console.error("[AI Coach] Failed to resume after audio error:", resumeErr)
                  );
                }
              }, 500);
            });
        } else {
          console.warn("[AI Coach] ⚠️ Voice NOT active - text-only mode", {
            state: voiceState,
            listening: listening
          });
        }

        // 2. Call Unified AI Brain with streaming
        let accumulatedResponse = "";
        let chunkCount = 0;
        
        console.log("[AI Coach] Calling unifiedAIBrain.processMessage with streaming...");
        console.log("[AI Coach] User language:", language);
        
        const response = await unifiedAIBrain.processMessage(
          message, 
          user.id,
          {
            useStreaming: true,
            language,
            onChunk: (chunk) => {
              if (abortController.signal.aborted) return;
              
              chunkCount++;
              accumulatedResponse += chunk;
              
              console.log(`[AI Coach] Chunk ${chunkCount}: "${chunk.substring(0, 30)}..." (total: ${accumulatedResponse.length} chars)`);
              
              // Update UI message in real-time
              setMessages((prev) => {
                const newMessages = [...prev];
                const lastMsg = newMessages[newMessages.length - 1];
                if (lastMsg.role === "assistant") {
                  lastMsg.content = accumulatedResponse;
                }
                return newMessages;
              });
              
              // 🎯 CRITICAL: Check if we should stream to voice
              // Log detailed reasoning for chunk #1
              if (chunkCount === 1) {
                console.log(`[AI Coach] 🎤 Voice streaming decision for chunk #1:`, {
                  isVoiceChatActive,
                  listening,
                  voiceState: voiceChatService.getState(),
                  willPush: isVoiceChatActive
                });
              }
              
              if (isVoiceChatActive) {
                console.log(`[AI Coach] 📤 Pushing chunk #${chunkCount} to voice adapter: "${chunk.substring(0, 20)}..."`);
                voiceStreamAdapter.push(chunk);
              } else {
                if (chunkCount === 1) {
                  console.log(`[AI Coach] ⚠️ NOT pushing to voice adapter:`, {
                    isVoiceChatActive,
                    componentListening: listening,
                    serviceState: voiceChatService.getState()
                  });
                }
              }
            },
            onTaskDetected: (task, confidence) => {
              console.log(`[AI Coach] Task detected: ${task} (${confidence.toFixed(2)})`);
              
              // Auto-switch to meditation mode (background music) for specific tasks
              const meditativeTasks: CoachingTask[] = [
                "meditation", 
                "affirmation", 
                "visualization", 
                "breathing_exercise", 
                "innercise"
              ];
              
              const shouldEnterMeditationMode = meditativeTasks.includes(task);
              
              // Only change mode if confident enough
              if (confidence > 0.5) {
                if (shouldEnterMeditationMode && !voiceChatService.isMeditationMode()) {
                  console.log("[AI Coach] 🧘 Entering Meditation Mode");
                  voiceChatService.setMeditationMode(true);
                } else if (!shouldEnterMeditationMode && voiceChatService.isMeditationMode()) {
                  console.log("[AI Coach] 👋 Exiting Meditation Mode");
                  voiceChatService.setMeditationMode(false);
                }
              }
            }
          }
        );

        console.log(`[AI Coach] ✅ Response received: ${chunkCount} chunks, ${response.message.length} chars total`);

        if (abortController.signal.aborted) {
          voiceStreamAdapter.close();
          return;
        }

        // Close the voice stream after AI response completes
        voiceStreamAdapter.close();

        // CRITICAL: Use the final response message, not the accumulated chunks
        // This ensures we always have the complete, properly formatted response
        const finalMessage = response.message || accumulatedResponse || "I apologize, but I didn't receive a complete response. Please try again.";
        
        console.log(`[AI Coach] Final message length: ${finalMessage.length} chars`);

        // Final update to ensure message is complete and correct
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.role === "assistant") {
            lastMsg.content = finalMessage;
          }
          return newMessages;
        });
        
        // If no chunks were received but we have a final message, show it
        if (chunkCount === 0 && finalMessage) {
          console.warn("[AI Coach] ⚠️ No chunks received, but final message exists. Displaying it now.");
        }
        
        setConnectionError(null);

      } catch (error) {
        // Close stream on error to prevent hanging
        voiceStreamAdapter.close();
        
        if (abortController.signal.aborted) {
          return;
        }
        
        console.error("[AI Coach] Error:", error);

        let errorContent = "I'm having trouble connecting right now. Please try again in a moment.";
        if (error instanceof Error) {
           errorContent = error.message;
        }

        setConnectionError(errorContent);
        
        // Update the placeholder with error message
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.role === "assistant") {
            lastMsg.content = errorContent;
          }
          return newMessages;
        });

        // 🎯 Force resume after error
        if (isVoiceChatActive) {
          console.log("[AI Coach] Error occurred - forcing resume...");
          setTimeout(() => {
            if (voiceChatService.getState() !== "listening") {
              voiceChatService.resumeAfterSpeech().catch(err => 
                console.error("[AI Coach] Failed to resume after error:", err)
              );
            }
          }, 1000);
        }
      } finally {
        setIsLoading(false);
        setShowSlowWarning(false);
        abortControllerRef.current = null;
        isProcessingRef.current = false;

        // 🎯 CRITICAL: Multi-layer safety net for resume
        if (isVoiceChatActive) {
          const currentState = voiceChatService.getState();
          console.log("[AI Coach] Finally block - current voice state:", currentState);
          
          if (currentState !== "listening") {
            console.log("[AI Coach] State not listening - scheduling forced resume...");
            
            // Try immediate resume
            setTimeout(() => {
              if (voiceChatService.getState() !== "listening") {
                console.log("[AI Coach] Immediate resume attempt...");
                voiceChatService.resumeAfterSpeech().catch(err => 
                  console.error("[AI Coach] Immediate resume failed:", err)
                );
              }
            }, 500);
            
            // Backup resume after 2 seconds
            setTimeout(() => {
              if (voiceChatService.getState() !== "listening") {
                console.log("[AI Coach] 🚨 Backup resume attempt...");
                voiceChatService.resumeAfterSpeech().catch(err => 
                  console.error("[AI Coach] Backup resume failed:", err)
                );
              }
            }, 2000);
            
            // Last resort after 5 seconds
            setTimeout(() => {
              if (voiceChatService.getState() !== "listening") {
                console.error("[AI Coach] 🚨🚨 LAST RESORT - forcing voice chat restart");
                voiceChatService.stop().then(() => {
                  return voiceChatService.start(user?.id, null, language as 'en' | 'fr' | 'es' | 'ar');
                }).catch(err => {
                  console.error("[AI Coach] Last resort restart failed:", err);
                });
              }
            }, 5000);
          }
        }

        // Process next message in queue
        if (messageQueueRef.current.length > 0) {
          const nextMessage = messageQueueRef.current.shift()!;
          console.log("[AI Coach] Processing queued message");
          setTimeout(() => handleSendMessage(nextMessage), 100);
        }
      }
    },
    [messages, user, profile, listening]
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
    } else if (user && !profile) {
      console.log("[AI Coach] Waiting for profile to load...");
    }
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

  // Initialize voice chat service
  useEffect(() => {
    if (!voiceChatService.isSupported()) {
      console.warn("[AI Coach] Voice chat not supported in this browser");
      return;
    }
    
    if (voiceChatInitialized.current) {
      console.log("[AI Coach] Voice chat already initialized");
      return;
    }

    console.log("[AI Coach] Setting up voice chat callbacks...");
    
    // Just mark as initialized - actual initialization will happen on first start()
    voiceChatInitialized.current = true;
    
    // Set up callbacks only
    voiceChatService.initialize(
      {
        language: "en-US",
        confidenceThreshold: 0.3, // Lowered from 0.6 to 0.3 for better acceptance
      },
      {
        onTranscript: (text, isFinal) => {
          console.log(`[AI Coach] Transcript received: "${text}" (final: ${isFinal})`);
          
          // Show interim results for live feedback
          if (!isFinal) {
            setInput(text);
            return;
          }

          // Final result - process it
          console.log(`[AI Coach] Final transcript received: "${text}"`);

          // Clear any existing timeout
          if (transcriptTimeout.current) {
            console.log("[AI Coach] Clearing existing timeout");
            clearTimeout(transcriptTimeout.current);
            transcriptTimeout.current = null;
          }

          // Store the final transcript
          pendingTranscript.current = text;
          console.log(`[AI Coach] Stored transcript, will send in 1.5s: "${text}"`);

          // Wait 1.5s for more speech before sending
          transcriptTimeout.current = window.setTimeout(() => {
            const textToSend = pendingTranscript.current.trim();
            console.log(`[AI Coach] Timeout triggered - sending: "${textToSend}"`);
            
            if (textToSend) {
              handleSendMessage(textToSend);
              pendingTranscript.current = "";
              setInput("");
            } else {
              console.warn("[AI Coach] No text to send after timeout");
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
    ).catch(err => {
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
      alert("Voice chat is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    console.log("[AI Coach] 🎤 toggleListening called");
    console.log("[AI Coach] Current state:", voiceChatService.getDebugState());

    if (listening) {
      // Stop listening
      console.log("[AI Coach] Stopping voice chat...");
      await voiceChatService.stop();
      setListening(false);
      setInput("");
      pendingTranscript.current = "";
      if (transcriptTimeout.current) {
        clearTimeout(transcriptTimeout.current);
        transcriptTimeout.current = null;
      }
      console.log("[AI Coach] ✅ Voice chat stopped");
    } else {
      // Test microphone first
      console.log("[AI Coach] 🧪 Testing microphone before starting...");
      const micTest = await voiceChatService.testMicrophone();
      console.log("[AI Coach] Microphone test result:", micTest);
      
      if (!micTest.working) {
        console.error("[AI Coach] ❌ Microphone not working:", micTest.error);
        alert(`Microphone not working: ${micTest.error || "Unknown error"}\n\nPlease check:\n1. Microphone is connected\n2. Browser has microphone permission\n3. No other app is using the microphone`);
        return;
      }

      // Start listening with language support
      console.log("[AI Coach] Starting voice chat...");
      console.log("[AI Coach] User:", user?.id);
      console.log("[AI Coach] Language:", language);
      
      try {
        // Pass language to voice chat service
        await voiceChatService.start(user?.id, null, language as 'en' | 'fr' | 'es' | 'ar');
        
        // Wait a bit for state to settle
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Verify it actually started
        const debugState = voiceChatService.getDebugState();
        console.log("[AI Coach] State after start:", debugState);
        
        if (debugState.state === "listening" || debugState.recognitionActive) {
          setListening(true);
          console.log("[AI Coach] ✅ Voice chat started successfully");
        } else {
          console.error("[AI Coach] ❌ Voice chat didn't start - state:", debugState);
          setListening(false);
          alert(`Failed to start voice chat.\n\nDebug info:\n- State: ${debugState.state}\n- Recognition Active: ${debugState.recognitionActive}\n- Initialized: ${debugState.isInitialized}\n\nPlease try again or check console for details.`);
        }
      } catch (error) {
        console.error("[AI Coach] ❌ Failed to start voice chat:", error);
        setListening(false);
        
        let errorMessage = "Failed to start voice chat. ";
        if (error instanceof Error) {
          errorMessage += error.message;
        } else {
          errorMessage += "Please check microphone permissions.";
        }
        alert(errorMessage);
      }
    }
  }, [listening, user?.id, language]);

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