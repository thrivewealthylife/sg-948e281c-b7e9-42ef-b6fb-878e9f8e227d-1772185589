import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { noemAgentService, type NoemChatMessage } from "@/services/noemAgentService";
import { Send, Loader2, Sparkles, X, Minimize2, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { QuickReplyTabs } from "@/components/chat/QuickReplyTabs";
import { practiceContentService } from "@/services/practiceContentService";
import { extractOptions } from "@/lib/chatOptions";
import { ChatToolbar } from "@/components/chat/ChatToolbar";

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
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{agentName}</CardTitle>
                      <Badge variant="outline" className="text-xs mt-1">
                        {pillarName}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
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
                              return opts.length >= 2 ? (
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
                              ) : null;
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
      </>
    );
  }

  // Inline mode - renders directly in the page
  return (
    <div id={divId} className={cn("w-full", className)}>
      <Card className="border-2 border-brand-primary/20">
        <CardHeader className="bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <CardTitle>{agentName}</CardTitle>
              <Badge variant="outline" className="text-xs mt-1">
                {pillarName}
              </Badge>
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
                      return opts.length >= 2 ? (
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
                      ) : null;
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
    </div>
  );
}