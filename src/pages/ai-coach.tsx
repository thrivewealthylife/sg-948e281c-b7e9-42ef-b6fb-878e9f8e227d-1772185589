import { useState, useEffect, useCallback, useRef } from "react";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { PipelineSelector } from "@/components/chat/PipelineSelector";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage as ServiceMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi, Sparkles } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useRouter } from "next/router";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import { useToast } from "@/hooks/use-toast";

export type AICoachMessage = Omit<UIMessage, "role"> & {
  role: ServiceMessage["role"];
  timestamp?: string;
};

export default function AICoachPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, profile } = useUniversalAuth();
  const chatPrefs = useChatPreferences();
  const [messages, setMessages] = useState<AICoachMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingDuration, setLoadingDuration] = useState(0);
  const [showSlowWarning, setShowSlowWarning] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isPipelineSelectorOpen, setPipelineSelectorOpen] = useState(false);

  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  
  // CRITICAL FIX: Request queuing and cancellation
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

      // CRITICAL FIX: Cancel previous request if still in flight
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

      // Create new abort controller for this request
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

        // Check if request was aborted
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
      } catch (error) {
        // Don't show error if request was aborted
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
    [messages, user, profile]
  );

  useEffect(() => {
    // CRITICAL FIX: Wait for BOTH user AND profile to be loaded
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
      // User is authenticated but profile hasn't loaded yet - keep showing loading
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

  const onSend = () => {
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

  const handleSelectPipeline = async (pipelineName: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to start a transformation pipeline",
        variant: "destructive"
      });
      return;
    }

    setPipelineSelectorOpen(false);
    setIsLoading(true);

    try {
      const result = await pipelineFlowService.runPipeline(pipelineName, user.id);
      
      if (result.success && result.sessionId) {
        toast({
          title: "Pipeline Started! 🎯",
          description: "Your transformation journey has begun. Redirecting...",
        });
        
        // Redirect to the pipeline session page
        setTimeout(() => {
          router.push(`/daily-program/session/${result.sessionId}`);
        }, 1000);
      } else {
        throw new Error(result.error || "Failed to start pipeline");
      }
    } catch (error) {
      console.error("[AI Coach] Pipeline start error:", error);
      toast({
        title: "Pipeline Start Failed",
        description: error instanceof Error ? error.message : "Unable to start pipeline",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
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

      {/* Message list - takes all available space between header and composer */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full max-w-4xl mx-auto">
          <MessageList messages={displayMessages} isLoading={isLoading} />
        </div>
      </div>

      {/* ChatComposer - compact, max 20vh, fixed at bottom */}
      <div className="flex-shrink-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
        <div className="max-w-4xl mx-auto">
          <ChatComposer
            input={input}
            setInput={setInput}
            onSend={onSend}
            isLoading={isLoading}
            listening={listening}
            toggleListening={() => setListening((l) => !l)}
            onQuickExercise={handleQuickExercise}
          />
        </div>
      </div>

      {/* Disclaimer footer - separate from composer, at very bottom */}
      <div className="flex-shrink-0 border-t bg-background/80 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 py-2">
          <p className="text-[9px] sm:text-[10px] text-center text-muted-foreground/60 leading-tight">
            TWL AI provides general information only. Not medical, financial, therapeutic, or professional advice.
          </p>
        </div>
      </div>

      {/* Floating Pipeline Selector Button */}
      <Button
        onClick={() => setPipelineSelectorOpen(true)}
        disabled={isLoading}
        className="fixed bottom-24 right-6 h-14 w-14 rounded-full shadow-lg bg-gradient-to-r from-emerald-600 to-blue-600 hover:opacity-90 text-white z-50"
        title="Start a Transformation Pipeline"
        aria-label="Open transformation pipelines"
      >
        <Sparkles className="w-6 h-6" />
      </Button>

      {/* Pipeline Selector Sheet */}
      <Sheet open={isPipelineSelectorOpen} onOpenChange={setPipelineSelectorOpen}>
        <SheetContent side="bottom" className="h-[85vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Transformation Pipelines</SheetTitle>
          </SheetHeader>
          <PipelineSelector 
            onSelectPipeline={handleSelectPipeline}
            loading={isLoading}
          />
        </SheetContent>
      </Sheet>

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
