import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Bot, 
  Send, 
  Sparkles,
  Brain,
  Heart,
  Target,
  MessageCircle,
  Zap,
  X
} from "lucide-react";
import { useRouter } from "next/navigation";

const suggestedPrompts = [
  {
    icon: Brain,
    text: "Help me overcome limiting beliefs about money",
    category: "Mindset"
  },
  {
    icon: Heart,
    text: "I'm feeling anxious, guide me through a calming practice",
    category: "Emotional"
  },
  {
    icon: Target,
    text: "Create a personalized 30-day transformation plan",
    category: "Goals"
  },
  {
    icon: Sparkles,
    text: "Give me an affirmation for confidence",
    category: "Affirmations"
  }
];

export default function AICoachPage() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hi ${profile?.full_name?.split(" ")[0]}! 👋 I'm your TWL AI Coach, powered by advanced AI to support your transformation journey. How can I help you today?`
    }
  ]);
  const [input, setInput] = useState("");
  const router = useRouter();

  const handleSendMessage = (message?: string) => {
    const messageToSend = message || input;
    if (!messageToSend.trim()) return;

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

  const handlePromptClick = (prompt: string) => {
    handleSendMessage(prompt);
  };

  return (
    <AppLayout>
      <div className="h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] p-6 flex flex-col relative">
        {/* Close button in top-right corner */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4 z-10 hover:bg-muted"
          onClick={() => router.back()}
        >
          <X className="w-5 h-5" />
        </Button>

        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">TWL AI Coach</h1>
              <p className="text-sm text-muted-foreground">Your personal transformation guide</p>
            </div>
          </div>
          <Badge variant="outline" className="gap-1">
            <Zap className="w-3 h-3" />
            Powered by Noem.ai
          </Badge>
        </div>

        {messages.length === 1 && (
          <div className="mb-6">
            <p className="text-sm text-muted-foreground mb-4">Try asking:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {suggestedPrompts.map((prompt, index) => {
                const Icon = prompt.icon;
                return (
                  <Card
                    key={index}
                    className="cursor-pointer hover:shadow-md transition-all hover:border-brand-primary/50"
                    onClick={() => handlePromptClick(prompt.text)}
                  >
                    <CardContent className="p-4 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4 text-brand-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground mb-1">{prompt.text}</p>
                        <Badge variant="outline" className="text-xs">
                          {prompt.category}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        <Card className="flex-1 flex flex-col overflow-hidden">
          <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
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
                      <Bot className="w-4 h-4" />
                      <span className="text-xs font-semibold">TWL AI Coach</span>
                    </div>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
          </CardContent>

          <div className="border-t p-4">
            <div className="flex gap-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Ask your AI coach anything..."
                className="flex-1 h-12"
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!input.trim()}
                className="h-12 px-6 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              AI responses are contextual based on your program progress and goals
            </p>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
