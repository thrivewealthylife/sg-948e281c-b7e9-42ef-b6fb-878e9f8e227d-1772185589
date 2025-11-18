import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Send, Mic, MicOff, Loader2, Sparkles, Moon, BookOpen, Stars, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { PracticeRefinementCards, type PracticeType } from "@/components/chat/PracticeRefinementCards";
import { hybridTtsService } from "@/services/hybridTtsService";

interface NoemChatWidgetProps {
  pillarId: string;
  pillarName: string;
  divId?: string;
  className?: string;
  inline?: boolean;
  defaultOpen?: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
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
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [showRefinement, setShowRefinement] = useState(false);
  const [selectedPractice, setSelectedPractice] = useState<PracticeType | null>(null);

  // Initialize TTS service
  useEffect(() => {
    hybridTtsService.initialize();
  }, []);

  // Initialize with welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const systemPrompt: ChatMessage = {
        role: "system",
        content: `You are a supportive AI life coach for the "${pillarName}" pillar of personal development. Your role is to provide guidance, encouragement, and practical advice to help users thrive in this area of their life. Be warm, empathetic, and actionable in your responses.`,
        timestamp: new Date().toISOString()
      };
      
      const welcomeMessage: ChatMessage = {
        role: "assistant",
        content: `Hi! I'm your ${pillarName} coach. How can I support you today?`,
        timestamp: new Date().toISOString()
      };
      
      setMessages([systemPrompt, welcomeMessage]);
    }
  }, [isOpen, messages.length, pillarName]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || !user) return;

    const userMessage: ChatMessage = {
      role: "user",
      content: content.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      // Prepare chat history for OpenAI (include system message)
      const chatHistory = [...messages, userMessage].map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await fetch("/api/openai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistory,
          temperature: 0.7,
          max_tokens: 1000
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to get response from AI coach");
      }

      const data = await response.json();
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: data.response || data.message || "I'm here to help! Could you tell me more?",
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("[AICoach] Error sending message:", error);
      toast({
        title: "Message Failed",
        description: error instanceof Error ? error.message : "Could not send your message. Please try again.",
        variant: "destructive"
      });
      // Remove the user message if the request failed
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

  const handleQuickAction = (practiceType: PracticeType) => {
    setSelectedPractice(practiceType);
    setShowRefinement(true);
  };

  const handleRefinementSelect = (prompt: string) => {
    sendMessage(prompt);
    setShowRefinement(false);
    setSelectedPractice(null);
  };

  const handleRefinementClose = () => {
    setShowRefinement(false);
    setSelectedPractice(null);
  };

  const toggleVoice = async () => {
    const newListeningState = !isListening;
    setIsListening(newListeningState);

    if (newListeningState) {
      // Voice chat turned ON - speak welcome message and prompt question
      const voiceWelcome = `Welcome to voice chat! I'm your ${pillarName} coach. What would you like to work on today?`;
      
      toast({
        title: "Voice Chat On",
        description: "Listening... Tap the mic again to turn off voice chat."
      });

      // Add voice welcome message to chat
      const voiceWelcomeMessage: ChatMessage = {
        role: "assistant",
        content: voiceWelcome,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, voiceWelcomeMessage]);

      // Speak the welcome message
      try {
        await hybridTtsService.speak(voiceWelcome, {
          provider: "browser",
          voiceGender: "female",
          speed: 1.0
        });
      } catch (error) {
        console.error("Error speaking welcome message:", error);
      }
    } else {
      // Voice chat turned OFF
      hybridTtsService.stop();
      toast({
        title: "Voice Chat Off",
        description: "Voice input disabled"
      });
    }
  };

  const quickActions = [
    {
      id: "meditation" as PracticeType,
      icon: <Moon className="w-5 h-5" />,
      label: "Meditation"
    },
    {
      id: "affirmation" as PracticeType,
      icon: <BookOpen className="w-5 h-5" />,
      label: "Affirmation"
    },
    {
      id: "visualization" as PracticeType,
      icon: <Stars className="w-5 h-5" />,
      label: "Visualization"
    },
    {
      id: "gratitude" as PracticeType,
      icon: <Heart className="w-5 h-5" />,
      label: "Gratitude"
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
          {messages
            .filter(msg => msg.role !== "system")
            .map((msg, idx) => (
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
              onClick={() => handleQuickAction(action.id)}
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

      {/* Practice Refinement Overlay */}
      {showRefinement && selectedPractice && (
        <PracticeRefinementCards
          practiceType={selectedPractice}
          onSelect={handleRefinementSelect}
          onClose={handleRefinementClose}
        />
      )}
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