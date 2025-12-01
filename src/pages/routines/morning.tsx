
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { pipelineFlowService, Pipeline } from "@/services/pipelineFlowService";
import { useToast } from "@/hooks/use-toast";
import { Play, Clock, Sparkles, Brain, MessageSquare, Loader2, ChevronRight, CheckCircle2, Radio } from "lucide-react";
import Link from "next/link";

type RoutineMode = "ai-guided" | "pre-recorded" | "hybrid";

const defaultMorningPipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
    name: "Default Morning Routine",
    description: "A default routine for starting the day.",
    type: "daily_routine",
    estimated_duration_minutes: 25,
    is_active: true,
    created_by: "system",
    steps: [
      { id: "step1", order: 1, type: "meditation", name: "Morning Centering Meditation", instructions: "Ground yourself...", duration: 10 },
      { id: "step2", order: 2, type: "affirmation", name: "Power Affirmations", instructions: "Declare your truth...", duration: 5 },
      { id: "step3", order: 3, type: "visualization", name: "Vision Manifestation", instructions: "See your goals...", duration: 5 },
      { id: "step4", order: 4, type: "reflection", name: "Daily Intention", instructions: "Clarify your ONE priority...", duration: 5 },
    ]
};

export default function MorningRoutinePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useUniversalAuth();
  const { toast } = useToast();

  const [selectedMode, setSelectedMode] = useState<RoutineMode | null>(null);
  const [loading, setLoading] = useState(false);
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  const handleStartRoutine = async (mode: RoutineMode) => {
    if (!user) {
      toast({ title: "Please sign in to start", variant: "destructive" });
      return;
    }

    try {
      setLoading(true);
      setSelectedMode(mode);

      // Get or create the Morning Routine pipeline
      const pipelines = await pipelineFlowService.listPipelines();
      let morningPipeline = pipelines.find((p: any) => p.name.includes("Morning") || p.name.includes("Daily"));

      if (!morningPipeline) {
        // Create the default morning routine
        morningPipeline = await pipelineFlowService.createPipeline({
          ...defaultMorningPipeline,
          created_by: user.id
        });
      }

      setPipeline(morningPipeline);

      // Start a session
      const session = await pipelineFlowService.startSession(user.id, morningPipeline.id);
      
      if (!session) {
        toast({ title: "Error", description: "Failed to start routine session", variant: "destructive" });
        setLoading(false);
        return;
      }

      // Navigate to player with mode and session
      router.push(`/daily-program/session/${session.id}?mode=${mode}`);
    } catch (error) {
      console.error("[MorningRoutine] Error starting routine:", error);
      toast({ title: "Error", description: "Failed to start routine. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gradient-to-b from-purple-50 via-indigo-50 to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-indigo-600/20 to-blue-600/20 dark:from-purple-600/10 dark:via-indigo-600/10 dark:to-blue-600/10" />
          <div className="relative max-w-5xl mx-auto px-4 py-12 md:py-20">
            {/* Back Link */}
            <Link href="/pillars" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6">
              <ChevronRight className="w-4 h-4 mr-1 rotate-180" />
              Back to Pillars
            </Link>

            {/* Hero Content */}
            <div className="text-center space-y-6">
              <Badge className="mx-auto gap-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
                <Sparkles className="w-3 h-3" />
                Daily Routine
              </Badge>
              
              <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 bg-clip-text text-transparent leading-tight">
                Morning Transformation Routine
              </h1>
              
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
                Start your day with a powerful sequence of practices to align your mind, emotions, and energy.
              </p>

              <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>25 minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>4 practices</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>AI-powered</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Selection */}
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-2">Choose Your Experience</h2>
            <p className="text-muted-foreground">Select the mode that best fits your needs today</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* AI-Guided Mode */}
            <Card className="relative overflow-hidden border-2 hover:border-brand-primary/50 transition-all group cursor-pointer" onClick={() => !loading && handleStartRoutine("ai-guided")}>
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 group-hover:from-purple-500/20 group-hover:to-indigo-500/20 transition-all" />
              <CardHeader className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center mb-4">
                  <Radio className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-xl">AI-Guided Live</CardTitle>
                <CardDescription>Interactive session with real-time AI coaching</CardDescription>
              </CardHeader>
              <CardContent className="relative space-y-4">
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Real-time AI guidance and adaptation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Personalized based on your responses</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Ask questions between practices</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Adjusts to your energy and mood</span>
                  </li>
                </ul>

                <Button 
                  className="w-full gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
                  disabled={loading && selectedMode === "ai-guided"}
                >
                  {loading && selectedMode === "ai-guided" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Start AI-Guided
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Hybrid Mode (RECOMMENDED) */}
            <Card className="relative overflow-hidden border-2 border-brand-primary/50 hover:border-brand-primary transition-all group cursor-pointer" onClick={() => !loading && handleStartRoutine("hybrid")}>
              <Badge className="absolute top-4 right-4 bg-brand-primary text-white z-10">Recommended</Badge>
              <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 group-hover:from-brand-primary/20 group-hover:to-brand-secondary/20 transition-all" />
              <CardHeader className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-xl">Hybrid Experience</CardTitle>
                <CardDescription>Best of both worlds - polished content + AI coaching</CardDescription>
              </CardHeader>
              <CardContent className="relative space-y-4">
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Premium pre-recorded practices</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>AI coaching between segments</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Seamless transitions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Perfect balance of polish & personalization</span>
                  </li>
                </ul>

                <Button 
                  className="w-full gap-2 bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-primary/90 hover:to-brand-secondary/90"
                  disabled={loading && selectedMode === "hybrid"}
                >
                  {loading && selectedMode === "hybrid" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Start Hybrid
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Pre-Recorded Mode */}
            <Card className="relative overflow-hidden border-2 hover:border-brand-primary/50 transition-all group cursor-pointer" onClick={() => !loading && handleStartRoutine("pre-recorded")}>
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 group-hover:from-blue-500/20 group-hover:to-cyan-500/20 transition-all" />
              <CardHeader className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center mb-4">
                  <Play className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-xl">Pre-Recorded</CardTitle>
                <CardDescription>Polished, professional guided session</CardDescription>
              </CardHeader>
              <CardContent className="relative space-y-4">
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>High-quality recorded content</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Seamless flow from start to finish</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>Consistent timing and pacing</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand-primary flex-shrink-0" />
                    <span>No interruptions or decisions</span>
                  </li>
                </ul>

                <Button 
                  className="w-full gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
                  disabled={loading && selectedMode === "pre-recorded"}
                >
                  {loading && selectedMode === "pre-recorded" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Start Pre-Recorded
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* What's Included */}
          <div className="mt-12">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-brand-primary" />
                  What's Included in Your Morning Routine
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-purple-600 dark:text-purple-400">1</span>
                      </div>
                      <div>
                        <h4 className="font-semibold">Morning Centering Meditation</h4>
                        <p className="text-sm text-muted-foreground">10 minutes • Ground yourself and set intentions</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">2</span>
                      </div>
                      <div>
                        <h4 className="font-semibold">Power Affirmations</h4>
                        <p className="text-sm text-muted-foreground">5 minutes • Declare your truth and align with your highest self</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">3</span>
                      </div>
                      <div>
                        <h4 className="font-semibold">Vision Manifestation</h4>
                        <p className="text-sm text-muted-foreground">5 minutes • See your goals as already achieved</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-cyan-600 dark:text-cyan-400">4</span>
                      </div>
                      <div>
                        <h4 className="font-semibold">Daily Intention</h4>
                        <p className="text-sm text-muted-foreground">5 minutes • Clarify your ONE priority for today</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* CTA Section */}
          <div className="mt-12">
            <Card className="bg-gradient-to-r from-brand-primary/10 via-brand-secondary/10 to-brand-primary/10 border-brand-primary/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-lg">
                      <MessageSquare className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">Need help choosing a mode?</p>
                      <p className="text-xs text-muted-foreground">
                        Ask TWL AI which experience is best for you today
                      </p>
                    </div>
                  </div>
                  <Link href="/ai-coach">
                    <Button variant="outline" className="gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Ask TWL AI
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
