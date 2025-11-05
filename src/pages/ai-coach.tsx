import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { X, Send, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

const quickActions = [
  "Help me master my mindset and overcome limiting thoughts.",
  "How can I increase my energy and vitality?",
  "Guide me through emotional healing and balance.",
  "What beliefs are holding me back from abundance?",
  "How do I raise my vibration for manifestation?",
  "Help me manifest my goals and desires."
];

export default function AICoachPage() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [input, setInput] = useState("");
  const [showChat, setShowChat] = useState(false);
  const router = useRouter();

  const firstName = profile?.full_name?.split(" ")[0] || "Friend";

  const handleSendMessage = (message?: string) => {
    const messageToSend = message || input;
    if (!messageToSend.trim()) return;

    setShowChat(true);
    setMessages([...messages, { role: "user", content: messageToSend }]);
    setInput("");

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I understand your request. This is where the Noem.ai integration will provide personalized coaching responses based on your current program, progress, and goals. The AI will have full context of your journey to provide meaningful guidance."
        }
      ]);
    }, 1000);
  };

  const handleQuickAction = (action: string) => {
    handleSendMessage(action);
  };

  if (showChat) {
    return (
      <AppLayout hideTopMenu>
        <div className="h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] flex flex-col bg-background">
          {/* Header with close button */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-brand-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">TWL AI Coach</h2>
                <p className="text-xs text-muted-foreground">Always here to help</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowChat(false)}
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
                      <span className="text-xs font-semibold">TWL AI</span>
                    </div>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Input area */}
          <div className="border-t p-4 bg-background">
            <div className="flex gap-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Ask TWL AI..."
                className="flex-1 h-12 bg-muted/50 border-muted"
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!input.trim()}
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
            <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">
              I'm here to guide you through the 6 Pillars of Wealth & Fulfillment. Which area would you like to explore today?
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
                className="h-14 text-base bg-muted/50 border-muted pr-12"
              />
              {input.trim() && (
                <Button
                  onClick={() => handleSendMessage()}
                  size="icon"
                  className="absolute right-2 top-2 h-10 w-10 rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90"
                >
                  <Send className="w-5 h-5 text-white" />
                </Button>
              )}
            </div>
          </div>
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
