
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Home,
  Sparkles,
  Brain,
  Heart,
  MessageCircle,
  Play,
  Pause
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { Pipeline, PipelineSession, PipelineStep } from "@/services/pipelineFlowService";
import { ImmersiveMediaPlayer } from "@/components/ImmersiveMediaPlayer";

export default function PipelineSessionPage() {
  const router = useRouter();
  const { sessionId } = router.query;
  const { user, isLoading: authLoading } = useUniversalAuth();
  
  const [session, setSession] = useState<PipelineSession | null>(null);
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [currentStep, setCurrentStep] = useState<PipelineStep | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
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
    if (!sessionId || !user?.id) return;

    try {
      setLoading(true);
      const sessionData = await pipelineFlowService.getSession(sessionId as string);
      
      if (!sessionData) {
        router.push("/daily-program");
        return;
      }

      setSession(sessionData);

      const pipelineData = await pipelineFlowService.getPipeline(sessionData.pipeline_id);
      setPipeline(pipelineData);

      const nextStepIndex = sessionData.completed_steps.length;
      if (nextStepIndex < pipelineData.steps.length) {
        setCurrentStep(pipelineData.steps[nextStepIndex]);
        setStepIndex(nextStepIndex);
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

      if (currentStep.type === "ai_insight") {
        const response = await pipelineFlowService.getAIInsight(
          user.id,
          session.id,
          currentStep,
          userInput
        );
        setAiResponse(response);
        stepData.ai_response = response;
        stepData.user_input = userInput;
      }

      const updatedSession = await pipelineFlowService.completeStep(
        session.id,
        currentStep.id,
        stepData
      );

      setSession(updatedSession);

      if (updatedSession.status === "completed") {
        router.push(`/daily-program/session/${session.id}/complete`);
      } else {
        const nextStepIndex = stepIndex + 1;
        if (pipeline && nextStepIndex < pipeline.steps.length) {
          setCurrentStep(pipeline.steps[nextStepIndex]);
          setStepIndex(nextStepIndex);
          setUserInput("");
          setAiResponse("");
        }
      }
    } catch (error) {
      console.error("Error completing step:", error);
    } finally {
      setProcessing(false);
    }
  };

  const renderStepContent = () => {
    if (!currentStep) return null;

    switch (currentStep.type) {
      case "meditation":
        return (
          <div className="space-y-6">
            <div className="aspect-video bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 rounded-lg flex items-center justify-center">
              <div className="text-center space-y-4">
                <Brain className="h-16 w-16 text-white mx-auto" />
                <h3 className="text-2xl font-semibold text-white">{currentStep.content?.title || "Meditation"}</h3>
                <p className="text-white/80 max-w-md">{currentStep.content?.description}</p>
                {currentStep.content?.audio_url && (
                  <ImmersiveMediaPlayer
                    src={currentStep.content.audio_url}
                    type="audio"
                    title={currentStep.content.title}
                  />
                )}
              </div>
            </div>
          </div>
        );

      case "affirmation":
        return (
          <div className="space-y-6">
            <Card className="bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/20 dark:to-purple-950/20 border-2">
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <Sparkles className="h-12 w-12 text-pink-600 mx-auto" />
                  <h3 className="text-2xl font-bold">{currentStep.content?.text}</h3>
                  <p className="text-muted-foreground">Repeat this affirmation 3 times with intention</p>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case "visualization":
        return (
          <div className="space-y-6">
            <div className="prose dark:prose-invert max-w-none">
              <p className="text-lg leading-relaxed">{currentStep.content?.script}</p>
            </div>
            {currentStep.content?.image_url && (
              <img 
                src={currentStep.content.image_url} 
                alt="Visualization guide"
                className="rounded-lg w-full"
              />
            )}
          </div>
        );

      case "reflection":
      case "journaling":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">{currentStep.content?.prompt}</h3>
              <Textarea
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Write your thoughts here..."
                className="min-h-[200px]"
              />
            </div>
          </div>
        );

      case "ai_insight":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                {currentStep.content?.question || "Share your thoughts"}
              </h3>
              <Textarea
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Type your response..."
                className="min-h-[150px]"
              />
            </div>

            {aiResponse && (
              <Card className="bg-purple-50 dark:bg-purple-950/20">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    <Brain className="h-5 w-5 text-purple-600 mt-1" />
                    <div className="space-y-2">
                      <p className="font-semibold text-purple-900 dark:text-purple-100">AI Insight</p>
                      <p className="text-sm leading-relaxed">{aiResponse}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        );

      case "breathing":
        return (
          <div className="space-y-6">
            <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20">
              <CardContent className="pt-6">
                <div className="text-center space-y-6">
                  <Heart className="h-16 w-16 text-blue-600 mx-auto animate-pulse" />
                  <h3 className="text-2xl font-semibold">{currentStep.content?.technique}</h3>
                  <p className="text-lg">{currentStep.content?.instructions}</p>
                  <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>{currentStep.content?.duration || currentStep.duration} minutes</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return (
          <div className="prose dark:prose-invert max-w-none">
            <p>{currentStep.instructions}</p>
          </div>
        );
    }
  };

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading session...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!session || !pipeline || !currentStep) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <p className="text-lg">Session not found</p>
            <Button onClick={() => router.push("/daily-program")}>
              <Home className="h-4 w-4 mr-2" />
              Return to Daily Program
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const progress = (stepIndex / pipeline.steps.length) * 100;

  return (
    <AppLayout>
      <div className="container max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost" 
              onClick={() => router.push("/daily-program")}
            >
              <Home className="h-4 w-4 mr-2" />
              Exit Program
            </Button>
            <Badge variant="secondary">
              Step {stepIndex + 1} of {pipeline.steps.length}
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold">{pipeline.name}</h1>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        {/* Current Step */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <CardTitle className="text-2xl">{currentStep.name}</CardTitle>
                <CardDescription>{currentStep.instructions}</CardDescription>
              </div>
              {currentStep.duration && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{currentStep.duration} min</span>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {renderStepContent()}

            <div className="flex justify-end pt-4">
              <Button 
                onClick={handleStepComplete}
                disabled={processing}
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-pink-600"
              >
                {processing ? (
                  <>Processing...</>
                ) : stepIndex === pipeline.steps.length - 1 ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 mr-2" />
                    Complete Program
                  </>
                ) : (
                  <>
                    Next Step
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Steps Preview */}
        {stepIndex < pipeline.steps.length - 1 && (
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-lg">Coming Next</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {pipeline.steps.slice(stepIndex + 1, stepIndex + 4).map((step, idx) => (
                  <div key={step.id} className="flex items-center gap-3 text-sm">
                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs">
                      {stepIndex + idx + 2}
                    </div>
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
