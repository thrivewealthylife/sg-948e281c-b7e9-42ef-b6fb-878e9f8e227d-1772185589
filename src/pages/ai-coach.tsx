import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { X, Send, Sparkles, Loader2, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { useRouter } from "next/router";
import { noemAiService, UserContext, ChatMessage, AgentKey } from "@/services/noemAiService";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { deviceAccessService } from "@/services/deviceAccessService";
import { ttsService } from "@/services/ttsService";
import { ParsedUrlQuery } from "querystring";
import { NoemNativeWidget } from "@/components/NoemNativeWidget";

const quickActions = [
  "Help me master my mindset and overcome limiting thoughts.",
  "How can I increase my energy and vitality?",
  "What beliefs are holding me back from abundance?",
  "Guide me to manifest my goals and desires."
];

export default function AICoachPage() {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const router = useRouter();

  const [ttsEnabled, setTtsEnabled] = useState<boolean>(false);
  const [listening, setListening] = useState<boolean>(false);
  const intentHandledRef = useState<boolean>(false)[0] as unknown as { current: boolean };

  const [activeAgent, setActiveAgent] = useState<AgentKey>("TWL_AI");
  const agentLabelMap: Record<AgentKey, string> = {
    TWL_AI: "TWL AI Coach",
    ONBOARDING: "Onboarding Coach",
    QUICK_FIX: "Quick Fix Agent",
    INNERCISE: "Innercise Coach"
  };

  const [currentIntent, setCurrentIntent] = useState<string | undefined>(undefined);
  const [sessionTags, setSessionTags] = useState<Record<string, string>>({});
  const [handoffDone, setHandoffDone] = useState(false);

  // Add state to control whether to show native widget or custom chat
  const [useNativeWidget, setUseNativeWidget] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("twl-tts-enabled");
      setTtsEnabled(saved === "true");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("twl-tts-enabled", String(ttsEnabled));
    } catch {}
  }, [ttsEnabled]);

  useEffect(() => {
    if (!ttsEnabled || messages.length === 0) return;
    const last = messages[messages.length - 1];
    if (last.role === "assistant" && typeof window !== "undefined") {
      ttsService.speak(last.content);
    }
  }, [messages, ttsEnabled]);

  const toggleListening = () => {
    if (listening) {
      deviceAccessService.stopSpeechRecognition();
      setListening(false);
      return;
    }
    const { error } = deviceAccessService.startSpeechRecognition((transcript, isFinal) => {
      setInput(prev => {
        const next = prev && !prev.endsWith(" ") ? prev + " " + transcript : prev + transcript;
        return next.trimStart();
      });
    }, (err) => {
      setListening(false);
      console.error("STT error:", err);
    });
    if (!error) {
      setListening(true);
    }
  };

  const firstName = profile?.full_name?.split(" ")[0] || "Friend";

  useEffect(() => {
    if (user && profile) {
      loadUserContext();
    }
  }, [user, profile]);

  const loadUserContext = async () => {
    if (!user || !profile) return;

    try {
      const goals = await userGoalsService.getUserGoals(user.id);
      const progress = await progressService.getUserProgress(user.id);

      const context: UserContext = {
        userId: user.id,
        userName: profile.full_name || "Friend",
        primaryFocus: goals?.primary_focus_pillar_id || undefined,
        goals: goals?.goals || [],
        engagementFrequency: goals?.engagement_frequency || "as-needed",
        coachingTone: goals?.coaching_tone || "balanced",
        currentStreak: progress && progress.length > 0 ? progress[0].streak_count : 0,
        progressData: progress ? { totalProgress: progress } : undefined
      };

      setUserContext(context);
    } catch (error) {
      console.error("Error loading user context:", error);
    }
  };

  useEffect(() => {
    if (!router.isReady || !userContext) return;
    const q = router.query as ParsedUrlQuery & { intent?: string; category?: string; duration?: string; pillarName?: string; timeOfDay?: string };
    const intent = typeof q.intent === "string" ? q.intent : undefined;
    const category = typeof q.category === "string" ? q.category : undefined;
    const duration = typeof q.duration === "string" ? q.duration : undefined;
    const pillarName = typeof q.pillarName === "string" ? q.pillarName : undefined;
    const timeOfDay = typeof q.timeOfDay === "string" ? q.timeOfDay : undefined;

    setCurrentIntent(intent);
    setSessionTags({
      ...(category ? { category } : {}),
      ...(duration ? { duration } : {}),
      ...(pillarName ? { pillar: pillarName } : {}),
      ...(timeOfDay ? { timeOfDay } : {})
    });

    // Back-compat guard: ensure we trigger only once per mount
    const already = (intentHandledRef as any).current === true;
    if (!intent || already) return;

    (intentHandledRef as any).current = true;

    const firstNameLocal = profile?.full_name?.split(" ")[0] || "Friend";
    let kickoff = "";

    if (intent === "meditation_today") {
      kickoff = `Start today's guided meditation for ${firstNameLocal} using your own Noem content library. Base your selection on these tags if helpful: category=${category || "any"}, duration=${duration || "any"}, pillar=${pillarName || "none"}, timeOfDay=${timeOfDay || "unspecified"}. Keep guidance concise and calming, and align with the user's daily plan and needs.`;
    } else if (intent === "affirmation_today") {
      kickoff = `Help ${firstNameLocal} with today's affirmation using your own Noem content library. Keep it short, specific, and empowering.`;
    } else {
      kickoff = `Begin a focused session aligned with the user's daily plan. intent=${intent}. If content is needed, select it from your Noem content library.`;
    }

    // Use the chat pipeline so the UI is consistent
    setShowChat(true);
    setTimeout(() => {
      handleSendMessage(kickoff);
    }, 0);
  }, [router.isReady, router.query, userContext]);

  const handleSendMessage = async (message?: string, opts?: { agentKey?: AgentKey }) => {
    const messageToSend = message || input;
    if (!messageToSend.trim() || !userContext) return;

    const targetAgent: AgentKey = opts?.agentKey || activeAgent;

    setShowChat(true);
    const userMessage: ChatMessage = { role: "user", content: messageToSend };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await noemAiService.sendMessage(
        messageToSend,
        userContext,
        messages,
        {
          agentKey: targetAgent,
          intent: currentIntent,
          tags: sessionTags
        }
      );

      const aiMessage: ChatMessage = {
        role: "assistant",
        content: response.message
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: ChatMessage = {
        role: "assistant",
        content: "I apologize, but I'm having trouble connecting right now. Please try again in a moment."
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: string) => {
    handleSendMessage(action);
  };

  const handleAgentHandoff = async (target: AgentKey) => {
    setActiveAgent(target);
    setHandoffDone(true);

    const kickoff =
      target === "INNERCISE"
        ? "Handoff: I just completed a guided meditation. Please begin an Innercise micro-coaching session to help me integrate and apply insights."
        : "Handoff: I just completed a guided meditation. Please diagnose my current state and guide a fast intervention (Quick Reset).";

    await handleSendMessage(kickoff, { agentKey: target });
  };

  if (showChat) {
    return (
      <AppLayout hideTopMenu>
        {/* Add the native Noem widget - it will render as a floating button */}
        {useNativeWidget && (
          <NoemNativeWidget
            onEventTriggered={(event, data) => {
              console.log("Noem event:", event, data);
            }}
          />
        )}
        
        <div className="h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] flex flex-col bg-background">
          {/* Header with close button */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-brand-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">{agentLabelMap[activeAgent]}</h2>
                <p className="text-xs text-muted-foreground">Always here to help</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setShowChat(false);
                setHandoffDone(false);
                setActiveAgent("TWL_AI");
                setMessages([]);
                router.push("/today");
              }}
              className="rounded-full"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-4 ${
                    message.role === "user"
                      ? "bg-gradient-to-r from-brand-primary to-brand-secondary text-white"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-brand-primary" />
                      <span className="text-xs font-semibold">{agentLabelMap[activeAgent]}</span>
                    </div>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl p-4 bg-muted">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
                    <span className="text-sm text-muted-foreground">{agentLabelMap[activeAgent]} is thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Handoff row for guided meditation */}
          {currentIntent === "meditation_today" && !handoffDone && (
            <div className="px-4 pb-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => handleAgentHandoff("INNERCISE")}
                  className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white"
                >
                  Done · Handoff to Innercise
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleAgentHandoff("QUICK_FIX")}
                >
                  Handoff to Quick Fix
                </Button>
              </div>
            </div>
          )}

          {/* Input area */}
          <div className="border-t p-4 bg-background">
            <div className="flex gap-3 items-center">
              <Button
                type="button"
                variant={listening ? "secondary" : "outline"}
                onClick={toggleListening}
                className={listening ? "bg-red-500/10 border-red-500/40 text-red-600" : ""}
                aria-pressed={listening}
                title={listening ? "Stop listening" : "Push to talk"}
              >
                {listening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                {listening ? "Listening..." : "Speak"}
              </Button>
              <div className="flex-1 relative">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && !isLoading && handleSendMessage()}
                  placeholder={`Ask ${agentLabelMap[activeAgent]}...`}
                  className="h-12 bg-muted/50 border-muted pr-12"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setTtsEnabled((v) => !v)}
                  className="absolute right-2 top-2 h-8 w-8 rounded-full flex items-center justify-center border text-muted-foreground hover:text-foreground"
                  aria-pressed={ttsEnabled}
                  title={ttsEnabled ? "TTS on (tap to disable)" : "TTS off (tap to enable)"}
                >
                  {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>
              <Button
                onClick={() => handleSendMessage()}
                disabled={!input.trim() || isLoading}
                className="h-12 px-6 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      {/* Add the native Noem widget - it will render as a floating button */}
      {useNativeWidget && (
        <NoemNativeWidget
          onEventTriggered={(event, data) => {
            console.log("Noem event:", event, data);
          }}
        />
      )}
      
      <div className="min-h-[calc(100vh-8rem)] lg:min-h-[calc(100vh-4rem)] flex flex-col items-center justify-between p-6 bg-background">
        {/* Close button */}
        <div className="w-full flex justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="rounded-full w-12 h-12 bg-muted/50 hover:bg-muted"
          >
            <X className="w-6 h-6" />
          </Button>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col items-center justify-center max-w-2xl w-full space-y-8">
          {/* AI Avatar */}
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-primary/30 to-brand-secondary/30 flex items-center justify-center backdrop-blur-sm">
            <Sparkles className="w-12 h-12 text-brand-primary" />
          </div>

          {/* Greeting */}
          <div className="text-center space-y-3">
            <h1 className="text-3xl font-bold text-foreground">Hi, {firstName}</h1>
            <p className="text-lg text-muted-foreground">
              How can I help you today?
            </p>
          </div>

          {/* Quick action buttons */}
          <div className="w-full space-y-3">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => handleQuickAction(action)}
                className="w-full text-left p-4 rounded-2xl border-2 border-brand-primary/30 bg-background hover:bg-muted/50 hover:border-brand-primary/60 transition-all duration-200 text-foreground"
              >
                <span className="text-base">{action}</span>
              </button>
            ))}
          </div>

          {/* Input field */}
          <div className="w-full">
            <div className="relative">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Ask TWL AI"
                className="h-14 text-base bg-muted/50 border-muted pr-24"
              />
              <div className="absolute right-2 top-2 flex gap-2">
                <Button
                  type="button"
                  variant={listening ? "secondary" : "outline"}
                  onClick={toggleListening}
                  className={"h-10 w-10 rounded-full " + (listening ? "bg-red-500/10 border-red-500/40 text-red-600" : "")}
                  title={listening ? "Stop listening" : "Speak"}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setTtsEnabled((v) => !v)}
                  className="h-10 w-10 rounded-full"
                  title={ttsEnabled ? "Disable TTS" : "Enable TTS"}
                >
                  {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </Button>
                {input.trim() && (
                  <Button
                    onClick={() => handleSendMessage()}
                    size="icon"
                    className="h-10 w-10 rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90"
                  >
                    <Send className="w-5 h-5 text-white" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Add a toggle to switch between native widget and custom chat */}
        <div className="w-full max-w-2xl">
          <button
            onClick={() => setUseNativeWidget(!useNativeWidget)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {useNativeWidget ? "Using Noem Native Widget" : "Using Custom Chat"} • Click to toggle
          </button>
        </div>

        {/* Disclaimer */}
        <div className="w-full max-w-2xl pt-8">
          <p className="text-xs text-center text-muted-foreground leading-relaxed">
            TWL AI provides general information only. It is not medical, financial, therapeutic, or professional advice, and may not reflect Thrive Wealthy Life's views or always be accurate.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
