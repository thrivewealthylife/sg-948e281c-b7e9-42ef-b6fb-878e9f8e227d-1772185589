import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Play, 
  Sparkles,
  Calendar,
  Target,
  Brain,
  Zap,
  MessageCircle,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { PipelineSessionWithPipeline } from "@/services/pipelineFlowService";
import { PipelineCard } from "@/components/daily-program/PipelineCard";
import { MotivationalStrip } from "@/components/MotivationalStrip";
import { TransformationJourneysSection } from "@/components/TransformationJourneysSection";
import { SixPillarsSection } from "@/components/SixPillarsSection";
import Link from "next/link";
import { MoodSelector, type Mood } from "@/components/MoodSelector";
import { journeySessionService } from "@/services/journeySessionService";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

export default function HomePage() {
  const { user, profile, loading: authLoading } = useUniversalAuth();
  const router = useRouter();
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [activeSessions, setActiveSessions] = useState<PipelineSessionWithPipeline[]>([]);
  const [todayStats, setTodayStats] = useState({
    completedSessions: 0,
    totalMinutes: 0,
    streak: 0,
    weekProgress: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);

  // Redirect non-authenticated users to onboarding (landing page)
  useEffect(() => {
    if (!authLoading && !user) {
      // Non-authenticated users always see onboarding as the landing page
      router.push("/onboarding");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user?.id) {
      loadDailyProgramData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user?.id, authLoading]);

  const loadDailyProgramData = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);

      const [active, today] = await Promise.all([
        pipelineFlowService.getActiveSessions(user.id),
        pipelineFlowService.getTodayStats(user.id),
      ]);

      setActiveSessions(active);
      setPipelines(active.map((s) => s.pipeline));

      setTodayStats({
        completedSessions: today.sessionsCompleted,
        totalMinutes: today.minutesInvested,
        streak: 0,
        weekProgress: 0,
      });
    } catch (error) {
      console.error("Error loading daily program data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getJourneyTitle = (journeyName: string): string => {
    switch (journeyName) {
      case "DailyAlignment":
        return "Daily Alignment";
      case "EmotionalReset":
        return "Emotional Reset";
      case "MentalClarity":
        return "Mental Clarity";
      case "WealthAlignment":
        return "Wealth Alignment";
      case "NightReset":
        return "Night Reset";
      case "QuantumAlignment":
        return "Quantum Alignment";
      default:
        return journeyName;
    }
  };

  const startJourney = async (journeyName: string) => {
    if (!user?.id) {
      alert("Please sign in to start a journey");
      router.push("/login");
      return;
    }

    try {
      console.log(`[Journey Start] Starting modern journey: ${journeyName}`);
      console.log(`[Journey Start] User ID: ${user.id}`);

      const result = await pipelineFlowService.runPipeline(journeyName, user.id);

      console.log("[Journey Start] runPipeline result:", result);

      if (!result.success || !result.sessionId) {
        throw new Error(result.error || "Failed to start pipeline - no session ID returned");
      }

      const journeyTitle = getJourneyTitle(journeyName);

      try {
        await journeySessionService.startJourneySession(
          user.id,
          journeyName,
          journeyTitle,
          selectedMood || undefined
        );
        console.log("[Journey Start] Logged journey in user_journey_sessions");
      } catch (logError) {
        console.warn("[Journey Start] Failed to log journey in user_journey_sessions:", logError);
      }

      console.log(`[Journey Start] Pipeline started successfully with session: ${result.sessionId}`);
      router.push(`/daily-program/session/${result.sessionId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      const errorStack = error instanceof Error ? error.stack : "No stack trace";
      console.error("[Journey Start] Error details:", {
        message: errorMessage,
        stack: errorStack,
        error: error
      });
      alert(`Failed to start journey: ${errorMessage}\n\nPlease check the browser console for more details.`);
    }
  };

  const resumeSession = (sessionId: string) => {
    router.push(`/daily-program/session/${sessionId}`);
  };

  const getPipelineIcon = (type: string | undefined) => {
    switch (type) {
      case "daily_routine": return <Calendar className="h-5 w-5" />;
      case "transformation": return <Sparkles className="h-5 w-5" />;
      case "meditation": return <Brain className="h-5 w-5" />;
      case "quick_reset": return <Zap className="h-5 w-5" />;
      default: return <Target className="h-5 w-5" />;
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = profile?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "there";
    
    if (hour >= 5 && hour < 12) return { text: "Good Morning", name };
    if (hour >= 12 && hour < 18) return { text: "Good Afternoon", name };
    if (hour >= 18 && hour < 22) return { text: "Good Evening", name };
    return { text: "Still up", name };
  };

  const getContextualMessage = () => {
    const hour = new Date().getHours();
    const hasActiveSession = activeSessions.length > 0;
    const hasCompletedToday = todayStats.completedSessions > 0;
    const hasStreak = todayStats.streak > 0;

    const randomMessage = (messages: Array<{primary: string; secondary: string}>) => {
      return messages[Math.floor(Math.random() * messages.length)];
    };

    if (selectedMood === "stressed" || selectedMood === "anxious" || selectedMood === "overwhelmed") {
      const messages = [
        {
          primary: "I see you're feeling tense. Let's shift that energy right now.",
          secondary: "An 8-minute Emotional Reset will help you feel calm and centered again."
        },
        {
          primary: "Feeling overwhelmed? You're about to feel so much lighter.",
          secondary: "Take 8 minutes to release that tension and find your center."
        },
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Start Emotional Reset",
        action: () => startJourney("EmotionalReset")
      };
    }

    if (selectedMood === "tired") {
      const messages = [
        {
          primary: "Feeling low energy? Let's recharge your mind and body.",
          secondary: "A quick energizing practice will help you feel refreshed and ready."
        },
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Recharge Now",
        action: () => startJourney("DailyAlignment")
      };
    }

    if (selectedMood === "energized" || selectedMood === "focused") {
      const messages = [
        {
          primary: "You're in a powerful state! Let's channel this energy into transformation.",
          secondary: "Your mind is sharp - perfect time for deep inner work."
        },
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Start Deep Practice",
        action: () => startJourney("QuantumAlignment")
      };
    }

    if (selectedMood === "grateful" || selectedMood === "peaceful") {
      const messages = [
        {
          primary: "Beautiful energy! Let's amplify this gratitude and peace.",
          secondary: "Deepening this state will create lasting transformation."
        },
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Deepen Your Peace",
        action: () => startJourney("NightReset")
      };
    }

    if (hasActiveSession) {
      const session = activeSessions[0];
      const steps = session.pipeline.steps || [];
      const stepsLeft = steps.length - (session.state?.completed_steps?.length || 0);
      return {
        primary: "You started your transformation earlier — let's finish what you began.",
        secondary: `${stepsLeft} more ${stepsLeft === 1 ? "step" : "steps"} to complete today's journey.`,
        cta: "Continue Session",
        action: () => resumeSession(session.id)
      };
    }

    if (hasCompletedToday) {
      return {
        primary: `You crushed it today! Completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? "session" : "sessions"}, ${todayStats.totalMinutes} minutes invested.`,
        secondary: "Ready for more transformation work, or shall we celebrate your wins?",
        cta: "Explore More",
        action: () => startJourney("MentalClarity")
      };
    }

    if (hour >= 5 && hour < 12) {
      const time = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      return {
        primary: `It's ${time} — Perfect time to align your energy for the day ahead.`,
        secondary: hasStreak ? `Start your Morning Routine and keep your ${todayStats.streak}-day streak alive` : "Start your Morning Routine and set the tone for success",
        cta: "Start Morning Routine",
        action: () => startJourney("DailyAlignment")
      };
    }

    if (hour >= 12 && hour < 18) {
      return {
        primary: "Midday energy dip? Time to recharge and refocus.",
        secondary: hasStreak ? `A quick reset will keep your ${todayStats.streak}-day streak alive` : "A 5-minute reset can transform your afternoon.",
        cta: "Start Quick Reset",
        action: () => startJourney("EmotionalReset")
      };
    }

    if (hour >= 18 && hour < 22) {
      return {
        primary: "Time to transition from doing to being.",
        secondary: hasStreak ? `End your day strong with an evening practice and maintain that ${todayStats.streak}-day streak` : "An evening practice helps you release and restore.",
        cta: "Start Evening Practice",
        action: () => startJourney("NightReset")
      };
    }

    return {
      primary: "Rest is part of the transformation.",
      secondary: "Perhaps a gentle reflection before sleep?",
      cta: "Gentle Reflection",
      action: () => startJourney("NightReset")
    };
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
            <p className="text-muted-foreground animate-pulse">Loading your transformation journey...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  const greeting = getGreeting();
  const contextMessage = getContextualMessage();

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto px-3 py-5 space-y-8">
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border shadow-lg mb-12">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgzMCw1OCw5NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>
          
          <div className="relative px-5 py-8 md:px-8 md:py-12 space-y-6">
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-foreground leading-tight">
                  {greeting.text}, {greeting.name}
                </h1>
                <MoodSelector 
                  selectedMood={selectedMood} 
                  onMoodChange={setSelectedMood} 
                />
              </div>

              <div className="max-w-2xl space-y-2">
                <p className="text-base md:text-lg font-semibold text-foreground leading-snug">
                  {contextMessage.primary}
                </p>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  {contextMessage.secondary}
                </p>
              </div>

              <div className="pt-3">
                <Button 
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-base font-bold shadow-xl hover:shadow-primary/40 transition-all hover:scale-105 rounded-xl"
                  onClick={contextMessage.action}
                >
                  <Play className="h-5 w-5 mr-2" />
                  {contextMessage.cta}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <MotivationalStrip 
          completedSessions={todayStats.completedSessions}
          totalMinutes={todayStats.totalMinutes}
          streak={todayStats.streak}
          weekProgress={todayStats.weekProgress}
        />

        <TransformationJourneysSection onStartJourney={startJourney} />

        <SixPillarsSection />

        {activeSessions.length > 0 && (
          <Card className="border border-border bg-card shadow-md">
            <CardHeader className="space-y-2 pb-3 px-5 pt-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shadow-md">
                  <Target className="h-5 w-5 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold text-foreground">
                    Continue Your Journey
                  </CardTitle>
                  <CardDescription className="text-sm">Pick up where you left off</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="px-5 pb-5 space-y-4">
              <Carousel className="w-full">
                <CarouselContent>
                  {activeSessions.map((session) => {
                    const pipeline = session.pipeline;
                    if (!pipeline || !pipeline.steps) return null;
                    const progress = ((session as any).current_step / pipeline.steps.length) * 100;

                    return (
                      <CarouselItem key={session.id} className="md:basis-1/2 lg:basis-1/3">
                        <div className="border border-border rounded-xl p-4 space-y-3 bg-card hover:shadow-lg transition-all hover:scale-[1.02] group h-full">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1.5 flex-1">
                              <h3 className="font-bold text-lg flex items-center gap-2">
                                <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                                  {getPipelineIcon(pipeline.type)}
                                </div>
                                <span className="text-foreground">{pipeline.name}</span>
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {(session as any).current_step || 0} of {pipeline.steps.length} steps • {Math.round(progress)}% done
                              </p>
                            </div>
                          </div>
                          <div className="relative h-2 bg-secondary/20 rounded-full overflow-hidden">
                            <div 
                              className="absolute inset-y-0 left-0 bg-primary rounded-full transition-all duration-700"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <Button 
                            onClick={() => resumeSession(session.id)}
                            variant="secondary"
                            className="w-full bg-secondary hover:bg-primary text-secondary-foreground hover:text-primary-foreground font-bold shadow-md group-hover:shadow-primary/40 transition-colors"
                          >
                            <Play className="h-4 w-4 mr-1.5" />
                            Continue
                          </Button>
                        </div>
                      </CarouselItem>
                    );
                  })}
                </CarouselContent>
                {/* Hide default side arrows */}
                <CarouselPrevious className="hidden" />
                <CarouselNext className="hidden" />
              </Carousel>
              
              {/* Custom navigation arrows below */}
              <div className="flex justify-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 rounded-full"
                  onClick={() => {
                    const carousel = document.querySelector('[data-carousel]');
                    if (carousel) {
                      const prev = carousel.querySelector('[data-carousel-prev]') as HTMLButtonElement;
                      prev?.click();
                    }
                  }}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 rounded-full"
                  onClick={() => {
                    const carousel = document.querySelector('[data-carousel]');
                    if (carousel) {
                      const next = carousel.querySelector('[data-carousel-next]') as HTMLButtonElement;
                      next?.click();
                    }
                  }}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
