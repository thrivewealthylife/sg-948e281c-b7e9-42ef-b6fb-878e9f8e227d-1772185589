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
import { QuickReplyTabs } from "@/components/chat/QuickReplyTabs";
import { practiceContentService } from "@/services/practiceContentService";
import { ChatToolbar } from "@/components/chat/ChatToolbar";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { PillarPracticeStrips } from "@/components/chat/PillarPracticeStrips";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card, CardContent } from "@/components/ui/card";
import { pillarsService, type Pillar } from "@/services/pillarsService";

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

  const { prefs, setModel, setCustomModelId, setSystemPrompt: setPrefsSystemPrompt, setTemperature, setMaxTokens, setStreamingEnabled, setHandsFreeListening, setTapSuggestions, setToolbarEnabled, reset } = useChatPreferences();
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
        setPracticeOptions([]);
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

  // Fetch practice content for this pillar to build Activities tab
  useEffect(() => {
    const loadPractice = async () => {
      try {
        if (!pillarAgent?.pillar_id) {
          setPracticeOptions([]);
          return;
        }
        const data = await practiceContentService.getPillarPracticeContent(pillarAgent.pillar_id);
        const opts: { id: string; label: string; prompt: string }[] = [];
        const top = <T extends { id: string; title?: string; description?: string; duration?: string }>(arr: T[] | undefined, n: number) =>
          Array.isArray(arr) ? arr.slice(0, n) : [];
        // Meditations
        top(data.meditations, 3).forEach((m, idx) => {
          const title = m.title || "Meditation";
          opts.push({
            id: `med-${m.id || idx}`,
            label: `Meditation: ${title}`,
            prompt: `Guide me through the "${title}" meditation now.`
          });
        });
        // Affirmations
        top(data.affirmations, 3).forEach((a, idx) => {
          const title = a.title || "Affirmation";
          opts.push({
            id: `aff-${a.id || idx}`,
            label: `Affirmation: ${title}`,
            prompt: `Share the affirmation "${title}" and how to use it right now.`
          });
        });
        // Visualizations
        top(data.visualizations, 3).forEach((v, idx) => {
          const title = v.title || "Visualization";
          opts.push({
            id: `viz-${v.id || idx}`,
            label: `Visualization: ${title}`,
            prompt: `Lead me through the visualization "${title}".`
          });
        });
        setPracticeOptions(opts);
      } catch {
        setPracticeOptions([]);
      }
    };
    loadPractice();
  }, [pillarAgent?.pillar_id]);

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

  const handleQuickSelect = (prompt: string) => {
    setShowChat(true);
    setTimeout(() => handleSendMessage(prompt), 30);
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

  const [practiceOptions, setPracticeOptions] = useState<{ id: string; label: string; prompt: string }[]>([]);

  const makeTabGroups = useCallback(() => {
    const groups: { id: string; label: string; options: { id: string; label: string; prompt: string }[] }[] = [];

    groups.push({
      id: "explore",
      label: "Explore",
      options: [
        { id: "ex1", label: "Master my mindset", prompt: quickActions[0] },
        { id: "ex2", label: "More energy now", prompt: quickActions[1] },
        { id: "ex3", label: "Clear limiting beliefs", prompt: quickActions[2] },
        { id: "ex4", label: "Manifest my goals", prompt: quickActions[3] }
      ]
    });

    groups.push({
      id: "meditation",
      label: "Meditation",
      options: [
        { id: "m1", label: "5‑min calm meditation", prompt: "Guide me through a 5-minute calm meditation." },
        { id: "m2", label: "Sleep meditation", prompt: "I want a sleep meditation to unwind." },
        { id: "m3", label: "Breathing for 2 min", prompt: "Lead a 2-minute breathing exercise." },
        { id: "m4", label: "Morning focus", prompt: "Give me a short morning focusing ritual." }
      ]
    });

    groups.push({
      id: "affirmations",
      label: "Affirmations",
      options: [
        { id: "a1", label: "Confidence boost", prompt: "Share a confidence affirmation and how to use it now." },
        { id: "a2", label: "Gratitude now", prompt: "Give me a gratitude affirmation I can repeat today." },
        { id: "a3", label: "Abundance today", prompt: "Offer an abundance affirmation with a brief practice." },
        { id: "a4", label: "Self‑love mantra", prompt: "I want a self‑love mantra and how to embody it." }
      ]
    });

    groups.push({
      id: "coach",
      label: "Coach",
      options: [
        { id: "c1", label: "Summarize", prompt: "Summarize what we discussed." },
        { id: "c2", label: "Next step", prompt: "What’s my next step?" },
        { id: "c3", label: "3 options", prompt: "Give me 3 options to proceed." },
        { id: "c4", label: "7‑day plan", prompt: "Create a simple 7‑day plan for me." }
      ]
    });

    if (pillarAgent) {
      groups.push({
        id: "pillar",
        label: "Pillar",
        options: [
          { id: "p1", label: "Recommended course", prompt: "Which course do you recommend for this pillar and why?" },
          { id: "p2", label: "First activity", prompt: "What’s the first activity linked to this pillar I should do today?" },
          { id: "p3", label: "Measure progress", prompt: "How do we measure progress in this pillar this week?" }
        ]
      });
      if (practiceOptions.length > 0) {
        groups.push({
          id: "activities",
          label: "Activities",
          options: practiceOptions
        });
      }
    }

    return groups;
  }, [pillarAgent, practiceOptions]);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [pillarsOpen, setPillarsOpen] = useState(false);
  const [pillarsList, setPillarsList] = useState<Pillar[]>([]);
  const stripsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pillarsOpen) return;
    let mounted = true;
    (async () => {
      try {
        const data = await pillarsService.getAllPillars();
        if (mounted) setPillarsList(data.slice(0, 6));
      } catch {
        if (mounted) setPillarsList([]);
      }
    })();
    return () => { mounted = false; };
  }, [pillarsOpen]);

  const statusText =
    listening ? "Listening…" :
    isLoading ? "Thinking…" :
    systemPromptLoading ? "Loading Agent..." :
    prefs.streamingEnabled ? "Streaming" : "Ready";

  const progressHint =
    (userContext?.currentStreak && userContext.currentStreak > 0)
      ? `Streak ${userContext.currentStreak}d`
      : undefined;

  const defaultChipGroups = [
    {
      id: "followup",
      label: "Follow up",
      options: [
        { id: "fu1", label: "Give me an example", prompt: "Give me an example." },
        { id: "fu2", label: "Make this simpler", prompt: "Make this simpler." },
        { id: "fu3", label: "Turn this into a 5min practice", prompt: "Turn this into a 5-minute practice." }
      ]
    },
    {
      id: "emotion",
      label: "Emotion",
      options: [
        { id: "e1", label: "I feel stressed", prompt: "I feel stressed." },
        { id: "e2", label: "I feel stuck", prompt: "I feel stuck." },
        { id: "e3", label: "I feel motivated", prompt: "I feel motivated." }
      ]
    },
    {
      id: "pillar",
      label: "Pillar",
      options: [
        { id: "p1", label: "Work on Energy Mastery", prompt: "Work on Energy Mastery." },
        { id: "p2", label: "Work on Emotional liberation", prompt: "Work on Emotional liberation." },
        { id: "p3", label: "Work on Manifestation", prompt: "Work on Manifestation." }
      ]
    },
    {
      id: "flow",
      label: "Flow",
      options: [
        { id: "f1", label: "Save this", prompt: "Save this." },
        { id: "f2", label: "Start over", prompt: "Start over." },
        { id: "f3", label: "Continue tomorrow", prompt: "Continue tomorrow." }
      ]
    }
  ];

  const Header = (
    <CoachHeader
      title="TWL AI"
      statusText={statusText}
      progressHint={progressHint}
      ttsEnabled={ttsEnabled}
      onToggleAudio={() => setTtsEnabled(!ttsEnabled)}
      onHistory={() => setHistoryOpen(true)}
      onClear={() => {
        setShowChat(false);
        setMessages([]);
        setError(null);
        intentHandledRef.current = false;
        try { window.sessionStorage.removeItem(SESSION_KEY); } catch {}
        hybridTtsService.stop();
        router.push("/today");
      }}
      onOpenPillars={() => setPillarsOpen(true)}
      onOpenPractices={() => stripsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
    />
  );

  if (showChat) {
    return (
      <AppLayout hideTopMenu>
        <div className="h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] flex flex-col bg-background">
          {Header}

          <div ref={stripsRef} className="px-2 sm:px-4 py-2 border-b">
            <PillarPracticeStrips
              onSelectPrompt={handleQuickSelect}
              showPillars
              showPractices
              compact
            />
          </div>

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
            onQuickSelect={handleQuickSelect}
            showInlineOptions={prefs.tapSuggestions !== false}
            defaultChipGroups={defaultChipGroups}
          />

          {prefs.toolbarEnabled !== false && (
            <div className="px-2 sm:px-4 pb-2">
              <ChatToolbar
                onSelect={handleQuickSelect}
                disabled={isLoading || isStreaming}
              />
            </div>
          )}

          {prefs.tapSuggestions !== false && (
            <div className="px-2 sm:px-4 pb-2">
              <QuickReplyTabs
                groups={makeTabGroups()}
                onSelect={handleQuickSelect}
                disabled={isLoading || isStreaming}
                compact
              />
            </div>
          )}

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
            setTapSuggestions={setTapSuggestions}
            setToolbarEnabled={setToolbarEnabled}
          />

          {/* History Panel */}
          <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
            <SheetContent side="right" className="w-full sm:max-w-md">
              <SheetHeader>
                <SheetTitle>Session History</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-2">
                {messages.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No messages yet</div>
                ) : (
                  messages.slice(-10).map((m, i) => (
                    <Card key={i}>
                      <CardContent className="p-3">
                        <div className="text-[11px] uppercase text-muted-foreground mb-1">{m.role}</div>
                        <div className="text-sm whitespace-pre-wrap">{m.content}</div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </SheetContent>
          </Sheet>

          {/* Pillars Panel */}
          <Sheet open={pillarsOpen} onOpenChange={setPillarsOpen}>
            <SheetContent side="bottom" className="h-[55vh]">
              <SheetHeader>
                <SheetTitle>Choose a Pillar</SheetTitle>
              </SheetHeader>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {pillarsList.map((p) => (
                  <Card
                    key={p.id}
                    className="cursor-pointer hover:shadow-md transition"
                    onClick={() => {
                      handleQuickSelect(`Work on ${p.name} pillar today. Suggest the best next step.`);
                      setPillarsOpen(false);
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="text-sm font-semibold">{p.name}</div>
                      <div className="text-xs text-muted-foreground mt-1">Tap to focus</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="min-h-[calc(100vh-8rem)] lg:min-h-[calc(100vh-4rem)] flex flex-col items-center justify-start p-3 bg-background">
        <div className="w-full">
          <CoachHeader
            title="TWL AI"
            statusText={statusText}
            progressHint={progressHint}
            ttsEnabled={ttsEnabled}
            onToggleAudio={() => setTtsEnabled(!ttsEnabled)}
            onHistory={() => setHistoryOpen(true)}
            onClear={() => {
              setMessages([]);
              setError(null);
              intentHandledRef.current = false;
              try { window.sessionStorage.removeItem(SESSION_KEY); } catch {}
            }}
            onOpenPillars={() => setPillarsOpen(true)}
            onOpenPractices={() => stripsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
          />
        </div>

        <div ref={stripsRef} className="w-full max-w-xl mt-3 px-1">
          <PillarPracticeStrips
            onSelectPrompt={(p) => {
              setShowChat(true);
              setTimeout(() => handleSendMessage(p), 30);
            }}
            showPillars
            showPractices
          />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center max-w-xl w-full space-y-3 mt-2">
          <div className="w-full flex justify-start">
            <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-gradient-to-br from-muted/60 to-background/40 text-foreground border border-emerald-500/15 shadow-sm">
              <p className="text-sm leading-relaxed">Welcome back. Which pillar do you want to nurture today?</p>
            </div>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: "w1", label: "Calm my mind", prompt: "Help me calm my mind right now." },
              { id: "w2", label: "Boost my energy", prompt: "Help me boost my energy now." },
              { id: "w3", label: "Work on money beliefs", prompt: "Help me work on my money beliefs." }
            ].map(item => (
              <Button
                key={item.id}
                variant="outline"
                className="justify-start"
                onClick={() => {
                  setShowChat(true);
                  setTimeout(() => handleSendMessage(item.prompt), 30);
                }}
              >
                {item.label}
              </Button>
            ))}
          </div>

          {prefs.tapSuggestions !== false && (
            <div className="w-full">
              <QuickReplyTabs
                groups={makeTabGroups()}
                onSelect={(p) => {
                  setShowChat(true);
                  setTimeout(() => handleSendMessage(p), 30);
                }}
                disabled={isLoading || isStreaming}
              />
            </div>
          )}
          {prefs.toolbarEnabled !== false && (
            <div className="w-full max-w-xl mt-1">
              <ChatToolbar
                onSelect={(p) => {
                  setShowChat(true);
                  setTimeout(() => handleSendMessage(p), 30);
                }}
                disabled={isLoading || isStreaming}
              />
            </div>
          )}
        </div>

        <div className="w-full">
          <ChatComposer
            input={input}
            setInput={(v) => {
              if (!showChat) setShowChat(true);
              setInput(v);
            }}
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

        {/* Panels available from entry view */}
        <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
          <SheetContent side="right" className="w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Session History</SheetTitle>
            </SheetHeader>
            <div className="mt-4 text-sm text-muted-foreground">No messages yet</div>
          </SheetContent>
        </Sheet>
        <Sheet open={pillarsOpen} onOpenChange={setPillarsOpen}>
          <SheetContent side="bottom" className="h-[55vh]">
            <SheetHeader>
              <SheetTitle>Choose a Pillar</SheetTitle>
            </SheetHeader>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {pillarsList.map((p) => (
                <Card
                  key={p.id}
                  className="cursor-pointer hover:shadow-md transition"
                  onClick={() => {
                    setShowChat(true);
                    setTimeout(() => handleSendMessage(`Work on ${p.name} pillar today. Suggest the best next step.`), 30);
                    setPillarsOpen(false);
                  }}
                >
                  <CardContent className="p-4">
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">Tap to focus</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </AppLayout>
  );
}
