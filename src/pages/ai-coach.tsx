import { useState, useEffect, useCallback } from "react";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { useAuth } from "@/contexts/AuthContext";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage as ServiceMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { Loader2, AlertCircle, RefreshCw, Wifi, Sparkles, Moon, Heart, Eye } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Maximize2 } from "lucide-react";
import { useRouter } from "next/router";

export type AICoachMessage = Omit<UIMessage, "role"> & {
  role: ServiceMessage["role"];
  timestamp?: string;
};

export default function AICoachPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const chatPrefs = useChatPreferences();
  const [messages, setMessages] = useState<AICoachMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingDuration, setLoadingDuration] = useState(0);
  const [showSlowWarning, setShowSlowWarning] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  
  // NEW: State for minimizing chat window
  const [isChatMinimized, setIsChatMinimized] = useState(false);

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
      }
    },
    [messages, user, profile]
  );

  useEffect(() => {
    if (user) {
      const userContext: UserContext = {
        userId: user.id,
        userName: profile?.full_name || "User",
        primaryFocus: (profile?.metadata as any)?.primary_focus || "personal growth",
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
      {/* Constrained header to same width as composer */}
      <AnimatePresence mode="wait">
        {!isChatMinimized && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="w-full bg-background border-b"
          >
            <div className="max-w-4xl mx-auto">
              <CoachHeader
                title="TWL AI Coach"
                ttsEnabled={ttsEnabled}
                onToggleAudio={() => setTtsEnabled((v) => !v)}
                onHistory={() => setDrawerOpen(true)}
                onClear={handleClearThread}
                onClose={handleClose}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {connectionError && !isChatMinimized && (
        <div className="px-4 py-2">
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

      {showSlowWarning && !connectionError && !isChatMinimized && (
        <div className="px-4 py-2">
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

      {/* Message list with top padding for header clearance and bottom padding for composer + nav */}
      <AnimatePresence mode="wait">
        {!isChatMinimized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 overflow-hidden pt-4 pb-[200px]"
          >
            <div className="h-full max-w-4xl mx-auto">
              <MessageList messages={displayMessages} isLoading={isLoading} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ChatComposer fixed at bottom - hide when minimized on mobile */}
      <AnimatePresence mode="wait">
        {!isChatMinimized && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed left-0 right-0 z-40 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 bottom-[calc(80px+env(safe-area-inset-bottom,0px))] lg:bottom-0"
          >
            {/* Close/Minimize button - mobile only */}
            <div className="lg:hidden absolute -top-10 right-4">
              <Button
                onClick={() => setIsChatMinimized(true)}
                variant="secondary"
                size="sm"
                className="rounded-full shadow-lg bg-background border border-border/60 hover:bg-muted gap-2"
                title="Minimize chat"
              >
                <ChevronDown className="w-4 h-4" />
                <span className="text-xs">Close Chat</span>
              </Button>
            </div>

            <ChatComposer
              input={input}
              setInput={setInput}
              onSend={onSend}
              isLoading={isLoading}
              listening={listening}
              toggleListening={() => setListening((l) => !l)}
              ttsEnabled={ttsEnabled}
              setTtsEnabled={setTtsEnabled}
              onQuickExercise={handleQuickExercise}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating reopen button when chat is minimized - mobile only */}
      <AnimatePresence>
        {isChatMinimized && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="lg:hidden fixed bottom-24 right-4 z-50"
          >
            <Button
              onClick={() => setIsChatMinimized(false)}
              size="lg"
              className="rounded-full shadow-2xl bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white gap-2 h-14 px-6"
              title="Open chat"
            >
              <Sparkles className="w-5 h-5" />
              <span className="font-semibold">Open Chat</span>
              <Maximize2 className="w-4 h-4" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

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
