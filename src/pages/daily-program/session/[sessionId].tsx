import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Home, Send, Sparkles } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { pipelineFlowService, type PipelineSession, type Pipeline } from "@/services/pipelineFlowService";

export default function PipelineSessionPage() {
  const router = useRouter();
  const { sessionId } = router.query;
  const { user, profile, loading: authLoading } = useUniversalAuth();
  
  const [session, setSession] = useState<PipelineSession | null>(null);
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [currentMessage, setCurrentMessage] = useState<string>("");
  const [hasExecutedStep, setHasExecutedStep] = useState(false);

  // Helper to resolve the current step from session + pipeline
  const getCurrentStep = (s?: PipelineSession | null, p?: Pipeline | null) => {
    const sessionRef = s ?? session;
    const pipelineRef = p ?? pipeline;
    if (!sessionRef || !pipelineRef) return null;

    const index = sessionRef.current_step_index ?? 0;
    if (!pipelineRef.steps || index < 0 || index >= pipelineRef.steps.length) {
      console.warn(
        "[SessionPage] getCurrentStep: invalid index or steps array",
        { index, stepsLength: pipelineRef.steps?.length }
      );
      return null;
    }

    return pipelineRef.steps[index];
  };

  useEffect(() => {
    if (sessionId && typeof sessionId === "string" && user?.id) {
      loadSession(sessionId);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [sessionId, user?.id, authLoading]);

  // Auto-execute ONLY the very first step when a new session starts.
  // All subsequent steps are advanced via handleUserInput.
  useEffect(() => {
    if (!session || !pipeline) return;
    if (processing) return;

    const index = session.current_step_index ?? 0;
    console.log("[SessionPage] Auto-exec effect fired", {
      index,
      hasExecutedStep,
      processing,
    });

    // Only auto-run when we're at the very beginning of the journey
    if (index === 0 && !hasExecutedStep) {
      executeCurrentStep();
    }
  }, [session?.id, session?.current_step_index, pipeline, hasExecutedStep, processing]);

  const executeCurrentStep = async () => {
    if (!session || !pipeline) return;
    if (processing || hasExecutedStep) return;

    const step = getCurrentStep();
    if (!step) {
      console.log("[SessionPage] No current step found in executeCurrentStep");
      return;
    }

    console.log(
      "[SessionPage] Auto-executing step",
      { stepId: step.id, stepName: step.name, index: session.current_step_index }
    );

    try {
      setProcessing(true);
      setHasExecutedStep(true);

      const result = await pipelineFlowService.executeStep(session.id, step.id, {});

      console.log(
        "[SessionPage] Auto step executed result",
        { nextStepId: result.nextStepId, nextIndex: result.currentStepIndex }
      );

      // Show AI message for this step
      setCurrentMessage(result.message);

      if (!result.nextStepId) {
        // Journey finished on first (or only) step
        router.push(`/daily-program/session/${session.id}/complete`);
      } else {
        // Reload session so UI reflects new step index & state
        await loadSession(session.id);
        // Allow the next step to be executed later (via user action)
        setHasExecutedStep(false);
      }
    } catch (error) {
      console.error("[SessionPage] Error auto-executing step:", error);
      const fallback =
        step.instructions ||
        step.ai_prompt ||
        `Step ${step.order}: ${step.name}`;
      setCurrentMessage(fallback);
    } finally {
      setProcessing(false);
    }
  };

  const loadSession = async (id: string) => {
    try {
      setLoading(true);

      console.log("[SessionPage] Loading session", { id });

      const sessionData = await pipelineFlowService.getSession(id);

      if (!sessionData || sessionData.user_id !== user?.id) {
        console.warn("[SessionPage] Session not found or doesn't belong to user");
        router.push("/");
        return;
      }

      console.log(
        "[SessionPage] Session loaded",
        { current_step_index: sessionData.current_step_index }
      );

      setSession(sessionData);

      if (sessionData.completed_at) {
        console.log("[SessionPage] Session already completed, redirecting");
        router.push(`/daily-program/session/${id}/complete`);
        return;
      }

      const pipelineData = await pipelineFlowService.getPipeline(
        sessionData.pipeline_id
      );
      if (!pipelineData) {
        console.error("[SessionPage] Pipeline not found for session");
        router.push("/");
        return;
      }

      console.log(
        "[SessionPage] Pipeline loaded",
        { name: pipelineData.name, stepsLength: pipelineData.steps?.length }
      );

      setPipeline(pipelineData);

      const currentStep = getCurrentStep(sessionData, pipelineData);
      if (currentStep) {
        const initialMessage =
          currentStep.instructions ||
          currentStep.ai_prompt ||
          `Step ${currentStep.order}: ${currentStep.name}`;
        setCurrentMessage(initialMessage);
      }
    } catch (error) {
      console.error("[SessionPage] Error loading session:", error);
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleUserInput = async () => {
    if (!session || !pipeline || processing) return;

    const step = getCurrentStep();
    if (!step) return;

    console.log("[SessionPage] Handling user input for step", {
      stepId: step.id,
      stepName: step.name,
      index: session.current_step_index,
    });

    try {
      setProcessing(true);

      const trimmedInput = userInput.trim();
      const needsInput =
        step.type === "journaling" ||
        step.type === "reflection" ||
        step.type === "action_planning" ||
        step.type === "gratitude";

      if (needsInput && !trimmedInput) {
        console.log("[SessionPage] Input required but not provided");
        setProcessing(false);
        return;
      }

      const context: any = {};
      if (needsInput) {
        context.entry = trimmedInput;
      } else if (trimmedInput) {
        context.focus = trimmedInput;
      }

      setUserInput("");

      // Mark that we've executed this step via user action
      setHasExecutedStep(true);

      const result = await pipelineFlowService.executeStep(
        session.id,
        step.id,
        context
      );

      console.log(
        "[SessionPage] Step completed via user input",
        { nextStepId: result.nextStepId, nextIndex: result.currentStepIndex }
      );

      setCurrentMessage(result.message);

      if (!result.nextStepId) {
        console.log("[SessionPage] Journey completed, redirecting");
        router.push(`/daily-program/session/${session.id}/complete`);
      } else {
        console.log("[SessionPage] Moving to next step, reloading session");
        await loadSession(session.id);
        // Allow the next step to run again (either auto for new session start,
        // or via user click)
        setHasExecutedStep(false);
      }
    } catch (error) {
      console.error("[SessionPage] Error processing step:", error);
      alert("Failed to process step. Please try again.");
    } finally {
      setProcessing(false);
    }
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

  if (!session || !pipeline) {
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
  const totalSteps = pipeline.steps?.length || 0;
  const progress = totalSteps ? ((session.current_step_index ?? 0) / totalSteps) * 100 : 0;

  const showInputArea =
    currentStep &&
    (currentStep.type === "journaling" ||
      currentStep.type === "reflection" ||
      currentStep.type === "action_planning" ||
      currentStep.type === "gratitude");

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
              Step {(session.current_step_index ?? 0) + 1} of {totalSteps}
            </Badge>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">{pipeline.name}</h1>
            <p className="text-sm text-muted-foreground">{pipeline.description}</p>
            <Progress value={progress} className="h-2" />
          </div>
        </header>

        <main className="flex-grow overflow-y-auto pr-4 -mr-4 space-y-6">
          {currentStep && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 border-2 border-primary/50">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-brand-gradient text-white">
                    <Sparkles className="h-5 w-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Current Step
                  </p>
                  <h2 className="text-xl font-semibold">{currentStep.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {currentStep.instructions}
                  </p>
                </div>
              </div>

              {currentMessage && (
                <div className="ml-12 mt-2 rounded-xl px-4 py-3 bg-muted">
                  <p className="text-sm whitespace-pre-wrap">{currentMessage}</p>
                </div>
              )}
            </div>
          )}
        </main>
        
        {currentStep && (
          <footer className="pt-6 border-t">
            {showInputArea && (
              <div className="relative">
                <Textarea
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="Share your reflection..."
                  className="pr-12 resize-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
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
                  disabled={processing || (!userInput.trim() && showInputArea)}
                >
                  {processing ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            )}
            {!showInputArea && (
              <div className="text-center">
                <Button onClick={handleUserInput} disabled={processing}>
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