import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { noemAgentService, type NoemChatMessage } from "@/services/noemAgentService";
import { Send, Mic, MicOff, Loader2, Sparkles, Moon, BookOpen, Stars, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isLoadingAgent, setIsLoadingAgent] = useState(true); // Add loading state for agent
  const [agentId, setAgentId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<NoemChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");

  // Load agent configuration
  useEffect(() => {
    const loadAgent = async () => {
      try {
        setIsLoadingAgent(true);
        const agent = await noemAgentService.getAgentForPillar(pillarId);
        if (agent) {
          setAgentId(agent.agent_id);
        } else {
          console.warn("[NoemChat] No agent found for pillar:", pillarId);
          toast({
            title: "AI Coach Unavailable",
            description: "No AI agent is configured for this pillar yet.",
            variant: "destructive"
          });
        }
      } catch (error) {
        console.error("[NoemChat] Error loading agent:", error);
        toast({
          title: "Connection Error",
          description: "Could not connect to AI coach. Please try again.",
          variant: "destructive"
        });
      } finally {
        setIsLoadingAgent(false);
      }
    };
    loadAgent();
  }, [pillarId, toast]);

  // Create session when chat opens
  useEffect(() => {
    if (isOpen && user && agentId && !sessionId) {
      createSession();
    }
  }, [isOpen, user, agentId, sessionId]);

  // Auto-scroll to bottom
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
      const welcomeMessage: NoemChatMessage = {
        role: "assistant",
        content: `Hi! I'm your ${pillarName} coach. How can I support you today?`,
        timestamp: new Date().toISOString()
      };
      setMessages([welcomeMessage]);
    } catch (error) {
      console.error("[NoemChat] Error creating session:", error);
    }
  };

  const sendMessage = async (content: string) => {
    if (!content.trim() || !agentId || !user) return;

    const userMessage: NoemChatMessage = {
      role: "user",
      content: content.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const response = await noemAgentService.sendMessage(
        agentId,
        content,
        sessionId || undefined,
        {
          pillar_id: pillarId,
          pillar_name: pillarName,
          user_id: user.id
        }
      );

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

  const handleSendMessage = () => {
    sendMessage(inputMessage);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickAction = (prompt: string) => {
    sendMessage(prompt);
  };

  const toggleVoice = () => {
    setIsListening(!isListening);
    toast({
      title: isListening ? "Voice Off" : "Voice On",
      description: isListening ? "Voice input disabled" : "Voice input enabled"
    });
  };

  // Show loading state while agent is being fetched
  if (isLoadingAgent) {
    const loadingContent = (
      <div className="flex flex-col h-full items-center justify-center p-8">
        <Loader2 className="w-12 h-12 animate-spin text-emerald-500 mb-4" />
        <p className="text-sm text-muted-foreground">Connecting to AI Coach...</p>
      </div>
    );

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
              {loadingContent}
            </Card>
          )}
        </>
      );
    }

    return (
      <Card id={divId} className={cn("w-full h-[600px] border-2 border-emerald-500/20", className)}>
        {loadingContent}
      </Card>
    );
  }

  // Show error state if no agent found after loading
  if (!agentId) {
    const errorContent = (
      <div className="flex flex-col h-full items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center mb-4">
          <span className="text-2xl">⚠️</span>
        </div>
        <h3 className="font-semibold text-lg mb-2">AI Coach Unavailable</h3>
        <p className="text-sm text-muted-foreground mb-4">
          No AI agent is configured for {pillarName} yet.
        </p>
        <Button
          onClick={() => window.location.reload()}
          variant="outline"
          size="sm"
        >
          Retry
        </Button>
      </div>
    );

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
              {errorContent}
            </Card>
          )}
        </>
      );
    }

    return (
      <Card id={divId} className={cn("w-full h-[600px] border-2 border-emerald-500/20", className)}>
        {errorContent}
      </Card>
    );
  }

  const quickActions = [
    {
      id: "meditation",
      icon: <Moon className="w-5 h-5" />,
      label: "Meditation",
      prompt: "Guide me through a calming meditation"
    },
    {
      id: "affirmation",
      icon: <BookOpen className="w-5 h-5" />,
      label: "Affirmation",
      prompt: "Share a powerful affirmation with me"
    },
    {
      id: "visualization",
      icon: <Stars className="w-5 h-5" />,
      label: "Visualization",
      prompt: "Lead me through a visualization exercise"
    },
    {
      id: "gratitude",
      icon: <Heart className="w-5 h-5" />,
      label: "Gratitude",
      prompt: "Give me a gratitude practice"
    }
  ];

  const chatContent = (
    <div className="flex flex-col h-full">
      {/* Header with Avatar */}
      <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-emerald-50/50 to-blue-50/50 dark:from-emerald-950/20 dark:to-blue-950/20">
        <div className="relative">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg animate-pulse">
            <span className="text-sm font-bold text-white">TWL</span>
          </div>
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 animate-ping opacity-20" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">TWL AI Coach</h3>
          <p className="text-sm text-muted-foreground">{pillarName}</p>
        </div>
      </div>

      {/* Messages Area */}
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
      <div className="px-4 py-3 border-t bg-muted/30">
        <div className="flex items-center justify-around gap-2">
          {quickActions.map((action) => (
            <Button
              key={action.id}
              variant="ghost"
              size="sm"
              className="flex flex-col items-center gap-1 h-auto py-2 hover:bg-muted"
              onClick={() => handleQuickAction(action.prompt)}
              disabled={isLoading}
            >
              {action.icon}
              <span className="text-xs">{action.label}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            disabled={isLoading}
            className="flex-1 rounded-full"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleVoice}
            className="rounded-full"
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
            className="rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 hover:opacity-90"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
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