
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, CheckCircle2, Clock, Home } from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { Pipeline, PipelineSession, PipelineStep } from "@/services/pipelineFlowService";
import { StepRenderer } from "@/components/daily-program/StepRenderer";

export default function PipelineSessionPage() {
  const router = useRouter();
  const { sessionId } = router.query;
  const { user, loading: authLoading } = useUniversalAuth();
  
  const [session, setSession] = useState<PipelineSession | null>(null);
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [currentStep, setCurrentStep] = useState<PipelineStep | null>(null);
  const [userInput, setUserInput] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (sessionId && user?.id) {
      loadSession();
    }
  }, [sessionId, user?.id]);

  const loadSession = async () => {
    if (typeof sessionId !== 'string') return;

    try {
      setLoading(true);
      const sessionData = await pipelineFlowService.getSession(sessionId);
      
      if (!sessionData) {
        router.push("/daily-program");
        return;
      }
      setSession(sessionData);

      const pipelineData = await pipelineFlowService.getPipeline(sessionData.pipeline_id);
      setPipeline(pipelineData);

      if (pipelineData && sessionData.current_step_index < pipelineData.steps.length) {
        setCurrentStep(pipelineData.steps[sessionData.current_step_index]);
      } else if (sessionData.status === 'completed') {
        router.push(`/daily-program/session/${sessionId}/complete`);
      }

    } catch (error) {
      console.error("Error loading session:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStepComplete = async () => {
    if (!session || !currentStep || !user?.id) return;

    try {
      setProcessing(true);
      const stepData: Record<string, any> = {};
      
      if (currentStep.type === "reflection" || currentStep.type === "journaling") {
        stepData.reflection = userInput;
      }

      if (currentStep.type === "ai_insight" && userInput) {
        const response = await pipelineFlowService.getAIInsight(user.id, session.id, currentStep, userInput);
        setAiResponse(response);
        stepData.ai_response = response;
        stepData.user_input = userInput;
      }

      const updatedSession = await pipelineFlowService.completeStep(session.id, currentStep.id, stepData);
      setSession(updatedSession);

      if (updatedSession.status === "completed") {
        router.push(`/daily-program/session/${session.id}/complete`);
      } else {
        loadSession(); // Reload to get the next step
        setUserInput("");
        setAiResponse("");
      }
    } catch (error) {
      console.error("Error completing step:", error);
    } finally {
      setProcessing(false);
    }
  };

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div><p className="text-muted-foreground">Loading session...</p></div>
        </div>
      </AppLayout>
    );
  }

  if (!session || !pipeline || !currentStep) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4"><p className="text-lg">Session not found or completed.</p><Button onClick={() => router.push("/daily-program")}><Home className="h-4 w-4 mr-2" />Return to Daily Program</Button></div>
        </div>
      </AppLayout>
    );
  }

  const stepIndex = session.current_step_index;
  const progress = (stepIndex / pipeline.steps.length) * 100;

  return (
    <AppLayout>
      <div className="container max-w-4xl mx-auto px-4 py-8 space-y-8">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => router.push("/daily-program")}><Home className="h-4 w-4 mr-2" />Exit Program</Button>
            <Badge variant="secondary">Step {stepIndex + 1} of {pipeline.steps.length}</Badge>
          </div>
          <div className="space-y-2"><h1 className="text-3xl font-bold">{pipeline.name}</h1><Progress value={progress} className="h-2" /></div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1"><CardTitle className="text-2xl">{currentStep.name}</CardTitle><CardDescription>{currentStep.instructions}</CardDescription></div>
              {currentStep.duration && (<div className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="h-4 w-4" /><span>{currentStep.duration} min</span></div>)}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <StepRenderer step={currentStep} userInput={userInput} onInputChange={setUserInput} aiResponse={aiResponse} />
            <div className="flex justify-end pt-4">
              <Button onClick={handleStepComplete} disabled={processing} size="lg" className="bg-gradient-to-r from-purple-600 to-pink-600">
                {processing ? ("Processing...") : stepIndex === pipeline.steps.length - 1 ? (<><CheckCircle2 className="h-5 w-5 mr-2" />Complete Program</>) : (<>Next Step<ArrowRight className="h-5 w-5 ml-2" /></>)}
              </Button>
            </div>
          </CardContent>
        </Card>

        {stepIndex < pipeline.steps.length - 1 && (
          <Card className="bg-muted/50">
            <CardHeader><CardTitle className="text-lg">Coming Next</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {pipeline.steps.slice(stepIndex + 1, stepIndex + 4).map((step, idx) => (
                  <div key={step.id} className="flex items-center gap-3 text-sm">
                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs">{stepIndex + idx + 2}</div>
                    <span>{step.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
