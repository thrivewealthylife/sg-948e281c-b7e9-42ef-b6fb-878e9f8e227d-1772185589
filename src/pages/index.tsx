import { useState, useEffect, lazy, Suspense } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Play, 
  Sparkles,
  Calendar,
  Target,
  Brain,
  Zap,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { PipelineSessionWithPipeline } from "@/services/pipelineFlowService";
import { PipelineCard } from "@/components/daily-program/PipelineCard";
import Link from "next/link";
import { MoodSelector, type Mood } from "@/components/MoodSelector";
import { journeySessionService } from "@/services/journeySessionService";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useI18n } from "@/contexts/I18nContext";

// Lazy load heavy components that are below the fold
const MotivationalStrip = lazy(() => import("@/components/MotivationalStrip").then(m => ({ default: m.MotivationalStrip })));
const TransformationJourneysSection = lazy(() => import("@/components/TransformationJourneysSection").then(m => ({ default: m.TransformationJourneysSection })));
const SixPillarsSection = lazy(() => import("@/components/SixPillarsSection").then(m => ({ default: m.SixPillarsSection })));

// Skeleton components for loading states
function HeroSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-card border border-border shadow-lg mb-12">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgzMCw1OCw5NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>
      <div className="relative px-5 py-8 md:px-8 md:py-12 space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-6 w-96 max-w-full" />
          <Skeleton className="h-5 w-80 max-w-full" />
          <Skeleton className="h-12 w-48 mt-4" />
        </div>
      </div>
    </div>
  );
}

function SectionSkeleton() {
  return (
    <Card className="border border-border bg-card shadow-md">
      <CardHeader>
        <Skeleton className="h-6 w-48" />
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function HomePage() {
  const { user, profile, loading: authLoading } = useUniversalAuth();
  const router = useRouter();
  const { t } = useI18n();
  const [activeSessions, setActiveSessions] = useState<PipelineSessionWithPipeline[]>([]);
  const [todayStats, setTodayStats] = useState({
    completedSessions: 0,
    totalMinutes: 0,
    streak: 0,
    weekProgress: 0
  });
  const [dataLoading, setDataLoading] = useState(false);
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [api, setApi] = useState<CarouselApi>();

  // Redirect non-authenticated users immediately
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/onboarding");
    }
  }, [authLoading, user, router]);

  // Load data only after user is confirmed
  useEffect(() => {
    if (user?.id && !dataLoading) {
      loadDailyProgramData();
    }
  }, [user?.id]);

  const loadDailyProgramData = async () => {
    if (!user?.id) return;

    setDataLoading(true);
    try {
      // Load data in parallel for faster loading
      const [active, today] = await Promise.all([
        pipelineFlowService.getActiveSessions(user.id).catch(() => []),
        pipelineFlowService.getTodayStats(user.id).catch(() => ({
          sessionsCompleted: 0,
          minutesInvested: 0,
        })),
      ]);

      setActiveSessions(active);
      setTodayStats({
        completedSessions: today.sessionsCompleted,
        totalMinutes: today.minutesInvested,
        streak: 0,
        weekProgress: 0,
      });
    } catch (error) {
      console.error("Error loading daily program data:", error);
    } finally {
      setDataLoading(false);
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
      const result = await pipelineFlowService.runPipeline(journeyName, user.id);

      if (!result.success || !result.sessionId) {
        throw new Error(result.error || "Failed to start pipeline");
      }

      const journeyTitle = getJourneyTitle(journeyName);

      try {
        await journeySessionService.startJourneySession(
          user.id,
          journeyName,
          journeyTitle,
          selectedMood || undefined
        );
      } catch (logError) {
        console.warn("Failed to log journey:", logError);
      }

      router.push(`/daily-program/session/${result.sessionId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      console.error("Error starting journey:", error);
      alert(t('common.error') + `: ${errorMessage}`);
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
    
    if (hour >= 5 && hour < 12) return { text: t('home.greeting.morning'), name };
    if (hour >= 12 && hour < 18) return { text: t('home.greeting.afternoon'), name };
    if (hour >= 18 && hour < 22) return { text: t('home.greeting.evening'), name };
    return { text: t('home.greeting.morning'), name }; // Fallback
  };

  const getContextualMessage = () => {
    const hour = new Date().getHours();
    const hasActiveSession = activeSessions.length > 0;
    const hasCompletedToday = todayStats.completedSessions > 0;
    const hasStreak = todayStats.streak > 0;

    // Note: For a fully rigorous implementation, these complex logic strings should be moved to translation files.
    // For now, we'll translate the CTAs and main headers, but dynamic logic strings might need a larger refactor
    // or extensive localization keys.

    if (selectedMood === "stressed" || selectedMood === "anxious" || selectedMood === "overwhelmed") {
      return {
        primary: t('home.moodResponse.stressed.primary', "I see you're feeling tense. Let's shift that energy right now."),
        secondary: t('home.moodResponse.stressed.secondary', "An 8-minute Emotional Reset will help you feel calm and centered again."),
        cta: t('home.moodResponse.stressed.cta', "Start Emotional Reset"),
        action: () => startJourney("EmotionalReset")
      };
    }

    if (selectedMood === "tired") {
      return {
        primary: t('home.moodResponse.tired.primary', "Feeling low energy? Let's recharge your mind and body."),
        secondary: t('home.moodResponse.tired.secondary', "A quick energizing practice will help you feel refreshed and ready."),
        cta: t('home.moodResponse.tired.cta', "Recharge Now"),
        action: () => startJourney("DailyAlignment")
      };
    }

    if (selectedMood === "energized" || selectedMood === "focused") {
      return {
        primary: t('home.moodResponse.energized.primary', "You're in a powerful state! Let's channel this energy into transformation."),
        secondary: t('home.moodResponse.energized.secondary', "Your mind is sharp - perfect time for deep inner work."),
        cta: t('home.moodResponse.energized.cta', "Start Deep Practice"),
        action: () => startJourney("QuantumAlignment")
      };
    }

    if (selectedMood === "grateful" || selectedMood === "peaceful") {
      return {
        primary: t('home.moodResponse.peaceful.primary', "Beautiful energy! Let's amplify this gratitude and peace."),
        secondary: t('home.moodResponse.peaceful.secondary', "Deepening this state will create lasting transformation."),
        cta: t('home.moodResponse.peaceful.cta', "Deepen Your Peace"),
        action: () => startJourney("NightReset")
      };
    }

    if (hasActiveSession) {
      const session = activeSessions[0];
      const steps = session.pipeline.steps || [];
      const stepsLeft = steps.length - (session.state?.completed_steps?.length || 0);
      return {
        primary: t('home.contextual.activeSession.primary', "You started your transformation earlier — let's finish what you began."),
        secondary: t('home.contextual.activeSession.secondary', { count: stepsLeft }, `${stepsLeft} more steps to complete today's journey.`),
        cta: t('home.contextual.activeSession.cta', "Continue Session"),
        action: () => resumeSession(session.id)
      };
    }

    if (hasCompletedToday) {
      return {
        primary: t('home.contextual.completed.primary', { count: todayStats.completedSessions, minutes: todayStats.totalMinutes }, `You crushed it today! Completed ${todayStats.completedSessions} sessions, ${todayStats.totalMinutes} minutes invested.`),
        secondary: t('home.contextual.completed.secondary', "Ready for more transformation work, or shall we celebrate your wins?"),
        cta: t('home.contextual.completed.cta', "Explore More"),
        action: () => startJourney("MentalClarity")
      };
    }

    if (hour >= 5 && hour < 12) {
      const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      return {
        primary: t('home.contextual.morning.primary', { time }, `It's ${time} — Perfect time to align your energy for the day ahead.`),
        secondary: hasStreak 
          ? t('home.contextual.morning.streak', { count: todayStats.streak }, `Start your Morning Routine and keep your ${todayStats.streak}-day streak alive`)
          : t('home.contextual.morning.secondary', "Start your Morning Routine and set the tone for success"),
        cta: t('home.contextual.morning.cta', "Start Morning Routine"),
        action: () => startJourney("DailyAlignment")
      };
    }

    if (hour >= 12 && hour < 18) {
      return {
        primary: t('home.contextual.afternoon.primary', "Midday energy dip? Time to recharge and refocus."),
        secondary: hasStreak 
          ? t('home.contextual.afternoon.streak', { count: todayStats.streak }, `A quick reset will keep your ${todayStats.streak}-day streak alive`)
          : t('home.contextual.afternoon.secondary', "A 5-minute reset can transform your afternoon."),
        cta: t('home.contextual.afternoon.cta', "Start Quick Reset"),
        action: () => startJourney("EmotionalReset")
      };
    }

    if (hour >= 18 && hour < 22) {
      return {
        primary: t('home.contextual.evening.primary', "Time to transition from doing to being."),
        secondary: hasStreak 
          ? t('home.contextual.evening.streak', { count: todayStats.streak }, `End your day strong with an evening practice and maintain that ${todayStats.streak}-day streak`)
          : t('home.contextual.evening.secondary', "An evening practice helps you release and restore."),
        cta: t('home.contextual.evening.cta', "Start Evening Practice"),
        action: () => startJourney("NightReset")
      };
    }

    return {
      primary: t('home.contextual.night.primary', "Rest is part of the transformation."),
      secondary: t('home.contextual.night.secondary', "Perhaps a gentle reflection before sleep?"),
      cta: t('home.contextual.night.cta', "Gentle Reflection"),
      action: () => startJourney("NightReset")
    };
  };

  // Show minimal loading for auth only
  if (authLoading) {
    return (
      <AppLayout>
        <div className="container max-w-7xl mx-auto px-3 py-5 space-y-8">
          <HeroSkeleton />
          <SectionSkeleton />
        </div>
      </AppLayout>
    );
  }

  // If not authenticated, show nothing (redirect will happen)
  if (!user) {
    return null;
  }

  const greeting = getGreeting();
  const contextMessage = getContextualMessage();

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto px-3 py-5 space-y-8">
        {/* Hero Section - Always visible immediately */}
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border shadow-lg mb-12">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgzMCw1OCw5NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>
          
          <div className="relative px-5 py-8 md:px-8 md:py-12 space-y-6">
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700" suppressHydrationWarning>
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

        {/* Lazy load heavy sections below the fold */}
        <Suspense fallback={<SectionSkeleton />}>
          <MotivationalStrip 
            completedSessions={todayStats.completedSessions}
            totalMinutes={todayStats.totalMinutes}
            streak={todayStats.streak}
            weekProgress={todayStats.weekProgress}
          />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <TransformationJourneysSection onStartJourney={startJourney} />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <SixPillarsSection />
        </Suspense>

        {/* Active Sessions - Only show when loaded */}
        {!dataLoading && activeSessions.length > 0 && (
          <Card className="border border-border bg-card shadow-md">
            <CardHeader className="space-y-2 pb-3 px-5 pt-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shadow-md">
                  <Target className="h-5 w-5 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold text-foreground">
                    {t('home.continueJourney')}
                  </CardTitle>
                  <CardDescription className="text-sm">{t('home.pickUpWhereLeft', "Pick up where you left off")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="px-5 pb-5 space-y-4">
              <Carousel setApi={setApi} className="w-full">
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
                                {(() => {
                                  // Calculate progress values
                                  const currentVal = (session as any).current_step || 0;
                                  const totalVal = pipeline.steps.length;
                                  const percentVal = Math.round(progress);
                                  
                                  // Create fallback string
                                  const fallbackStr = `${currentVal} of ${totalVal} steps • ${percentVal}% done`;
                                  
                                  // Safe translation call
                                  try {
                                    const translated = t('home.stepsProgress', { 
                                      current: currentVal, 
                                      total: totalVal, 
                                      percent: percentVal 
                                    });
                                    
                                    // Strict type check
                                    if (typeof translated === 'string') {
                                      return translated;
                                    }
                                    return fallbackStr;
                                  } catch (e) {
                                    return fallbackStr;
                                  }
                                })()}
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
                            {t('common.continue', "Continue")}
                          </Button>
                        </div>
                      </CarouselItem>
                    );
                  })}
                </CarouselContent>
              </Carousel>
              
              <div className="flex justify-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 rounded-full"
                  onClick={() => api?.scrollPrev()}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 rounded-full"
                  onClick={() => api?.scrollNext()}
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
