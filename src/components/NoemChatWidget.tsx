import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { noemAgentService, type NoemChatMessage } from "@/services/noemAgentService";
import { Send, Loader2, Sparkles, PanelsTopLeft, X, Minimize2, Maximize2, Volume2, VolumeX, Clock, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { QuickReplyTabs } from "@/components/chat/QuickReplyTabs";
import { practiceContentService } from "@/services/practiceContentService";
import { extractOptions } from "@/lib/chatOptions";
import { ChatToolbar } from "@/components/chat/ChatToolbar";
import { PillarPracticeStrips } from "@/components/chat/PillarPracticeStrips";
import { hybridTtsService } from "@/services/hybridTtsService";
import { Dialog, DialogContent, DialogHeader as UIDialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pillarsService, type Pillar } from "@/services/pillarsService";

interface NoemChatWidgetProps {
  pillarId: string;
  pillarName: string;
  divId?: string;
  className?: string;
  inline?: boolean;
  defaultOpen?: boolean;
}

export function NoemChatWidget({
  pillarId,
  pillarName,
  divId = `noem-chat-${pillarId}`,
  className,
  inline = false,
  defaultOpen = false
}: NoemChatWidgetProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<NoemChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [agentName, setAgentName] = useState("TWL AI");
  const [tapSuggestions, setTapSuggestions] = useState<boolean>(true);
  const [toolbarEnabled, setToolbarEnabled] = useState<boolean>(true);
  const [activityOptions, setActivityOptions] = useState<{ id: string; label: string; prompt: string }[]>([]);
  const [widgetTts, setWidgetTts] = useState<boolean>(false);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [pillarsOpen, setPillarsOpen] = useState<boolean>(false);
  const [practicesOpen, setPracticesOpen] = useState<boolean>(false);
  const [pillarsList, setPillarsList] = useState<Pillar[]>([]);

  useEffect(() => {
    try {
      const v = window.localStorage.getItem("twl-ai-tap-suggestions");
      if (v !== null) setTapSuggestions(v !== "false");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const v = window.localStorage.getItem("twl-ai-toolbar");
      if (v !== null) setToolbarEnabled(v !== "false");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("twl-widget-tts");
      if (saved) setWidgetTts(saved !== "false");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("twl-widget-tts", String(widgetTts));
    } catch {}
  }, [widgetTts]);

  useEffect(() => {
    if (!widgetTts || messages.length === 0) return;
    const last = messages[messages.length - 1];
    if (last.role === "assistant") {
      try {
        hybridTtsService.stop();
        hybridTtsService.speak(last.content, undefined, "general");
      } catch {}
    }
  }, [messages, widgetTts]);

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

  // Load agent configuration for this pillar
  useEffect(() => {
    const loadAgent = async () => {
      try {
        const agent = await noemAgentService.getAgentForPillar(pillarId);
        if (agent) {
          setAgentId(agent.agent_id);
          setAgentName(agent.agent_name || `${pillarName} Coach`);
        } else {
          console.warn(`[NoemChat] No agent configured for pillar: ${pillarId}`);
        }
      } catch (error) {
        console.error("[NoemChat] Error loading agent:", error);
      }
    };
    loadAgent();
  }, [pillarId, pillarName]);

  // Load practice content for pillar to show Activities tab
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!pillarId) {
          if (mounted) setActivityOptions([]);
          return;
        }
        const data = await practiceContentService.getPillarPracticeContent(pillarId);
        const opts: { id: string; label: string; prompt: string }[] = [];
        const top = <T extends { id: string; title?: string }>(arr: T[] | undefined, n: number) =>
          Array.isArray(arr) ? arr.slice(0, n) : [];
        top(data.meditations, 3).forEach((m, idx) => {
          const title = m.title || "Meditation";
          opts.push({ id: `med-${m.id || idx}`, label: `Meditation: ${title}`, prompt: `Guide me through the "${title}" meditation now.` });
        });
        top(data.affirmations, 3).forEach((a, idx) => {
          const title = a.title || "Affirmation";
          opts.push({ id: `aff-${a.id || idx}`, label: `Affirmation: ${title}`, prompt: `Share the affirmation "${title}" and how to use it right now.` });
        });
        top(data.visualizations, 3).forEach((v, idx) => {
          const title = v.title || "Visualization";
          opts.push({ id: `viz-${v.id || idx}`, label: `Visualization: ${title}`, prompt: `Lead me through the visualization "${title}".` });
        });
        if (mounted) setActivityOptions(opts);
      } catch {
        if (mounted) setActivityOptions([]);
      }
    })();
    return () => { mounted = false; };
  }, [pillarId]);

  // Create session when chat opens
  useEffect(() => {
    if (isOpen && user && agentId && !sessionId) {
      createSession();
    }
  }, [isOpen, user, agentId, sessionId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const statusText = isLoading ? "Thinking…" : "Ready";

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

  const createSession = async () => {
    if (!user || !agentId) return;
    
    try {
      const session = await noemAgentService.createSession(user.id, pillarId, agentId);
      setSessionId(session.id);
      
      // Add welcome message
      const welcomeMessage: NoemChatMessage = {
        role: "assistant",
        content: `Welcome! I'm your ${pillarName} coach. How can I help you today?`,
        timestamp: new Date().toISOString()
      };
      setMessages([welcomeMessage]);
    } catch (error) {
      console.error("[NoemChat] Error creating session:", error);
      toast({
        title: "Connection Error",
        description: "Failed to start chat session. Please try again.",
        variant: "destructive"
      });
    }
  };

  const clearThread = () => {
    setMessages([]);
    setSessionId(null);
    try { hybridTtsService.stop(); } catch {}
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !agentId || !user) return;

    const userMessage: NoemChatMessage = {
      role: "user",
      content: inputMessage.trim(),
      timestamp: new Date().toISOString()
    };

    // Add user message immediately
    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      // Send to Noem API
      const response = await noemAgentService.sendMessage(
        agentId,
        userMessage.content,
        sessionId || undefined,
        {
          pillar_id: pillarId,
          pillar_name: pillarName,
          user_id: user.id
        }
      );

      // Update session ID if new
      if (response.sessionId && response.sessionId !== sessionId) {
        setSessionId(response.sessionId);
      }

      // Add AI response
      const assistantMessage: NoemChatMessage = {
        role: "assistant",
        content: response.response,
        timestamp: new Date().toISOString()
      };

      const updatedMessages = [...messages, userMessage, assistantMessage];
      setMessages(updatedMessages);

      // Save to database
      if (sessionId) {
        await noemAgentService.updateSession(sessionId, updatedMessages);
      }
    } catch (error) {
      console.error("[NoemChat] Error sending message:", error);
      toast({
        title: "Message Failed",
        description: "Could not send your message. Please try again.",
        variant: "destructive"
      });
      
      // Remove the user message since it failed
      setMessages(prev => prev.filter(m => m !== userMessage));
    } finally {
      setIsLoading(false);
    }
  };

  // One-tap send for quick replies
  const handleSendQuick = async (prompt: string) => {
    if (!prompt.trim() || !agentId || !user) return;

    const userMessage: NoemChatMessage = {
      role: "user",
      content: prompt.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await noemAgentService.sendMessage(
        agentId,
        userMessage.content,
        sessionId || undefined,
        {
          pillar_id: pillarId,
          pillar_name: pillarName,
          user_id: user.id
        }
      );

      if (response.sessionId && response.sessionId !== sessionId) {
        setSessionId(response.sessionId);
      }

      const assistantMessage: NoemChatMessage = {
        role: "assistant",
        content: response.response,
        timestamp: new Date().toISOString()
      };
      const updatedMessages = [...messages, userMessage, assistantMessage];
      setMessages(updatedMessages);
      if (sessionId) {
        await noemAgentService.updateSession(sessionId, updatedMessages);
      }
    } catch (error) {
      console.error("[NoemChat] Error sending quick message:", error);
      toast({
        title: "Message Failed",
        description: "Could not send your message. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const makeTabGroups = () => {
    const base = [
      {
        id: "explore",
        label: "Explore",
        options: [
          { id: "ex1", label: "Master my mindset", prompt: "Help me master my mindset and overcome limiting thoughts." },
          { id: "ex2", label: "More energy now", prompt: "How can I increase my energy and vitality right now?" },
          { id: "ex3", label: "Clear limiting beliefs", prompt: "What beliefs are holding me back from abundance?" },
          { id: "ex4", label: "Manifest my goals", prompt: "Guide me to manifest my goals and desires." }
        ]
      },
      {
        id: "coach",
        label: "Coach",
        options: [
          { id: "c1", label: "Summarize", prompt: "Summarize what we discussed." },
          { id: "c2", label: "Next step", prompt: "What’s my next step?" },
          { id: "c3", label: "3 options", prompt: "Give me 3 options to proceed." },
          { id: "c4", label: "7‑day plan", prompt: "Create a simple 7‑day plan for me." }
        ]
      },
      {
        id: "pillar",
        label: "Pillar",
        options: [
          { id: "p1", label: "Recommended course", prompt: "Which course do you recommend for this pillar and why?" },
          { id: "p2", label: "First activity", prompt: "What’s the first activity linked to this pillar I should do today?" },
          { id: "p3", label: "Measure progress", prompt: "How do we measure progress in this pillar this week?" }
        ]
      }
    ];
    if (activityOptions.length > 0) {
      base.push({ id: "activities", label: "Activities", options: activityOptions });
    }
    return base;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Don't render if no agent configured
  if (!agentId) {
    return null;
  }

  // Floating widget mode
  if (!inline) {
    return (
      <>
        {/* Trigger Button */}
        {!isOpen && (
          <Button
            onClick={() => setIsOpen(true)}
            className="fixed bottom-24 right-6 z-50 h-14 w-14 rounded-full shadow-2xl bg-gradient-to-br from-brand-primary to-brand-secondary hover:opacity-90"
            size="icon"
          >
            <Sparkles className="w-6 h-6 text-white" />
          </Button>
        )}

        {/* Chat Window */}
        {isOpen && (
          <div
            id={divId}
            className={cn(
              "fixed z-50 bg-background border-2 border-brand-primary/20 shadow-2xl rounded-2xl overflow-hidden transition-all",
              isMinimized ? "bottom-24 right-6 w-80" : "bottom-24 right-6 w-96",
              "md:w-[420px]",
              className
            )}
          >
            <Card className="h-full border-0">
              <CardHeader className="bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10 border-b p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 shadow-lg ring-2 ring-emerald-400/30 flex items-center justify-center">
                        <span className="text-[10px] font-semibold text-white">TWL</span>
                      </div>
                      <span className="pointer-events-none absolute inset-0 rounded-full ring-emerald-400/25 blur-sm" />
                    </div>
                    <div>
                      <CardTitle className="text-base leading-tight">{agentName}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] h-5">{pillarName}</Badge>
                        <span className="text-[11px] text-muted-foreground">{statusText}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPillarsOpen(true)}
                      title="Pillars"
                      className="h-8 w-8"
                    >
                      <PanelsTopLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPracticesOpen(true)}
                      title="Practices"
                      className="h-8 w-8"
                    >
                      <Sparkles className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setHistoryOpen(true)}
                      title="History"
                      className="h-8 w-8"
                    >
                      <Clock className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setWidgetTts((v) => !v)}
                      title={widgetTts ? "Disable Audio Mode" : "Enable Audio Mode"}
                    >
                      {widgetTts ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={clearThread}
                      title="Clear thread"
                      className="h-8 w-8"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsMinimized(!isMinimized)}
                    >
                      {isMinimized ? (
                        <Maximize2 className="w-4 h-4" />
                      ) : (
                        <Minimize2 className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsOpen(false)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {!isMinimized && (
                <CardContent className="p-0 flex flex-col h-[500px]">
                  {/* Messages */}
                  <ScrollArea ref={scrollRef} className="flex-1 p-4">
                    <div className="space-y-4">
                      {messages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "flex",
                            msg.role === "user" ? "justify-end" : "justify-start"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[80%] rounded-2xl px-4 py-3 text-sm",
                              msg.role === "user"
                                ? "bg-brand-primary text-white"
                                : "bg-muted"
                            )}
                          >
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                            <p
                              className={cn(
                                "text-xs mt-1",
                                msg.role === "user"
                                  ? "text-white/70"
                                  : "text-muted-foreground"
                              )}
                            >
                              {new Date(msg.timestamp).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </p>
                            {tapSuggestions && msg.role === "assistant" && (() => {
                              const opts = extractOptions(msg.content);
                              const isLastAssistant = idx === messages.length - 1;
                              if (opts.length >= 2) {
                                return (
                                  <div className="mt-2">
                                    <QuickReplyTabs
                                      groups={[{
                                        id: "options",
                                        label: "Options",
                                        options: opts.map((o, i) => ({ id: `opt-${idx}-${i}`, label: o, prompt: o }))
                                      }]}
                                      onSelect={handleSendQuick}
                                      disabled={isLoading}
                                      compact
                                    />
                                  </div>
                                );
                              }
                              if (isLastAssistant && defaultChipGroups.length > 0) {
                                return (
                                  <div className="mt-2">
                                    <QuickReplyTabs
                                      groups={defaultChipGroups}
                                      onSelect={handleSendQuick}
                                      disabled={isLoading}
                                      compact
                                    />
                                  </div>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        </div>
                      ))}
                      {isLoading && (
                        <div className="flex justify-start">
                          <div className="bg-muted rounded-2xl px-4 py-3">
                            <Loader2 className="w-4 h-4 animate-spin" />
                          </div>
                        </div>
                      )}
                    </div>
                  </ScrollArea>

                  {tapSuggestions && (
                    <div className="px-4 pb-2">
                      <QuickReplyTabs
                        groups={makeTabGroups()}
                        onSelect={handleSendQuick}
                        disabled={isLoading}
                        compact
                      />
                    </div>
                  )}
                  {toolbarEnabled && (
                    <div className="px-4 pb-2">
                      <ChatToolbar
                        onSelect={handleSendQuick}
                        disabled={isLoading}
                      />
                    </div>
                  )}

                  {tapSuggestions && (
                    <div className="px-4 pb-2">
                      <PillarPracticeStrips
                        onSelectPrompt={handleSendQuick}
                        showPillars
                        showPractices
                        compact
                      />
                    </div>
                  )}

                  {/* Input */}
                  <div className="border-t p-4">
                    <div className="flex gap-2">
                      <Input
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type your message..."
                        disabled={isLoading}
                        className="flex-1"
                      />
                      <Button
                        onClick={handleSendMessage}
                        disabled={!inputMessage.trim() || isLoading}
                        size="icon"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          </div>
        )}
        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogContent className="max-w-md">
            <UIDialogHeader>
              <DialogTitle>Session History</DialogTitle>
            </UIDialogHeader>
            <div className="mt-2 space-y-2 max-h-[60vh] overflow-auto">
              {messages.length === 0 ? (
                <div className="text-sm text-muted-foreground">No messages yet</div>
              ) : (
                messages.slice(-12).map((m, i) => (
                  <div key={i} className="rounded-lg border p-2">
                    <div className="text-[11px] uppercase text-muted-foreground mb-1">{m.role}</div>
                    <div className="text-sm whitespace-pre-wrap">{m.content}</div>
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
        <Dialog open={pillarsOpen} onOpenChange={setPillarsOpen}>
          <DialogContent className="max-w-md">
            <UIDialogHeader>
              <DialogTitle>Choose a Pillar</DialogTitle>
            </UIDialogHeader>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {pillarsList.length === 0 ? (
                <div className="col-span-2 text-sm text-muted-foreground">No pillars yet</div>
              ) : (
                pillarsList.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      handleSendQuick(`Work on ${p.name} pillar today. Suggest the best next step.`);
                      setPillarsOpen(false);
                    }}
                    className="cursor-pointer rounded-lg border p-3 hover:bg-muted transition-colors"
                  >
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Tap to focus</div>
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
        <Dialog open={practicesOpen} onOpenChange={setPracticesOpen}>
          <DialogContent className="max-w-md">
            <UIDialogHeader>
              <DialogTitle>Quick Practices</DialogTitle>
            </UIDialogHeader>
            <div className="mt-3 space-y-2">
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: "med", label: "Meditation", prompt: "Guide me through a short calming meditation now." },
                  { id: "aff", label: "Affirmation", prompt: "Share a powerful affirmation and how to use it right now." },
                  { id: "viz", label: "Visualization", prompt: "Lead me through a short visualization right now." },
                  { id: "grat", label: "Gratitude", prompt: "Give me a 2-minute gratitude practice right now." },
                  { id: "reset", label: "Quick reset", prompt: "Guide a 2-minute quick reset to re-center me." }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => { handleSendQuick(opt.prompt); setPracticesOpen(false); }}
                    className="text-left rounded-md border px-3 py-2 hover:bg-muted transition-colors text-sm"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Inline mode - renders directly in the page
  return (
    <div id={divId} className={cn("w-full", className)}>
      <Card className="border-2 border-brand-primary/20">
        <CardHeader className="bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 shadow-lg ring-2 ring-emerald-400/30 flex items-center justify-center">
                  <span className="text-[10px] font-semibold text-white">TWL</span>
                </div>
                <span className="pointer-events-none absolute inset-0 rounded-full ring-emerald-400/25 blur-sm" />
              </div>
              <div>
                <CardTitle className="text-base leading-tight">{agentName}</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] h-5">{pillarName}</Badge>
                  <span className="text-[11px] text-muted-foreground">{statusText}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                title="Pillars"
                onClick={() => setPillarsOpen(true)}
                className="h-8 w-8"
              >
                <PanelsTopLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Practices"
                onClick={() => setPracticesOpen(true)}
                className="h-8 w-8"
              >
                <Sparkles className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title={widgetTts ? "Disable Audio Mode" : "Enable Audio Mode"}
                onClick={() => setWidgetTts((v) => !v)}
                className="h-8 w-8"
              >
                {widgetTts ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="History"
                onClick={() => setHistoryOpen(true)}
                className="h-8 w-8"
              >
                <Clock className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Clear thread"
                onClick={clearThread}
                className="h-8 w-8"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Messages */}
          <ScrollArea ref={scrollRef} className="h-[400px] p-4">
            <div className="space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-4 py-3",
                      msg.role === "user"
                        ? "bg-brand-primary text-white"
                        : "bg-muted"
                    )}
                  >
                    <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                    <p
                      className={cn(
                        "text-xs mt-1",
                        msg.role === "user"
                          ? "text-white/70"
                          : "text-muted-foreground"
                      )}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </p>
                    {tapSuggestions && msg.role === "assistant" && (() => {
                      const opts = extractOptions(msg.content);
                      const isLastAssistant = idx === messages.length - 1;
                      if (opts.length >= 2) {
                        return (
                          <div className="mt-2">
                            <QuickReplyTabs
                              groups={[{
                                id: "options",
                                label: "Options",
                                options: opts.map((o, i) => ({ id: `opt-inline-${idx}-${i}`, label: o, prompt: o }))
                              }]}
                              onSelect={handleSendQuick}
                              disabled={isLoading}
                            />
                          </div>
                        );
                      }
                      if (isLastAssistant && defaultChipGroups.length > 0) {
                        return (
                          <div className="mt-2">
                            <QuickReplyTabs
                              groups={defaultChipGroups}
                              onSelect={handleSendQuick}
                              disabled={isLoading}
                            />
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-2xl px-4 py-3">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {tapSuggestions && (
            <div className="px-4 pb-2">
              <QuickReplyTabs
                groups={makeTabGroups()}
                onSelect={handleSendQuick}
                disabled={isLoading}
              />
            </div>
          )}
          {toolbarEnabled && (
            <div className="px-4 pb-2">
              <ChatToolbar
                onSelect={handleSendQuick}
                disabled={isLoading}
              />
            </div>
          )}

          {tapSuggestions && (
            <div className="px-4 pb-2">
              <PillarPracticeStrips
                onSelectPrompt={handleSendQuick}
                showPillars
                showPractices
              />
            </div>
          )}

          {/* Input */}
          <div className="border-t p-4">
            <div className="flex gap-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || isLoading}
                size="icon"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-md">
          <UIDialogHeader>
            <DialogTitle>Session History</DialogTitle>
          </UIDialogHeader>
          <div className="mt-2 space-y-2 max-h-[60vh] overflow-auto">
            {messages.length === 0 ? (
              <div className="text-sm text-muted-foreground">No messages yet</div>
            ) : (
              messages.slice(-12).map((m, i) => (
                <div key={i} className="rounded-lg border p-2">
                  <div className="text-[11px] uppercase text-muted-foreground mb-1">{m.role}</div>
                  <div className="text-sm whitespace-pre-wrap">{m.content}</div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={pillarsOpen} onOpenChange={setPillarsOpen}>
        <DialogContent className="max-w-md">
          <UIDialogHeader>
            <DialogTitle>Choose a Pillar</DialogTitle>
          </UIDialogHeader>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {pillarsList.length === 0 ? (
              <div className="col-span-2 text-sm text-muted-foreground">No pillars yet</div>
            ) : (
              pillarsList.map((p) => (
                <div
                  key={p.id}
                  onClick={() => {
                    handleSendQuick(`Work on ${p.name} pillar today. Suggest the best next step.`);
                    setPillarsOpen(false);
                  }}
                  className="cursor-pointer rounded-lg border p-3 hover:bg-muted transition-colors"
                >
                  <div className="text-sm font-semibold">{p.name}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">Tap to focus</div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={practicesOpen} onOpenChange={setPracticesOpen}>
        <DialogContent className="max-w-md">
          <UIDialogHeader>
            <DialogTitle>Quick Practices</DialogTitle>
          </UIDialogHeader>
          <div className="mt-3 space-y-2">
            <div className="grid grid-cols-1 gap-2">
              {[
                { id: "med", label: "Meditation", prompt: "Guide me through a short calming meditation now." },
                { id: "aff", label: "Affirmation", prompt: "Share a powerful affirmation and how to use it right now." },
                { id: "viz", label: "Visualization", prompt: "Lead me through a short visualization right now." },
                { id: "grat", label: "Gratitude", prompt: "Give me a 2-minute gratitude practice right now." },
                { id: "reset", label: "Quick reset", prompt: "Guide a 2-minute quick reset to re-center me." }
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => { handleSendQuick(opt.prompt); setPracticesOpen(false); }}
                  className="text-left rounded-md border px-3 py-2 hover:bg-muted transition-colors text-sm"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}