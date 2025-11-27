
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

export type AICoachMessage = Omit<UIMessage, "role"> & {
  role: ServiceMessage["role"];
  timestamp?: string;
};

export default function AICoachPage() {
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
      <CoachHeader
        title="TWL AI Coach"
        ttsEnabled={ttsEnabled}
        onToggleAudio={() => setTtsEnabled((v) => !v)}
        onHistory={() => setDrawerOpen(true)}
        onClear={handleClearThread}
      />

      {connectionError && (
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

      {showSlowWarning && !connectionError && (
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

      <MessageList messages={displayMessages} isLoading={isLoading} />

      <div className="border-t bg-background">
        <ChatComposer
          input={input}
          setInput={setInput}
          onSend={onSend}
          isLoading={isLoading}
          listening={listening}
          toggleListening={() => setListening((l) => !l)}
          ttsEnabled={ttsEnabled}
          setTtsEnabled={setTtsEnabled}
        />

        <div className="border-t bg-muted/30 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-4 py-3">
            <div className="grid grid-cols-4 gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="flex flex-col items-center gap-1.5 h-auto py-2.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                onClick={() =>
                  handleQuickExercise(
                    "Share a powerful affirmation for my Thrive Wealthy Life journey and how to embody it today."
                  )
                }
              >
                <Sparkles className="w-5 h-5 text-emerald-500" />
                <div className="flex flex-col items-center">
                  <span className="text-xs font-medium">Affirmation</span>
                  <span className="text-[10px] text-muted-foreground">Empower your mindset</span>
                </div>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="flex flex-col items-center gap-1.5 h-auto py-2.5 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                onClick={() =>
                  handleQuickExercise(
                    "Guide me through a short grounding meditation to align my mind with abundance."
                  )
                }
              >
                <Moon className="w-5 h-5 text-blue-500" />
                <div className="flex flex-col items-center">
                  <span className="text-xs font-medium">Meditation</span>
                  <span className="text-[10px] text-muted-foreground">Find your center</span>
                </div>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="flex flex-col items-center gap-1.5 h-auto py-2.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                onClick={() =>
                  handleQuickExercise(
                    "Lead a 2-minute gratitude practice to amplify my Thrive Wealthy Life energy."
                  )
                }
              >
                <Heart className="w-5 h-5 text-rose-500" />
                <div className="flex flex-col items-center">
                  <span className="text-xs font-medium">Gratitude</span>
                  <span className="text-[10px] text-muted-foreground">Amplify abundance</span>
                </div>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="flex flex-col items-center gap-1.5 h-auto py-2.5 hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors"
                onClick={() =>
                  handleQuickExercise(
                    "Guide me through a vivid visualization of my thriving, wealthy life."
                  )
                }
              >
                <Eye className="w-5 h-5 text-violet-500" />
                <div className="flex flex-col items-center">
                  <span className="text-xs font-medium">Visualization</span>
                  <span className="text-[10px] text-muted-foreground">See your success</span>
                </div>
              </Button>
            </div>
          </div>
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
