import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Home, Send, Sparkles } from "lucide-react";
import { journeySessionService, SessionMessage } from "@/services/journeySessionService";
import { dailyExercisePipelineService, PipelineStep } from "@/services/dailyExercisePipelineService";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { pipelineRunner } from "@/services/pipelineRunner";
import { Card, CardContent } from "@/components/ui/card";
import { StepRenderer } from "@/components/daily-program/StepRenderer";

type JourneySession = import("@/integrations/supabase/types").Database["public"]["Tables"]["user_journey_sessions"]["Row"] & {
  total_steps: number;
};

export default function PipelineSessionPage() {
  const router = useRouter();
  const { sessionId } = router.query;
  const { user, profile, loading: authLoading } = useUniversalAuth();
  
  const [session, setSession] = useState<JourneySession | null>(null);
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const pipelineInfo = pipelineRunner.getPipelineInfo("DailyExercise");

  useEffect(() => {
    if (sessionId && typeof sessionId === 'string') {
      loadSession(sessionId);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [sessionId, user?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadSession = async (id: string) => {
    try {
      setLoading(true);
      const sessionData = await journeySessionService.getSession(id);
      
      if (!sessionData || sessionData.user_id !== user?.id) {
        console.warn("Session not found or doesn't belong to user.");
        router.push("/");
        return;
      }

      setSession(sessionData as JourneySession);
      setMessages((sessionData.messages as unknown as SessionMessage[]) || []);

      if (sessionData.completed_at) {
        router.push(`/daily-program/session/${id}/complete`);
      }
    } catch (error) {
      console.error("Error loading session:", error);
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleUserInput = async () => {
    if (!userInput.trim() || !session || processing) return;

    try {
      setProcessing(true);
      setUserInput("");

      const pipelineResult = await pipelineRunner.processStep(
        "DailyExercise",
        session.id,
        userInput
      );

      if (pipelineResult.completed) {
        router.push(`/daily-program/session/${session.id}/complete`);
      } else {
        // Reload session to get all new messages
        await loadSession(session.id);
      }
    } catch (error) {
      console.error("Error processing step:", error);
      // You might want to show a toast notification here
    } finally {
      setProcessing(false);
    }
  };

  const getCurrentStep = (): PipelineStep | null => {
    if (!session || !pipelineInfo) return null;
    const currentStepIndex = (session as any).current_step || 0;
    if (currentStepIndex >= pipelineInfo.steps.length) return null;
    return pipelineInfo.steps[currentStepIndex];
  };

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary/20 border-t-primary mx-auto"></div>
              <Sparkles className="h-6 w-6 text-primary absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>
            <p className="text-muted-foreground animate-pulse">Loading your practice...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!session) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <p className="text-lg font-semibold">Session not found.</p>
            <p className="text-muted-foreground">The session may have been completed or is invalid.</p>
            <Button onClick={() => router.push("/")}><Home className="h-4 w-4 mr-2" />Return Home</Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const currentStep = getCurrentStep();
  const progress = session.total_steps ? (((session as any).current_step / session.total_steps) * 100) : 0;
  
  return (
    <AppLayout>
      <div className="container max-w-3xl mx-auto px-4 py-8 flex flex-col h-[calc(100vh-80px)]">
        <header className="space-y-4 mb-6">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => router.push("/")}>
              <Home className="h-4 w-4 mr-2" />
              Exit Journey
            </Button>
            <Badge variant="secondary">
              Step {((session as any).current_step || 0) + 1} of {session.total_steps}
            </Badge>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">{session.journey_title}</h1>
            <Progress value={progress} className="h-2" />
          </div>
        </header>

        <main className="flex-grow overflow-y-auto pr-4 -mr-4 space-y-6">
          {messages.map((msg, index) => (
            <div key={index} className={`flex items-start gap-4 ${msg.role === 'user' ? 'justify-end' : ''}`}>
              {msg.role === 'assistant' && (
                <Avatar className="h-9 w-9 border-2 border-primary/50">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-brand-gradient text-white">
                    <Sparkles className="h-5 w-5" />
                  </AvatarFallback>
                </Avatar>
              )}
              <div className={`max-w-[80%] rounded-xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted'
              }`}>
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
              {msg.role === 'user' && (
                <Avatar className="h-9 w-9">
                  <AvatarImage src={profile?.avatar_url || ''} />
                  <AvatarFallback>
                    {profile?.full_name?.charAt(0) || user?.email?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </main>
        
        {currentStep && (
          <footer className="pt-6 border-t">
            {currentStep.type === 'user_input' && (
              <div className="relative">
                <Textarea
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder={currentStep.prompt || "Type your response..."}
                  className="pr-12 resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleUserInput();
                    }
                  }}
                  disabled={processing}
                />
                <Button
                  size="icon"
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  onClick={handleUserInput}
                  disabled={!userInput.trim() || processing}
                >
                  {processing ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            )}
            {currentStep.type !== 'user_input' && !processing && (
              <div className="text-center">
                 <Button onClick={() => handleUserInput()} disabled={processing}>
                  {processing ? "Processing..." : "Continue"}
                </Button>
              </div>
            )}
          </footer>
        )}
      </div>
    </AppLayout>
  );
}