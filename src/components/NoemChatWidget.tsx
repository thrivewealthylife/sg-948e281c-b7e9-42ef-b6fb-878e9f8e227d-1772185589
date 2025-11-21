import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Send, Mic, MicOff, Loader2, Sparkles, Moon, BookOpen, Stars, Heart, StopCircle, X, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PracticeRefinementCards, type PracticeType } from "@/components/chat/PracticeRefinementCards";
import { hybridTtsService } from "@/services/hybridTtsService";
import type { TTSPreferences } from "@/services/hybridTtsService";
import { tokenLimitService, estimateTokenCount, calculateMessageTokens } from "@/services/tokenLimitService";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, Zap } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface NoemChatWidgetProps {
  pillarId: string;
  pillarName: string;
  divId?: string;
  className?: string;
  inline?: boolean;
  defaultOpen?: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
}

export function NoemChatWidget({
  pillarId,
  pillarName,
  divId = `noem-chat-${pillarId}`,
  className,
  inline = false,
  defaultOpen = false
}: NoemChatWidgetProps) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const isRecognitionActiveRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [showRefinement, setShowRefinement] = useState(false);
  const [selectedPractice, setSelectedPractice] = useState<PracticeType | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  
  // Token usage state
  const [tokenUsage, setTokenUsage] = useState<{ dailyPercent: number; monthlyPercent: number } | null>(null);
  const [isNearLimit, setIsNearLimit] = useState(false);

  // TTS Preferences State
  const [ttsPreferences, setTtsPreferences] = useState<TTSPreferences | null>(null);

  // Initialize TTS service
  useEffect(() => {
    hybridTtsService.initialize();
  }, []);

  // Load user's TTS preferences
  useEffect(() => {
    const loadTTSPreferences = async () => {
      if (!user?.id) return;
      
      try {
        console.log('[VoiceChat] Loading TTS preferences for user:', user.id);
        const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
        console.log('[VoiceChat] Loaded TTS preferences:', prefs);
        
        if (prefs) {
          setTtsPreferences(prefs);
          console.log('[VoiceChat] TTS preferences set:', {
            provider: prefs.provider,
            voiceGender: prefs.voiceGender,
            voiceName: prefs.voiceName
          });
        } else {
          console.log('[VoiceChat] No saved preferences found, using defaults');
          // Set default preferences if none exist
          const defaultPrefs: TTSPreferences = {
            provider: "browser",
            voiceGender: "female",
            speed: 1.0,
            volume: 1.0
          };
          setTtsPreferences(defaultPrefs);
        }
      } catch (error) {
        console.error("[VoiceChat] Failed to load TTS preferences:", error);
        // Fallback to browser TTS on error
        const fallbackPrefs: TTSPreferences = {
          provider: "browser",
          voiceGender: "female",
          speed: 1.0,
          volume: 1.0
        };
        setTtsPreferences(fallbackPrefs);
      }
    };

    loadTTSPreferences();
  }, [user?.id]);

  // Load token usage when user is available
  useEffect(() => {
    if (!user?.id || !profile?.plan) return;
    
    const loadTokenUsage = async () => {
      try {
        const usage = await tokenLimitService.getTokenUsage(user.id);
        if (usage) {
          const limits = tokenLimitService.getLimitsForPlan(profile.plan || "free");
          const percentages = tokenLimitService.getUsagePercentage(usage, limits);
          setTokenUsage(percentages);
          setIsNearLimit(percentages.dailyPercent >= 80 || percentages.monthlyPercent >= 80);
        }
      } catch (error) {
        console.error("[TokenLimit] Error loading usage:", error);
      }
    };

    loadTokenUsage();
  }, [user?.id, profile?.plan]);

  // Initialize with welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const systemPrompt: ChatMessage = {
        role: "system",
        content: `You are a supportive AI life coach for the "${pillarName}" pillar of personal development. Your role is to provide guidance, encouragement, and practical advice to help users thrive in this area of their life. Be warm, empathetic, and actionable in your responses.`,
        timestamp: new Date().toISOString()
      };
      
      // Smart welcome message that avoids duplicate "coach" wording
      const isMainCoach = pillarName === "AI Life Coach" || pillarName.toLowerCase().includes("thrive wealthy life");
      const welcomeContent = isMainCoach
        ? "Hi! I'm your Thrive Wealthy Life AI coach. How can I support you today?"
        : `Hi! I'm here to guide you with ${pillarName}. How can I support you today?`;
      
      const welcomeMessage: ChatMessage = {
        role: "assistant",
        content: welcomeContent,
        timestamp: new Date().toISOString()
      };
      
      setMessages([systemPrompt, welcomeMessage]);
    }
  }, [isOpen, messages.length, pillarName]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, interimTranscript]);

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    // IMPROVED: Better recognition settings for more accurate capture
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    // Track accumulated final transcript to prevent loss
    let accumulatedTranscript = "";
    let lastFinalTranscriptTime = Date.now();

    recognition.onstart = () => {
      console.log("Speech recognition started");
      setIsRecording(true);
      isRecognitionActiveRef.current = true;
      accumulatedTranscript = inputMessage; // Start with existing text
    };

    recognition.onresult = (event: any) => {
      // CRITICAL FIX: Don't process results if AI is currently speaking
      if (isSpeaking) {
        console.log("[VoiceChat] Ignoring recognition results while AI is speaking");
        return;
      }

      let interim = "";
      let newFinalText = "";

      // Process all results from the last processed index
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          newFinalText += transcript + " ";
          lastFinalTranscriptTime = Date.now();
        } else {
          interim += transcript;
        }
      }

      // Show interim results for better UX
      if (interim) {
        setInterimTranscript(interim);
      }

      // Accumulate final results
      if (newFinalText) {
        accumulatedTranscript += newFinalText;
        setInputMessage(accumulatedTranscript.trim());
        setInterimTranscript(""); // Clear interim when we get final
        
        // IMPROVED: Longer delay (3 seconds) to allow user to complete their thought
        setTimeout(() => {
          const timeSinceLastFinal = Date.now() - lastFinalTranscriptTime;
          // Only auto-send if: still listening, has text, and 3s passed since last speech
          if (isRecognitionActiveRef.current && !isSpeaking && accumulatedTranscript.trim() && timeSinceLastFinal >= 3000) {
            console.log("[VoiceChat] Auto-sending message:", accumulatedTranscript.trim());
            sendMessage(accumulatedTranscript.trim());
            accumulatedTranscript = ""; // CRITICAL: Clear after sending
            setInputMessage("");
          }
        }, 3000);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      
      // IMPROVED: Better error handling and recovery
      if (event.error === "not-allowed") {
        toast({
          title: "Microphone Access Denied",
          description: "Please allow microphone access to use voice chat.",
          variant: "destructive"
        });
        setIsListening(false);
        isRecognitionActiveRef.current = false;
      } else if (event.error === "no-speech") {
        // Silently restart on no-speech - this is normal
        console.log("No speech detected, continuing to listen...");
      } else if (event.error === "audio-capture") {
        toast({
          title: "Microphone Error",
          description: "Could not access your microphone. Please check your device settings.",
          variant: "destructive"
        });
        setIsListening(false);
        isRecognitionActiveRef.current = false;
      } else if (event.error === "network") {
        toast({
          title: "Network Error",
          description: "Speech recognition requires an internet connection.",
          variant: "destructive"
        });
      } else {
        // For other errors, try to continue if still in listening mode
        console.warn("Speech recognition error (attempting to continue):", event.error);
      }
      
      setIsRecording(false);
    };

    recognition.onend = () => {
      console.log("Speech recognition ended");
      setIsRecording(false);
      
      // CRITICAL FIX: Don't restart if AI is speaking
      if (isRecognitionActiveRef.current && isListening && !isSpeaking) {
        try {
          console.log("Auto-restarting recognition...");
          // Small delay before restart to prevent rapid restart loops
          setTimeout(() => {
            if (isRecognitionActiveRef.current && recognitionRef.current && !isSpeaking) {
              try {
                recognitionRef.current.start();
              } catch (e) {
                console.error("Failed to restart recognition:", e);
              }
            }
          }, 100);
        } catch (e) {
          console.error("Failed to restart recognition:", e);
        }
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error("Error stopping recognition:", e);
        }
      }
    };
  }, [isListening, inputMessage, toast, isSpeaking]);

  // NEW: Stop everything function
  const stopEverything = () => {
    console.log("[VoiceChat] Emergency stop - stopping all operations");
    
    // 1. Stop TTS immediately
    setIsSpeaking(false);
    hybridTtsService.stop();
    
    // 2. Stop voice recognition
    if (recognitionRef.current && isRecording) {
      try {
        recognitionRef.current.stop();
        isRecognitionActiveRef.current = false;
      } catch (e) {
        console.error("Error stopping recognition:", e);
      }
    }
    setIsListening(false);
    setIsRecording(false);
    
    // 3. Abort pending API request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    // 4. Clear loading state
    setIsLoading(false);
    
    // 5. Clear interim transcript
    setInterimTranscript("");
    
    toast({
      title: "Stopped",
      description: "All operations stopped. You can start fresh now."
    });
  };

  // NEW: Clear input function
  const clearInput = () => {
    setInputMessage("");
    setInterimTranscript("");
    toast({
      title: "Input Cleared",
      description: "Text input cleared"
    });
  };

  // NEW: Undo last user message (before AI responds)
  const undoLastMessage = () => {
    // Find the last user message
    const lastUserIndex = messages.map((m, i) => ({ msg: m, index: i }))
      .reverse()
      .find(({ msg }) => msg.role === "user");
    
    if (!lastUserIndex) {
      toast({
        title: "Nothing to Undo",
        description: "No recent message to undo",
        variant: "destructive"
      });
      return;
    }
    
    // Remove the last user message (and any assistant response that followed)
    const newMessages = messages.slice(0, lastUserIndex.index);
    setMessages(newMessages);
    
    toast({
      title: "Message Removed",
      description: "Last message has been removed from the conversation"
    });
  };

  const sendMessage = async (content: string) => {
    if (!content.trim() || !user) return;

    // CRITICAL FIX: Stop recognition while processing
    if (recognitionRef.current && isRecording) {
      try {
        recognitionRef.current.stop();
        isRecognitionActiveRef.current = false;
      } catch (e) {
        console.error("Failed to stop recognition:", e);
      }
    }

    const userMessage: ChatMessage = {
      role: "user",
      content: content.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setInterimTranscript("");
    setIsLoading(true);

    // Create abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      const chatHistory = [...messages, userMessage].map(m => ({
        role: m.role,
        content: m.content
      }));

      // Calculate estimated tokens for this request
      const estimatedTokens = calculateMessageTokens(chatHistory);
      console.log("[AICoach] Estimated tokens for request:", estimatedTokens);

      // Check token limits BEFORE making the request
      let tokenCheckResult;
      try {
        tokenCheckResult = await tokenLimitService.canUseTokens(
          user.id,
          estimatedTokens,
          profile?.plan || "free"
        );
        console.log("[AICoach] Token check result:", tokenCheckResult);
      } catch (tokenError) {
        console.error("[AICoach] Token check failed:", tokenError);
        tokenCheckResult = { allowed: true, reason: "Token tracking unavailable" };
      }

      if (!tokenCheckResult.allowed) {
        console.warn("[AICoach] Token limit reached:", tokenCheckResult.reason);
        toast({
          title: "Token Limit Reached",
          description: tokenCheckResult.reason || "You've reached your token limit. Please upgrade your plan or wait for your limit to reset.",
          variant: "destructive"
        });
        setMessages(prev => prev.filter(m => m !== userMessage));
        setIsLoading(false);
        
        // CRITICAL: Restart recognition after error
        if (isListening && recognitionRef.current) {
          isRecognitionActiveRef.current = true;
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error("Failed to restart recognition:", e);
          }
        }
        return;
      }

      console.log("[AICoach] Sending message to API...");
      
      const response = await fetch("/api/openai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistory,
          temperature: 0.7,
          max_tokens: 1000,
          user_id: user.id,
          user_plan: profile?.plan || "free"
        }),
        signal: abortControllerRef.current.signal
      });

      console.log("[AICoach] API response status:", response.status);

      if (!response.ok) {
        let errorMessage = "Failed to get response from AI coach";
        
        try {
          const errorData = await response.json();
          console.error("[AICoach] API error response:", errorData);
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          console.error("[AICoach] Failed to parse error response:", parseError);
        }
        
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log("[AICoach] Received response from API");
      
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: data.response || data.message || "I'm here to help! Could you tell me more?",
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Update token usage UI after successful response
      if (tokenCheckResult?.usage) {
        try {
          const limits = tokenLimitService.getLimitsForPlan(profile?.plan || "free");
          const newUsage = {
            ...tokenCheckResult.usage,
            tokens_used_today: tokenCheckResult.usage.tokens_used_today + estimatedTokens,
            tokens_used_month: tokenCheckResult.usage.tokens_used_month + estimatedTokens
          };
          const percentages = tokenLimitService.getUsagePercentage(newUsage, limits);
          setTokenUsage(percentages);
          setIsNearLimit(percentages.dailyPercent >= 80 || percentages.monthlyPercent >= 80);
        } catch (usageError) {
          console.error("[AICoach] Failed to update token usage UI:", usageError);
        }
      }

      // Speak response if voice mode is on
      if (isListening) {
        try {
          console.log('[VoiceChat] Pausing recognition while AI speaks');
          if (recognitionRef.current && isRecording) {
            recognitionRef.current.stop();
            isRecognitionActiveRef.current = false;
          }
          
          setIsSpeaking(true);
          
          const prefsToUse = ttsPreferences || {
            provider: "browser",
            voiceGender: "female",
            speed: 1.0,
            volume: 1.0
          };
          
          await hybridTtsService.speak(assistantMessage.content, prefsToUse);
          
          setIsSpeaking(false);
          console.log('[VoiceChat] AI finished speaking, resuming recognition');
          
          setTimeout(() => {
            if (isListening && recognitionRef.current) {
              isRecognitionActiveRef.current = true;
              try {
                recognitionRef.current.start();
                console.log('[VoiceChat] Recognition restarted after AI speech');
              } catch (e) {
                console.error("Failed to restart recognition:", e);
              }
            }
          }, 300);
          
        } catch (error) {
          console.error("[VoiceChat] Error speaking response:", error);
          setIsSpeaking(false);
          
          toast({
            title: "Voice Error",
            description: "Failed to play voice response. Check your TTS settings.",
            variant: "destructive"
          });
          
          if (isListening && recognitionRef.current) {
            isRecognitionActiveRef.current = true;
            try {
              recognitionRef.current.start();
            } catch (e) {
              console.error("Failed to restart recognition:", e);
            }
          }
        }
      }
    } catch (error: any) {
      // Don't show error if request was aborted (user clicked stop)
      if (error.name === 'AbortError') {
        console.log("[AICoach] Request aborted by user");
        setMessages(prev => prev.filter(m => m !== userMessage));
        return;
      }
      
      console.error("[AICoach] Error sending message:", error);
      
      let errorMessage = "Could not send your message. Please try again.";
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Message Failed",
        description: errorMessage,
        variant: "destructive"
      });
      
      setMessages(prev => prev.filter(m => m !== userMessage));
      
      if (isListening && recognitionRef.current) {
        isRecognitionActiveRef.current = true;
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.error("Failed to restart recognition:", e);
        }
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleSendMessage = () => {
    sendMessage(inputMessage);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickAction = (practiceType: PracticeType) => {
    setSelectedPractice(practiceType);
    setShowRefinement(true);
  };

  const handleRefinementSelect = (prompt: string) => {
    sendMessage(prompt);
    setShowRefinement(false);
    setSelectedPractice(null);
  };

  const handleRefinementClose = () => {
    setShowRefinement(false);
    setSelectedPractice(null);
  };

  const toggleVoice = async () => {
    const newListeningState = !isListening;
    setIsListening(newListeningState);

    if (newListeningState) {
      // Check if speech recognition is supported
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
        toast({
          title: "Voice Chat Not Supported",
          description: "Your browser doesn't support voice recognition. Please use Chrome, Edge, or Safari.",
          variant: "destructive"
        });
        setIsListening(false);
        return;
      }

      // CRITICAL: Ensure TTS preferences are loaded before speaking
      let prefsToUse = ttsPreferences;
      if (!prefsToUse && user) {
        try {
          console.log('[VoiceChat] Loading TTS preferences before speaking welcome message');
          const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
          if (prefs) {
            prefsToUse = prefs;
            setTtsPreferences(prefs);
          }
        } catch (error) {
          console.error('[VoiceChat] Failed to load TTS preferences:', error);
        }
      }

      // Fallback to default preferences if still not loaded
      if (!prefsToUse) {
        prefsToUse = {
          provider: "browser",
          voiceGender: "female",
          speed: 1.0,
          volume: 1.0
        };
      }

      // CRITICAL: Use proper naming that doesn't duplicate "coach"
      const isMainCoach = pillarName === "AI Life Coach" || pillarName.toLowerCase().includes("thrive wealthy life");
      const voiceWelcome = isMainCoach
        ? "Welcome to voice chat! I'm your Thrive Wealthy Life AI coach. What would you like to work on today?"
        : `Welcome to voice chat! I'm here to guide you with ${pillarName}. What would you like to work on today?`;
      
      toast({
        title: "Voice Chat Active",
        description: "Listening... Start speaking anytime. Tap mic to turn off."
      });

      // Add voice welcome message to chat
      const voiceWelcomeMessage: ChatMessage = {
        role: "assistant",
        content: voiceWelcome,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, voiceWelcomeMessage]);

      // CRITICAL: Speak the welcome message using user's TTS preferences with ElevenLabs
      try {
        console.log('[VoiceChat] Speaking welcome message with preferences:', prefsToUse);
        console.log('[VoiceChat] TTS provider for welcome message:', prefsToUse.provider);
        
        // Wait a moment to ensure TTS service is ready
        await new Promise(resolve => setTimeout(resolve, 100));
        
        await hybridTtsService.speak(voiceWelcome, prefsToUse);
        console.log('[VoiceChat] Welcome message spoken successfully');
      } catch (error) {
        console.error("[VoiceChat] Error speaking welcome message:", error);
        toast({
          title: "Voice Error",
          description: "Failed to play welcome message. Check your TTS settings.",
          variant: "destructive"
        });
      }

      // Start speech recognition
      isRecognitionActiveRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.error("Failed to start recognition:", e);
          toast({
            title: "Microphone Error",
            description: "Could not start voice recognition. Please check microphone permissions.",
            variant: "destructive"
          });
          setIsListening(false);
          isRecognitionActiveRef.current = false;
        }
      }
    } else {
      // Voice chat turned OFF
      isRecognitionActiveRef.current = false;
      setIsSpeaking(false); // Clear speaking state
      hybridTtsService.stop();
      
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error("Error stopping recognition:", e);
        }
      }
      
      setIsRecording(false);
      setInterimTranscript("");
      
      toast({
        title: "Voice Chat Off",
        description: "Voice input disabled"
      });
    }
  };

  const quickActions = [
    {
      id: "meditation" as PracticeType,
      icon: <Moon className="w-5 h-5" />,
      label: "Meditation"
    },
    {
      id: "affirmation" as PracticeType,
      icon: <BookOpen className="w-5 h-5" />,
      label: "Affirmation"
    },
    {
      id: "visualization" as PracticeType,
      icon: <Stars className="w-5 h-5" />,
      label: "Visualization"
    },
    {
      id: "gratitude" as PracticeType,
      icon: <Heart className="w-5 h-5" />,
      label: "Gratitude"
    }
  ];

  const chatContent = (
    <div className="flex flex-col h-full">
      {/* Header with Avatar and Stop Button */}
      <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-emerald-50/50 to-blue-50/50 dark:from-emerald-950/20 dark:to-blue-950/20">
        <div className="relative">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg animate-pulse">
            <span className="text-sm font-bold text-white">TWL</span>
          </div>
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 animate-ping opacity-20" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-lg">TWL AI Coach</h3>
          <p className="text-sm text-muted-foreground">{pillarName}</p>
        </div>
        
        {/* NEW: Stop Button - visible when speaking or loading */}
        {(isSpeaking || isLoading) && (
          <Button
            onClick={stopEverything}
            variant="destructive"
            size="sm"
            className="gap-2 animate-pulse"
          >
            <StopCircle className="w-4 h-4" />
            Stop
          </Button>
        )}
        
        {/* NEW: Undo Button - visible when not speaking/loading */}
        {!isSpeaking && !isLoading && messages.filter(m => m.role === "user").length > 0 && (
          <Button
            onClick={undoLastMessage}
            variant="ghost"
            size="sm"
            className="gap-2"
            title="Undo last message"
          >
            <Undo2 className="w-4 h-4" />
          </Button>
        )}
        
        {isRecording && (
          <div className="flex items-center gap-2 text-red-500 animate-pulse">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-xs font-medium">Recording...</span>
          </div>
        )}
      </div>

      {/* Token Usage Warning - Show when near limit */}
      {isNearLimit && tokenUsage && (
        <Alert className="mx-4 mt-2 border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-sm text-amber-800 dark:text-amber-300">
            <div className="space-y-1">
              <p className="font-medium">Approaching Token Limit</p>
              <div className="flex items-center gap-2 text-xs">
                <span>Daily: {tokenUsage.dailyPercent}%</span>
                <Progress value={tokenUsage.dailyPercent} className="h-1.5 flex-1" />
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span>Monthly: {tokenUsage.monthlyPercent}%</span>
                <Progress value={tokenUsage.monthlyPercent} className="h-1.5 flex-1" />
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Messages Area */}
      <ScrollArea ref={scrollRef} className="flex-1 p-4">
        <div className="space-y-4">
          {messages
            .filter(msg => msg.role !== "system")
            .map((msg, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[75%] rounded-2xl px-4 py-3 shadow-sm",
                    msg.role === "user"
                      ? "bg-gradient-to-br from-emerald-500 to-blue-600 text-white"
                      : "bg-muted"
                  )}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </p>
                </div>
              </div>
            ))}
          
          {/* Show interim transcript */}
          {interimTranscript && (
            <div className="flex justify-end">
              <div className="max-w-[75%] rounded-2xl px-4 py-3 bg-emerald-100 dark:bg-emerald-900/30 border-2 border-emerald-300 dark:border-emerald-700 animate-pulse">
                <p className="text-sm text-emerald-700 dark:text-emerald-300 leading-relaxed">
                  {interimTranscript}
                </p>
              </div>
            </div>
          )}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl px-4 py-3">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Quick Actions - 4 Icons */}
      <div className="px-4 py-3 border-t bg-gradient-to-br from-muted/40 to-muted/20 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3">
          {quickActions.map((action) => (
            <Button
              key={action.id}
              variant="ghost"
              size="sm"
              className={cn(
                "group relative flex flex-col items-center justify-center gap-1.5 h-auto py-3 px-4 rounded-xl",
                "hover:bg-gradient-to-br hover:from-emerald-50 hover:to-blue-50",
                "dark:hover:from-emerald-950/30 dark:hover:to-blue-950/30",
                "transition-all duration-200 hover:scale-105 hover:shadow-md",
                "border border-transparent hover:border-emerald-200/50 dark:hover:border-emerald-800/50",
                "active:scale-95"
              )}
              onClick={() => handleQuickAction(action.id)}
              disabled={isLoading}
            >
              <div className={cn(
                "p-2 rounded-lg transition-all duration-200",
                "bg-gradient-to-br from-emerald-100/50 to-blue-100/50",
                "dark:from-emerald-900/20 dark:to-blue-900/20",
                "group-hover:from-emerald-200/70 group-hover:to-blue-200/70",
                "dark:group-hover:from-emerald-800/40 dark:group-hover:to-blue-800/40",
                "group-hover:shadow-sm"
              )}>
                <div className="text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform duration-200">
                  {action.icon}
                </div>
              </div>
              <span className={cn(
                "text-[11px] font-medium",
                "text-muted-foreground group-hover:text-foreground",
                "transition-colors duration-200"
              )}>
                {action.label}
              </span>
            </Button>
          ))}
        </div>
      </div>

      {/* Input Area with Token Usage Indicator */}
      <div className="p-4 border-t space-y-2">
        {/* Token usage progress bar - subtle, always visible */}
        {tokenUsage && (
          <div className="flex items-center gap-2 px-1">
            <Zap className="w-3 h-3 text-muted-foreground" />
            <div className="flex-1">
              <Progress 
                value={Math.max(tokenUsage.dailyPercent, tokenUsage.monthlyPercent)} 
                className="h-1"
              />
            </div>
            <span className="text-[10px] text-muted-foreground">
              {Math.max(tokenUsage.dailyPercent, tokenUsage.monthlyPercent)}%
            </span>
          </div>
        )}
        
        <div className="flex gap-2 items-end">
          <div className="flex-1 relative">
            <Textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !isLoading) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={isListening ? "Listening... Speak now" : "Type your message... (Shift+Enter for new line)"}
              disabled={isLoading || isRecording}
              className={cn(
                "flex-1 rounded-2xl resize-none transition-all min-h-[44px] max-h-[120px] overflow-y-auto pr-10",
                isRecording && "border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/20"
              )}
              rows={1}
              style={{
                scrollbarWidth: 'thin',
              }}
            />
            
            {/* NEW: Clear Input Button */}
            {inputMessage && !isLoading && (
              <Button
                onClick={clearInput}
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full hover:bg-muted"
                title="Clear input"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleVoice}
            className={cn(
              "rounded-full transition-all shrink-0",
              isListening && "bg-red-100 dark:bg-red-900/30",
              isRecording && "animate-pulse"
            )}
            disabled={isLoading}
          >
            {isListening ? (
              <Mic className="w-5 h-5 text-red-500" />
            ) : (
              <MicOff className="w-5 h-5" />
            )}
          </Button>
          <Button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading}
            size="icon"
            className="rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 hover:opacity-90 shrink-0"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Practice Refinement Overlay */}
      {showRefinement && selectedPractice && (
        <PracticeRefinementCards
          practiceType={selectedPractice}
          onSelect={handleRefinementSelect}
          onClose={handleRefinementClose}
        />
      )}
    </div>
  );

  // Floating widget mode
  if (!inline) {
    return (
      <>
        {!isOpen && (
          <Button
            onClick={() => setIsOpen(true)}
            className="fixed bottom-24 right-6 z-50 h-16 w-16 rounded-full shadow-2xl bg-gradient-to-br from-emerald-500 to-blue-600 hover:opacity-90"
            size="icon"
          >
            <Sparkles className="w-7 h-7 text-white" />
          </Button>
        )}

        {isOpen && (
          <Card
            id={divId}
            className={cn(
              "fixed bottom-24 right-6 z-50 w-96 h-[600px] shadow-2xl border-2 border-emerald-500/20 overflow-hidden",
              className
            )}
          >
            {chatContent}
          </Card>
        )}
      </>
    );
  }

  // Inline mode
  return (
    <Card id={divId} className={cn("w-full h-[600px] border-2 border-emerald-500/20", className)}>
      {chatContent}
    </Card>
  );
}