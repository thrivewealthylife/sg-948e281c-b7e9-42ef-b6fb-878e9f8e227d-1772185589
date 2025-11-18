import { useState, useEffect, useRef, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/router";
import { ParsedUrlQuery } from "querystring";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { deviceAccessService } from "@/services/deviceAccessService";
import { hybridTtsService, type TTSPreferences } from "@/services/hybridTtsService";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { MessageList } from "@/components/chat/MessageList";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { X, Settings, AlertCircle, Sparkles } from "lucide-react";
import { pillarAgentService, PillarAgentWithSections } from "@/services/pillarAgentService";
import { supabase } from "@/integrations/supabase/client";
import { masterAgentService } from "@/services/masterAgentService";
import { useI18n } from "@/contexts/I18nContext";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface UserContext {
  userId: string;
  userName: string;
  primaryFocus?: string;
  goals?: string[];
  engagementFrequency?: string;
  coachingTone?: string;
  currentStreak?: number;
  progressData?: unknown;
}

const quickActions = [
  "Help me master my mindset and overcome limiting thoughts.",
  "How can I increase my energy and vitality?",
  "What beliefs are holding me back from abundance?",
  "Guide me to manifest my goals and desires."
];

export default function AICoachPage() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const { lang } = useI18n();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const intentHandledRef = useRef(false);
  const SESSION_KEY = "twl-ai-chat-session-v1";
  const listeningRef = useRef<boolean>(false);
  const [micLevel, setMicLevel] = useState(0);

  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [pillarAgent, setPillarAgent] = useState<PillarAgentWithSections | null>(null);
  const [systemPrompt, setSystemPrompt] = useState<string | null>(null);
  const [systemPromptLoading, setSystemPromptLoading] = useState(false);
  const [ttsPrefs, setTtsPrefs] = useState<TTSPreferences | null>(null);

  const { prefs, setModel, setCustomModelId, setSystemPrompt: setPrefsSystemPrompt, setTemperature, setMaxTokens, setStreamingEnabled, setHandsFreeListening, reset } = useChatPreferences();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const firstName = profile?.full_name?.split(" ")[0] || "Friend";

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
    if (!ttsEnabled || messages.length === 0 || isStreaming) return;
    const last = messages[messages.length - 1];
    if (last.role === "assistant" && typeof window !== "undefined") {
      try {
        hybridTtsService.stop();
        // Speak using general conversation voice (usage-aware)
        hybridTtsService.speak(last.content, ttsPrefs ?? undefined, "general");
      } catch (e) {
        console.warn("[AI Coach] TTS playback failed, continuing silently", e);
      }
    }
  }, [messages, ttsEnabled, isStreaming, ttsPrefs]);

  useEffect(() => {
    if (user && profile) {
      loadUserContext();
      // Load user's TTS preferences once user is known
      (async () => {
        try {
          const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
          if (prefs) setTtsPrefs(prefs);
        } catch (e) {
          console.warn("[AI Coach] Failed to load TTS preferences", e);
        }
      })();
    }
  }, [user, profile]);

  // Load persisted messages (preview resilience)
  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? window.sessionStorage.getItem(SESSION_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          setShowChat(true);
          // Prevent kickoff auto-send if we already have a conversation
          intentHandledRef.current = true;
        }
      }
    } catch {}
  }, []);

  // Persist messages to sessionStorage so unexpected reloads in preview keep state
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages));
      }
    } catch {}
  }, [messages]);

  useEffect(() => {
    listeningRef.current = listening;
  }, [listening]);

  // Keep recognition language aligned with app language
  useEffect(() => {
    try {
      const toBCP47 = (l: string) =>
        l === "fr" ? "fr-FR" : l === "es" ? "es-ES" : l === "ar" ? "ar-SA" : "en-US";
      deviceAccessService.setRecognitionLanguage(toBCP47(lang));
    } catch {}
  }, [lang]);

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
    } catch (e) {
      console.error("Error loading user context:", e);
    }
  };

  useEffect(() => {
    // Load pillar agent configuration if pillarName is provided
    const loadPillarAgent = async () => {
      const pillarName = typeof router.query.pillarName === "string" ? router.query.pillarName : undefined;
      if (!pillarName) {
        setPillarAgent(null);
        return;
      };
      
      try {
        // Find pillar by name
        const { data: pillars } = await supabase
          .from("pillars")
          .select("id, name, slug")
          .or(`name.ilike.%${pillarName}%,slug.eq.${pillarName}`)
          .limit(1);
        
        if (pillars && pillars.length > 0) {
          const agent = await pillarAgentService.getAgentForPillar(pillars[0].id);
          setPillarAgent(agent);
        } else {
          setPillarAgent(null);
        }
      } catch (error) {
        console.error("Error loading pillar agent:", error);
      }
    };

    loadPillarAgent();
  }, [router.query.pillarName]);

  // NEW: Asynchronously build the grounded system prompt
  useEffect(() => {
    const buildAndSetSystemPrompt = async () => {
      setSystemPromptLoading(true);

      let finalPrompt = "";

      if (pillarAgent && userContext) {
        // Pillar-specific agent with course grounding
        finalPrompt = await pillarAgentService.buildGroundedSystemPrompt(
          pillarAgent,
          userContext.userName,
          pillarAgent.pillar_id
        );
      } else if (userContext) {
        // Use master agent configuration if available
        try {
          const masterSections = await masterAgentService.getMasterAgentSections();
          if (masterSections && masterSections.length > 0) {
            finalPrompt = masterAgentService.buildSystemPrompt(
              masterSections,
              userContext.userName,
              prefs.systemPrompt
            );
          } else {
            // Fallback to default prompt
            finalPrompt = masterAgentService.getDefaultPrompt(
              userContext.userName,
              prefs.systemPrompt
            );
          }
        } catch (error) {
          console.error("Error loading master agent:", error);
          // Fallback to default prompt
          finalPrompt = masterAgentService.getDefaultPrompt(
            userContext.userName,
            prefs.systemPrompt
          );
        }
      }

      setSystemPrompt(finalPrompt);
      setSystemPromptLoading(false);
    };

    if (userContext) {
      buildAndSetSystemPrompt();
    }
  }, [pillarAgent, userContext, prefs.systemPrompt]);

  useEffect(() => {
    if (!router.isReady) return;
    if (intentHandledRef.current) return;

    const q = router.query as ParsedUrlQuery & {
      intent?: string;
      prompt?: string;
      q?: string;
      message?: string;
      category?: string;
      duration?: string;
      pillarName?: string;
      timeOfDay?: string;
      auto?: string;
    };

    const intent = typeof q.intent === "string" ? q.intent : undefined;
    const promptParam =
      (typeof q.prompt === "string" && q.prompt) ||
      (typeof q.q === "string" && q.q) ||
      (typeof q.message === "string" && q.message) ||
      undefined;

    const category = typeof q.category === "string" ? q.category : undefined;
    const duration = typeof q.duration === "string" ? q.duration : undefined;
    const pillarName = typeof q.pillarName === "string" ? q.pillarName : undefined;
    const timeOfDay = typeof q.timeOfDay === "string" ? q.timeOfDay : undefined;
    const auto = typeof q.auto === "string" ? q.auto : undefined;

    let kickoff: string | null = null;
    const firstNameLocal = profile?.full_name?.split(" ")[0] || "Friend";

    if (intent) {
      if (intent === "meditation_today") {
        kickoff = `Start today's guided meditation for ${firstNameLocal}. Base your selection on these tags if helpful: category=${category || "any"}, duration=${duration || "any"}, pillar=${pillarName || "none"}, timeOfDay=${timeOfDay || "unspecified"}. Keep guidance concise and calming, and align with the user's daily plan and needs.`;
      } else if (intent === "affirmation_today") {
        kickoff = `Help ${firstNameLocal} with today's affirmation. Keep it short, specific, and empowering.`;
      } else {
        kickoff = `Begin a focused session aligned with the user's daily plan. intent=${intent}.`;
      }
    } else if (promptParam) {
      kickoff = promptParam;
    } else {
      try {
        const raw = typeof window !== "undefined" ? window.sessionStorage.getItem("twl-ai-handoff") : null;
        if (raw) {
          const parsed = JSON.parse(raw) as { message?: string };
          if (parsed?.message && parsed.message.trim()) {
            kickoff = parsed.message.trim();
          }
          window.sessionStorage.removeItem("twl-ai-handoff");
        }
      } catch {}
    }

    if (!kickoff) return;
    intentHandledRef.current = true;
    setShowChat(true);
    setTimeout(() => {
      handleSendMessage(kickoff || "");
    }, 60);
  }, [router.isReady, router.query, profile?.full_name]);

  const toggleListening = useCallback(() => {
    if (listening) {
      deviceAccessService.stopSpeechRecognition();
      setListening(false);
      setMicLevel(0);
      return;
    }
    const { error: sttError } = deviceAccessService.startSpeechRecognition(
      (transcript: string, _isFinal: boolean) => {
        setInput((prev) => {
          const next = prev && !prev.endsWith(" ") ? prev + " " + transcript : prev + transcript;
          return next.trimStart();
        });
      },
      () => {
        // Auto-rearm if user intended to keep listening (toggle ON) or hands-free is enabled
        if (prefs.handsFreeListening || listeningRef.current) {
          setTimeout(() => {
            if (prefs.handsFreeListening || listeningRef.current) {
              const { error: reErr } = deviceAccessService.startSpeechRecognition(
                (t: string, _f: boolean) => {
                  setInput((prev) => {
                    const next = prev && !prev.endsWith(" ") ? prev + " " + t : prev + t;
                    return next.trimStart();
                  });
                },
                () => {},
                (err) => {
                  console.warn("[AI Coach] STT error on re-arm:", err);
                  setListening(false);
                  setMicLevel(0);
                },
                (level) => setMicLevel(level)
              );
              if (!reErr) setListening(true);
            }
          }, 200);
        } else {
          setListening(false);
          setMicLevel(0);
        }
      },
      (err) => {
        console.warn("[AI Coach] STT error:", err);
        setListening(false);
        setMicLevel(0);
      },
      (level) => setMicLevel(level)
    );
    if (!sttError) setListening(true);
  }, [listening, prefs.handsFreeListening, setInput]);

  useEffect(() => {
    if (!showChat) return;
    if (prefs.handsFreeListening && !listening) {
      // Auto-start listening when hands-free is enabled
      const { error: sttError } = deviceAccessService.startSpeechRecognition(
        (transcript: string, _isFinal: boolean) => {
          setInput((prev) => {
            const next = prev && !prev.endsWith(" ") ? prev + " " + transcript : prev + transcript;
            return next.trimStart();
          });
        },
        () => {
          // On end: re-arm if hands-free still enabled or still in listening mode
          if (prefs.handsFreeListening || listeningRef.current) {
            setTimeout(() => {
              if (prefs.handsFreeListening || listeningRef.current) {
                const { error: reErr } = deviceAccessService.startSpeechRecognition(
                  (t: string, _f: boolean) => {
                    setInput((prev) => {
                      const next = prev && !prev.endsWith(" ") ? prev + " " + t : prev + t;
                      return next.trimStart();
                    });
                  },
                  () => {},
                  (err) => {
                    console.warn("[AI Coach] STT error on re-arm:", err);
                    setListening(false);
                    setMicLevel(0);
                  },
                  (level) => setMicLevel(level)
                );
                if (!reErr) setListening(true);
              }
            }, 200);
          } else {
            setListening(false);
            setMicLevel(0);
          }
        },
        (err) => {
          console.warn("[AI Coach] STT error:", err);
          setListening(false);
          setMicLevel(0);
        },
        (level) => setMicLevel(level)
      );
      if (!sttError) setListening(true);
    }
  }, [showChat, prefs.handsFreeListening, listening, setInput]);

  const effectiveModel = (prefs.customModelId && prefs.customModelId.trim().length > 0) ? prefs.customModelId.trim() : prefs.model;

  const handleSendMessage = async (message?: string) => {
    const messageToSend = message || input;
    if (!messageToSend.trim() || !systemPrompt) return;

    setShowChat(true);
    setError(null);

    const userMessage: ChatMessage = { role: "user", content: messageToSend };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    if (prefs.streamingEnabled) {
      await handleStream(userMessage);
    } else {
      await handleNonStream(userMessage);
    }
  };

  const handleNonStream = async (userMessage: ChatMessage) => {
    setIsLoading(true);
    try {
      const pillarName = typeof router.query.pillarName === "string" ? router.query.pillarName : undefined;
      
      const conversationMessages = [
        { role: "system", content: systemPrompt! },
        ...messages,
        userMessage
      ];

      const response = await fetch("/api/openai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: conversationMessages,
          model: effectiveModel,
          temperature: prefs.temperature,
          max_tokens: prefs.maxTokens,
          user: userContext?.userId,
          pillarName, 
          enforceGrounding: !!pillarName
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({} as unknown));
        throw new Error((errorData as { error?: string }).error || `HTTP ${response.status}`);
      }

      const data = await response.json() as { message?: string };
      const aiMessage: ChatMessage = {
        role: "assistant",
        content: data.message || "I apologize, but I couldn't generate a response. Please try again."
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (e) {
      console.error("[TWL AI Chat] Non-stream error:", e);
      const fallback: ChatMessage = { role: "assistant", content: "I'm having trouble connecting right now. Please try again in a moment." };
      setMessages((prev) => [...prev, fallback]);
      setError(e instanceof Error ? e.message : "Connection issue. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStream = async (userMessage: ChatMessage) => {
    setIsStreaming(true);
    setIsLoading(true);
    try {
      const pillarName = typeof router.query.pillarName === "string" ? router.query.pillarName : undefined;
      
      const conversationMessages = [
        { role: "system", content: systemPrompt! },
        ...messages,
        userMessage
      ];

      const res = await fetch("/api/openai/chat-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: conversationMessages,
          model: effectiveModel,
          temperature: prefs.temperature,
          max_tokens: prefs.maxTokens,
          user: userContext?.userId,
          pillarName, 
          enforceGrounding: !!pillarName
        })
      });

      if (!res.ok || !res.body) {
        const errorData = await res.json().catch(() => ({} as unknown));
        throw new Error((errorData as { error?: string }).error || `HTTP ${res.status}`);
      }

      // Add a placeholder assistant message
      let accumulated = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let buffer = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";

          for (const part of parts) {
            const line = part.trim();
            if (!line) continue;
            if (line === "data: [DONE]") {
              done = true;
              break;
            }
            if (line.startsWith("data: ")) {
              try {
                const payload = JSON.parse(line.replace("data: ", ""));
                const token: string = payload.content || "";
                if (token) {
                  accumulated += token;
                  setMessages((prev) => {
                    const next = [...prev];
                    // Update the last assistant message
                    for (let i = next.length - 1; i >= 0; i--) {
                      if (next[i].role === "assistant") {
                        next[i] = { ...next[i], content: accumulated };
                        break;
                      }
                    }
                    return next;
                  });
                }
              } catch {
                // ignore malformed chunk
              }
            }
          }
        }
      }
    } catch (e) {
      console.error("[TWL AI Chat] Stream error:", e);
      const fallback: ChatMessage = { role: "assistant", content: "I’m having trouble connecting right now. Please try again in a moment." };
      setMessages((prev) => [...prev, fallback]);
      setError(e instanceof Error ? e.message : "Connection issue. Please try again.");
    } finally {
      setIsStreaming(false);
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: string) => {
    setShowChat(true);
    setTimeout(() => handleSendMessage(action), 50);
  };

  const handleRetry = () => {
    if (messages.length > 0) {
      const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
      if (lastUserMessage) {
        setMessages((prev) => prev.slice(0, -1));
        handleSendMessage(lastUserMessage.content);
      }
    }
  };

  const Header = (
    <div className="flex items-center justify-between px-3 py-2 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-3">
        <h2 className="text-sm font-semibold">TWL AI</h2>
        <div className="flex items-center gap-2">
          {listening ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden />
              Listening…
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              {isLoading ? "Thinking…" : (systemPromptLoading ? "Loading Agent..." : (prefs.streamingEnabled ? "Streaming" : "Ready"))}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setSettingsOpen(true)}
          className="rounded-full h-8 w-8"
          title="Chat settings"
          aria-label="Open chat settings"
        >
          <Settings className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            setShowChat(false);
            setMessages([]);
            setError(null);
            intentHandledRef.current = false;
            router.push("/today");
          }}
          className="rounded-full h-8 w-8"
          title="Close"
          aria-label="Close chat"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );

  if (showChat) {
    return (
      <AppLayout hideTopMenu>
        <div className="h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] flex flex-col bg-background">
          {Header}

          {error && (
            <div className="px-4 pt-4">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>{error}</span>
                  <Button size="sm" variant="outline" onClick={handleRetry} className="ml-4">
                    Retry
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          )}

          <MessageList
            messages={messages}
            isLoading={isLoading && !isStreaming}
            greetingName={firstName}
          />

          <ChatComposer
            input={input}
            setInput={setInput}
            onSend={() => handleSendMessage()}
            isLoading={isLoading || systemPromptLoading}
            listening={listening}
            toggleListening={toggleListening}
            ttsEnabled={ttsEnabled}
            setTtsEnabled={setTtsEnabled}
            micLevel={micLevel}
          />

          <ChatSettingsDrawer
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            prefs={prefs}
            setModel={setModel}
            setCustomModelId={setCustomModelId}
            setSystemPrompt={setPrefsSystemPrompt}
            setTemperature={setTemperature}
            setMaxTokens={setMaxTokens}
            setStreamingEnabled={setStreamingEnabled}
            setHandsFreeListening={setHandsFreeListening}
            onReset={reset}
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="min-h-[calc(100vh-8rem)] lg:min-h-[calc(100vh-4rem)] flex flex-col items-center justify-start p-3 bg-background">
        <div className="w-full flex items-center justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="rounded-full w-9 h-9 bg-muted/50 hover:bg-muted"
            title="Close"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center max-w-xl w-full space-y-3">
          <div className="w-full flex justify-start">
            <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-gradient-to-br from-muted/60 to-background/40 text-foreground border border-emerald-500/15 shadow-sm">
              <p className="text-sm leading-relaxed">Hi, {firstName} 👋</p>
            </div>
          </div>
          <div className="w-full space-y-1.5 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <p className="text-sm text-muted-foreground text-left">How can I help you today?</p>
          </div>

          <div className="w-full animate-in fade-in slide-in-from-bottom-6 duration-1000">
            <div className="grid grid-cols-1 gap-2">
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleQuickAction(action)}
                  className="text-left h-10 px-3 rounded-xl border border-emerald-600/30 bg-background hover:bg-muted/50 hover:border-emerald-600/60 transition-all duration-200 text-foreground group"
                >
                  <span className="text-[13px] leading-snug group-hover:text-emerald-600 transition-colors truncate">
                    {action}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="w-full max-w-2xl pt-4 hidden sm:block">
          <p className="text-[11px] text-center text-muted-foreground leading-relaxed">
            OpenAI Coach provides general information only. It is not medical, financial, therapeutic, or professional advice, and may not reflect Thrive Wealthy Life&apos;s views or always be accurate.
          </p>
          <p className="text-[10px] text-center text-emerald-600 font-medium mt-1">
            Powered by OpenAI ({(prefs.customModelId && prefs.customModelId.trim()) ? prefs.customModelId : "gpt-4o"})
          </p>
        </div>

        <div className="w-full">
          <ChatComposer
            input={input}
            setInput={setInput}
            onSend={() => handleSendMessage()}
            isLoading={isLoading || systemPromptLoading}
            listening={listening}
            toggleListening={() => {
              if (!showChat) setShowChat(true);
              toggleListening();
            }}
            ttsEnabled={ttsEnabled}
            setTtsEnabled={setTtsEnabled}
            compact
            micLevel={micLevel}
          />
        </div>
      </div>
    </AppLayout>
  );
}
