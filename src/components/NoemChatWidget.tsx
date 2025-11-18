import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { noemAgentService, type NoemChatMessage } from "@/services/noemAgentService";
import { Send, Loader2, Sparkles, Clock, Trash2, PanelsTopLeft, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { PillarPracticeStrips } from "@/components/chat/PillarPracticeStrips";
import { hybridTtsService } from "@/services/hybridTtsService";
import { Dialog, DialogContent, DialogHeader as UIDialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);

  const [pillarsOpen, setPillarsOpen] = useState<boolean>(false);
  const [practicesOpen, setPracticesOpen] = useState<boolean>(false);
  const [availablePillars, setAvailablePillars] = useState<Pillar[]>([]);
  const [overallProgress, setOverallProgress] = useState<number | null>(null);

  const [widgetTts, setWidgetTts] = useState<boolean>(false);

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

  // Load pillars for panel + compute mini progress
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [pillars, progress] = await Promise.all([
          pillarsService.getAllPillars().catch(() => []),
          pillarsService.getOverallProgress().catch(() => null)
        ]);
        if (!mounted) return;
        setAvailablePillars((pillars || []).slice(0, 6));
        if (typeof progress === "number") setOverallProgress(progress);
      } catch {
        if (mounted) {
          setAvailablePillars([]);
          setOverallProgress(null);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const statusText = isLoading ? "Thinking…" : "Ready";

  // Exactly 7 compact quick-tap requests shown under the last assistant message
  const quickSeven = [
    { id: "q1", label: "Give me an example", prompt: "Give me an example." },
    { id: "q2", label: "Make this simpler", prompt: "Make this simpler." },
    { id: "q3", label: "5‑min practice", prompt: "Turn this into a 5-minute practice." },
    { id: "q4", label: "I feel stressed", prompt: "I feel stressed." },
    { id: "q5", label: "I feel stuck", prompt: "I feel stuck." },
    { id: "q6", label: "I feel motivated", prompt: "I feel motivated." },
    { id: "q7", label: "Continue tomorrow", prompt: "Continue tomorrow." }
  ];

  const practiceOptions = [
    { id: "med", label: "Meditation", prompt: "Guide me through a short calming meditation now." },
    { id: "aff", label: "Affirmation", prompt: "Share a powerful affirmation and how to use it right now." },
    { id: "viz", label: "Visualization", prompt: "Lead me through a short visualization right now." },
    { id: "grat", label: "Gratitude", prompt: "Give me a 2-minute gratitude practice right now." },
    { id: "reset", label: "Quick reset", prompt: "Guide a 2-minute quick reset to re-center me." }
  ];

  const createSession = async () => {
    if (!user || !agentId) return;
    try {
      const session = await noemAgentService.createSession(user.id, pillarId, agentId);
      setSessionId(session.id);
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

  const sendToAgent = async (content: string) => {
    if (!agentId || !user) return null;
    return noemAgentService.sendMessage(
      agentId,
      content,
      sessionId || undefined,
      {
        pillar_id: pillarId,
        pillar_name: pillarName,
        user_id: user.id
      }
    );
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !agentId || !user) return;

    const userMessage: NoemChatMessage = {
      role: "user",
      content: inputMessage.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const response = await sendToAgent(userMessage.content);
      if (!response) throw new Error("No response");

      if (response.sessionId && response.sessionId !== sessionId) {
        setSessionId(response.sessionId);
      }

      const assistantMessage: NoemChatMessage = {
        role: "assistant",
        content: response.response,
        timestamp: new Date().toISOString()
      };
      const updated = [...messages, userMessage, assistantMessage];
      setMessages(updated);
      if (sessionId) {
        await noemAgentService.updateSession(sessionId, updated);
      }
    } catch (error) {
      console.error("[NoemChat] Error sending message:", error);
      toast({
        title: "Message Failed",
        description: "Could not send your message. Please try again.",
        variant: "destructive"
      });
      setMessages(prev => prev.filter(m => m !== userMessage));
    } finally {
      setIsLoading(false);
    }
  };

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
      const response = await sendToAgent(userMessage.content);
      if (!response) throw new Error("No response");

      if (response.sessionId && response.sessionId !== sessionId) {
        setSessionId(response.sessionId);
      }

      const assistantMessage: NoemChatMessage = {
        role: "assistant",
        content: response.response,
        timestamp: new Date().toISOString()
      };
      const updated = [...messages, userMessage, assistantMessage];
      setMessages(updated);
      if (sessionId) {
        await noemAgentService.updateSession(sessionId, updated);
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Don’t render until agent is loaded
  if (!agentId) {
    return null;
  }

  // Floating widget mode
  if (!inline) {
    return (
      <>
        {!isOpen && (
          <Button
            onClick={() => setIsOpen(true)}
            className="fixed bottom-24 right-6 z-50 h-14 w-14 rounded-full shadow-2xl bg-gradient-to-br from-brand-primary to-brand-secondary hover:opacity-90"
            size="icon"
          >
            <Sparkles className="w-6 h-6 text-white" />
          </Button>
        )}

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
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 shadow-lg ring-2 ring-emerald-400/30 flex items-center justify-center">
                        <span className="text-[10px] font-semibold text-white">TWL</span>
                      </div>
                      <span className="pointer-events-none absolute inset-0 rounded-full ring-emerald-400/25 blur-sm" />
                    </div>
                    <div>
                      <CardTitle className="text-base leading-tight">{agentName}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] h-5">{pillarName}</Badge>
                        <span className="text-[11px] text-muted-foreground">
                          {statusText}{overallProgress !== null ? ` • ${overallProgress}%` : ""}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPillarsOpen(true)}
                      title="Pillars"
                      className="h-7 w-7"
                    >
                      <PanelsTopLeft className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPracticesOpen(true)}
                      title="Practices"
                      className="h-7 w-7"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setWidgetTts((v) => !v)}
                      title={widgetTts ? "Disable Audio Mode" : "Enable Audio Mode"}
                      className="h-7 w-7"
                    >
                      {widgetTts ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setHistoryOpen(true)}
                      title="History"
                      className="h-7 w-7"
                    >
                      <Clock className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={clearThread}
                      title="Clear thread"
                      className="h-7 w-7"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {!isMinimized && (
                <CardContent className="p-0 flex flex-col h-[500px]">
                  {/* Messages */}
                  <ScrollArea ref={scrollRef} className="flex-1 p-4">
                    <div className="space-y-4">
                      {messages.length === 0 && (
                        <div className="space-y-2">
                          <div className="flex justify-start">
                            <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-gradient-to-br from-muted/60 to-background/40 text-foreground border border-emerald-500/15 shadow-sm">
                              <p className="text-sm leading-relaxed">Welcome back. Which pillar do you want to nurture today?</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {[
                              { id: "w1", label: "Calm my mind", prompt: "Help me calm my mind right now." },
                              { id: "w2", label: "Boost my energy", prompt: "Help me boost my energy now." },
                              { id: "w3", label: "Work on money beliefs", prompt: "Help me work on my money beliefs." }
                            ].map(item => (
                              <Button
                                key={item.id}
                                variant="outline"
                                className="justify-start h-8 text-xs"
                                onClick={() => handleSendQuick(item.prompt)}
                              >
                                {item.label}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                      {messages.map((msg, idx) => {
                        const isLastAssistant = msg.role === "assistant" && idx === messages.length - 1;
                        return (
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
                                  minute: "2-digit",
                                  timeZone: "UTC"
                                })}
                              </p>

                              {isLastAssistant && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {quickSeven.map((q) => (
                                    <Button
                                      key={q.id}
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="h-7 px-2 text-xs"
                                      onClick={() => handleSendQuick(q.prompt)}
                                      disabled={isLoading}
                                    >
                                      {q.label}
                                    </Button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {isLoading && (
                        <div className="flex justify-start">
                          <div className="bg-muted rounded-2xl px-4 py-3">
                            <Loader2 className="w-4 h-4 animate-spin" />
                          </div>
                        </div>
                      )}
                    </div>
                  </ScrollArea>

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

        {/* History Dialog */}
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

        {/* Pillars Panel */}
        <Sheet open={pillarsOpen} onOpenChange={setPillarsOpen}>
          <SheetContent side="bottom" className="h-[55vh]">
            <SheetHeader>
              <SheetTitle>Choose a Pillar</SheetTitle>
            </SheetHeader>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availablePillars.map((p) => (
                <Card
                  key={p.id}
                  className="cursor-pointer hover:shadow-md transition"
                  onClick={() => {
                    handleSendQuick(`Work on ${p.name} pillar today. Suggest the best next step.`);
                    setPillarsOpen(false);
                  }}
                >
                  <CardContent className="p-4">
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">Tap to focus</div>
                  </CardContent>
                </Card>
              ))}
              {availablePillars.length === 0 && (
                <div className="text-sm text-muted-foreground">No pillars found</div>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Practices Panel */}
        <Sheet open={practicesOpen} onOpenChange={setPracticesOpen}>
          <SheetContent side="bottom" className="h-[45vh]">
            <SheetHeader>
              <SheetTitle>Quick Practices</SheetTitle>
            </SheetHeader>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {practiceOptions.map(opt => (
                <Button
                  key={opt.id}
                  type="button"
                  variant="outline"
                  className="justify-start"
                  onClick={() => {
                    handleSendQuick(opt.prompt);
                    setPracticesOpen(false);
                  }}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  // Inline mode - same simplification + panels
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
                  <span className="text-[11px] text-muted-foreground">
                    {statusText}{overallProgress !== null ? ` • ${overallProgress}%` : ""}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                title="Pillars"
                onClick={() => setPillarsOpen(true)}
                className="h-7 w-7"
              >
                <PanelsTopLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Practices"
                onClick={() => setPracticesOpen(true)}
                className="h-7 w-7"
              >
                <Sparkles className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title={widgetTts ? "Disable Audio Mode" : "Enable Audio Mode"}
                onClick={() => setWidgetTts((v) => !v)}
                className="h-7 w-7"
              >
                {widgetTts ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="History"
                onClick={() => setHistoryOpen(true)}
                className="h-7 w-7"
              >
                <Clock className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Clear thread"
                onClick={clearThread}
                className="h-7 w-7"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Messages */}
          <ScrollArea ref={scrollRef} className="h-[400px] p-4">
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="space-y-2">
                  <div className="flex justify-start">
                    <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-gradient-to-br from-muted/60 to-background/40 text-foreground border border-emerald-500/15 shadow-sm">
                      <p className="text-sm leading-relaxed">Welcome back. Which pillar do you want to nurture today?</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: "w1", label: "Calm my mind", prompt: "Help me calm my mind right now." },
                      { id: "w2", label: "Boost my energy", prompt: "Help me boost my energy now." },
                      { id: "w3", label: "Work on money beliefs", prompt: "Help me work on my money beliefs." }
                    ].map(item => (
                      <Button
                        key={item.id}
                        variant="outline"
                        className="justify-start h-8 text-xs"
                        onClick={() => handleSendQuick(item.prompt)}
                      >
                        {item.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((msg, idx) => {
                const isLastAssistant = msg.role === "assistant" && idx === messages.length - 1;
                return (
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
                          minute: "2-digit",
                          timeZone: "UTC"
                        })}
                      </p>

                      {isLastAssistant && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {quickSeven.map((q) => (
                            <Button
                              key={q.id}
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => handleSendQuick(q.prompt)}
                              disabled={isLoading}
                            >
                              {q.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-2xl px-4 py-3">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Only two lines above the text input */}
          <div className="px-4 pb-2">
            <PillarPracticeStrips
              onSelectPrompt={handleSendQuick}
              showPillars
              showPractices
            />
          </div>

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

      {/* History */}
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

      {/* Pillars Panel */}
      <Sheet open={pillarsOpen} onOpenChange={setPillarsOpen}>
        <SheetContent side="bottom" className="h-[55vh]">
          <SheetHeader>
            <SheetTitle>Choose a Pillar</SheetTitle>
          </SheetHeader>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {availablePillars.map((p) => (
              <Card
                key={p.id}
                className="cursor-pointer hover:shadow-md transition"
                onClick={() => {
                  handleSendQuick(`Work on ${p.name} pillar today. Suggest the best next step.`);
                  setPillarsOpen(false);
                }}
              >
                <CardContent className="p-4">
                  <div className="text-sm font-semibold">{p.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">Tap to focus</div>
                </CardContent>
              </Card>
            ))}
            {availablePillars.length === 0 && (
              <div className="text-sm text-muted-foreground">No pillars found</div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Practices Panel */}
      <Sheet open={practicesOpen} onOpenChange={setPracticesOpen}>
        <SheetContent side="bottom" className="h-[45vh]">
          <SheetHeader>
            <SheetTitle>Quick Practices</SheetTitle>
          </SheetHeader>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {practiceOptions.map(opt => (
              <Button
                key={opt.id}
                type="button"
                variant="outline"
                className="justify-start"
                onClick={() => {
                  handleSendQuick(opt.prompt);
                  setPracticesOpen(false);
                }}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}