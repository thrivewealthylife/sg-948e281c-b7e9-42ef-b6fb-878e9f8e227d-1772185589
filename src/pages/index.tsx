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
  ChevronRight
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { Pipeline } from "@/services/pipelineFlowService";
import { PipelineCard } from "@/components/daily-program/PipelineCard";
import { MotivationalStrip } from "@/components/MotivationalStrip";
import { TransformationJourneysSection } from "@/components/TransformationJourneysSection";
import { SixPillarsSection } from "@/components/SixPillarsSection";
import Link from "next/link";

interface PipelineSessionWithPipeline extends Omit<any, 'pipelines'> {
  pipeline: Pipeline;
}

function isPipelineSessionWithPipeline(session: any): session is PipelineSessionWithPipeline {
    return session && typeof session === 'object' && 'pipeline' in session && session.pipeline !== null;
}

export default function HomePage() {
  const { user, profile, loading: authLoading } = useUniversalAuth();
  const router = useRouter();
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [activeSessions, setActiveSessions] = useState<PipelineSessionWithPipeline[]>([]);
  const [todayStats, setTodayStats] = useState({
    completedSessions: 0,
    totalMinutes: 0,
    streak: 0,
    weekProgress: 0
  });
  const [loading, setLoading] = useState(true);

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
      
      const [availablePipelines, sessions, stats, completionStats] = await Promise.all([
        pipelineFlowService.listPipelines(),
        pipelineFlowService.getActiveSessions(user.id),
        pipelineFlowService.getTodayStats(user.id),
        pipelineFlowService.getCompletionStats(user.id)
      ]);
      
      setPipelines(availablePipelines);
      const validSessions = sessions.filter(isPipelineSessionWithPipeline);
      setActiveSessions(validSessions);
      setTodayStats({
        completedSessions: stats.sessionsCompleted,
        totalMinutes: stats.minutesInvested,
        streak: completionStats.streak,
        weekProgress: todayStats.weekProgress, // Preserve existing or default
      });

    } catch (error) {
      console.error("Error loading daily program data:", error);
    } finally {
      setLoading(false);
    }
  };

  const startPipeline = async (pipelineId: string) => {
    if (!user?.id) return;
    try {
      const session = await pipelineFlowService.startSession(user.id, pipelineId);
      router.push(`/daily-program/session/${session.id}`);
    } catch (error) {
      console.error("Error starting pipeline:", error);
    }
  };

  const resumeSession = (sessionId: string) => {
    router.push(`/daily-program/session/${sessionId}`);
  };

  const getPipelineIcon = (type: string) => {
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
    const name = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
    
    if (hour >= 5 && hour < 12) return { text: 'Good Morning', name };
    if (hour >= 12 && hour < 18) return { text: 'Good Afternoon', name };
    if (hour >= 18 && hour < 22) return { text: 'Good Evening', name };
    return { text: 'Still up', name };
  };

  const getContextualMessage = () => {
    const hour = new Date().getHours();
    const hasActiveSession = activeSessions.length > 0;
    const hasCompletedToday = todayStats.completedSessions > 0;
    const hasStreak = todayStats.streak > 0;

    if (hasActiveSession) {
      const session = activeSessions[0];
      const stepsLeft = session.pipeline.steps.length - (session.state?.completed_steps?.length || 0);
      return {
        primary: "You started your transformation earlier — let's finish what you began.",
        secondary: `${stepsLeft} more ${stepsLeft === 1 ? 'step' : 'steps'} to complete today's journey.`,
        cta: "Continue Session",
        action: () => resumeSession(session.id)
      };
    }

    if (hasCompletedToday) {
      return {
        primary: `You crushed it today! Completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'}, ${todayStats.totalMinutes} minutes invested.`,
        secondary: "Ready for more transformation work, or shall we celebrate your wins?",
        cta: "Explore More",
        action: () => {
          const quickPipeline = pipelines.find(p => p.type === "quick_reset") || pipelines[0];
          if (quickPipeline) startPipeline(quickPipeline.id);
        }
      };
    }

    if (hour >= 5 && hour < 12) {
      const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      return {
        primary: `It's ${time} — Perfect time to align your energy for the day ahead.`,
        secondary: hasStreak ? `Start your Morning Routine and keep your ${todayStats.streak}-day streak alive` : "Start your Morning Routine and set the tone for success",
        cta: "Start Morning Routine",
        action: () => {
          const morningPipeline = pipelines.find(p => p.type === "daily_routine" && p.name.toLowerCase().includes("morning"));
          if (morningPipeline) {
            startPipeline(morningPipeline.id);
          } else {
            const fallback = pipelines.find(p => p.type === "daily_routine") || pipelines[0];
            if (fallback) startPipeline(fallback.id);
          }
        }
      };
    }

    if (hour >= 12 && hour < 18) {
      return {
        primary: "Midday energy dip? Time to recharge and refocus.",
        secondary: hasStreak ? `A quick reset will keep your ${todayStats.streak}-day streak alive` : "A 5-minute reset can transform your afternoon.",
        cta: "Start Quick Reset",
        action: () => {
          const quickPipeline = pipelines.find(p => p.type === "quick_reset") || 
                               pipelines.find(p => p.name.toLowerCase().includes("breathing")) ||
                               pipelines.find(p => p.name.toLowerCase().includes("innercise"));
          if (quickPipeline) {
            startPipeline(quickPipeline.id);
          } else {
            const fallback = pipelines[0];
            if (fallback) startPipeline(fallback.id);
          }
        }
      };
    }

    if (hour >= 18 && hour < 22) {
      return {
        primary: "Time to transition from doing to being.",
        secondary: hasStreak ? `End your day strong with an evening practice and maintain that ${todayStats.streak}-day streak` : "An evening practice helps you release and restore.",
        cta: "Start Evening Practice",
        action: () => {
          const eveningPipeline = pipelines.find(p => 
            p.name.toLowerCase().includes("evening") || 
            p.name.toLowerCase().includes("reflection") ||
            p.name.toLowerCase().includes("visualization")
          ) || pipelines.find(p => p.type === "transformation");
          if (eveningPipeline) {
            startPipeline(eveningPipeline.id);
          } else {
            const fallback = pipelines[0];
            if (fallback) startPipeline(fallback.id);
          }
        }
      };
    }

    return {
      primary: "Rest is part of the transformation.",
      secondary: "Perhaps a gentle reflection before sleep?",
      cta: "Gentle Reflection",
      action: () => {
        const gentlePipeline = pipelines.find(p => 
          p.name.toLowerCase().includes("gentle") || 
          p.name.toLowerCase().includes("gratitude") ||
          p.name.toLowerCase().includes("meditation")
        ) || pipelines.find(p => p.type === "meditation");
        if (gentlePipeline) {
          startPipeline(gentlePipeline.id);
        } else {
          const fallback = pipelines[0];
          if (fallback) startPipeline(fallback.id);
        }
      }
    };
  };

  const getTimeBasedGradient = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "from-amber-50/50 via-orange-50/30 to-yellow-50/50 dark:from-amber-950/20 dark:via-orange-950/10 dark:to-yellow-950/20";
    if (hour >= 12 && hour < 18) return "from-sky-50/50 via-blue-50/30 to-cyan-50/50 dark:from-sky-950/20 dark:via-blue-950/10 dark:to-cyan-950/20";
    if (hour >= 18 && hour < 22) return "from-purple-50/50 via-violet-50/30 to-indigo-50/50 dark:from-purple-950/20 dark:via-violet-950/10 dark:to-indigo-950/20";
    return "from-indigo-50/50 via-blue-50/30 to-purple-50/50 dark:from-indigo-950/20 dark:via-blue-950/10 dark:to-purple-950/20";
  };

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-200 border-t-purple-600 mx-auto"></div>
              <Sparkles className="h-6 w-6 text-purple-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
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
      <div className="container max-w-7xl mx-auto px-3 py-5 space-y-5">
        {/* Refined Hero Section - Tighter, More Elegant */}
        <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${getTimeBasedGradient()} border border-purple-200/30 dark:border-purple-800/30 shadow-lg`}>
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgxNDcsMTk3LDI1MywwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>
          
          <div className="relative px-5 py-8 md:px-8 md:py-12 space-y-4">
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-black bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 bg-clip-text text-transparent leading-tight">
                {greeting.text}, {greeting.name}
              </h1>

              <div className="max-w-2xl space-y-2">
                <p className="text-base md:text-lg font-semibold text-foreground/90 leading-snug">
                  {contextMessage.primary}
                </p>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  {contextMessage.secondary}
                </p>
              </div>

              {activeSessions.length === 0 && todayStats.completedSessions === 0 && (
                <div className="pt-3">
                  <Button 
                    size="lg"
                    className="bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 hover:from-purple-700 hover:via-pink-700 hover:to-orange-700 text-white px-8 py-6 text-base font-bold shadow-xl hover:shadow-purple-500/40 transition-all hover:scale-105 rounded-xl"
                    onClick={contextMessage.action}
                  >
                    <Play className="h-5 w-5 mr-2" />
                    {contextMessage.cta}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Motivational Strip - Keep as is */}
        <MotivationalStrip 
          completedSessions={todayStats.completedSessions}
          totalMinutes={todayStats.totalMinutes}
          streak={todayStats.streak}
          weekProgress={todayStats.weekProgress}
        />

        {/* Transformation Journeys Section - NEW PREMIUM FEATURE */}
        <TransformationJourneysSection onStartJourney={startPipeline} />

        {/* 6 Pillars Section - Core TWL Framework */}
        <SixPillarsSection />

        {/* Active Sessions - Refined Design */}
        {activeSessions.length > 0 && (
          <Card className="border border-orange-300/40 dark:border-orange-600/40 bg-gradient-to-br from-orange-50/50 via-amber-50/30 to-yellow-50/50 dark:from-orange-950/20 dark:via-amber-950/10 dark:to-yellow-950/20 shadow-md">
            <CardHeader className="space-y-2 pb-3 px-5 pt-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-600 to-amber-600 flex items-center justify-center shadow-md">
                  <Target className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                    Continue Your Journey
                  </CardTitle>
                  <CardDescription className="text-sm">Pick up where you left off</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="px-5 pb-5">
              <div className="space-y-3">
                {activeSessions.map((session) => {
                  const pipeline = session.pipeline;
                  if (!pipeline || !pipeline.steps) return null;
                  const progress = ((session.state?.completed_steps?.length || 0) / pipeline.steps.length) * 100;

                  return (
                    <div key={session.id} className="border border-orange-200/50 dark:border-orange-700/50 rounded-xl p-4 space-y-3 bg-white/60 dark:bg-black/20 hover:shadow-lg transition-all hover:scale-[1.01] group">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 flex-1">
                          <h3 className="font-bold text-lg flex items-center gap-2">
                            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-orange-600 to-amber-600 flex items-center justify-center flex-shrink-0">
                              {getPipelineIcon(pipeline.type)}
                            </div>
                            {pipeline.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {(session.state?.completed_steps?.length || 0)} of {pipeline.steps.length} steps • {Math.round(progress)}% done
                          </p>
                        </div>
                        <Button 
                          onClick={() => resumeSession(session.id)}
                          className="bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold shadow-md group-hover:shadow-orange-500/40"
                        >
                          <Play className="h-4 w-4 mr-1.5" />
                          Continue
                        </Button>
                      </div>
                      <div className="relative h-2 bg-orange-100 dark:bg-orange-950/50 rounded-full overflow-hidden">
                        <div 
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 rounded-full transition-all duration-700"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recommended Programs - Tighter, More Elegant */}
        <div className="pb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="space-y-1">
              <h2 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 bg-clip-text text-transparent">
                Recommended For You
              </h2>
              <p className="text-sm md:text-base text-muted-foreground">
                Curated practices for your time and energy
              </p>
            </div>
            <Link href="/ai-coach">
              <Button 
                variant="outline"
                className="font-semibold border hover:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-all hidden md:flex"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Ask AI Coach
              </Button>
            </Link>
          </div>

          <Tabs defaultValue="recommended" className="space-y-6">
            <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-4 h-11 bg-muted/50 p-1 rounded-xl">
              <TabsTrigger 
                value="recommended" 
                className="font-semibold text-sm data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                For You
              </TabsTrigger>
              <TabsTrigger 
                value="daily_routine"
                className="font-semibold text-sm data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all"
              >
                <Calendar className="h-3.5 w-3.5 mr-1.5" />
                Morning
              </TabsTrigger>
              <TabsTrigger 
                value="transformation"
                className="font-semibold text-sm data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all"
              >
                <Brain className="h-3.5 w-3.5 mr-1.5" />
                Deep
              </TabsTrigger>
              <TabsTrigger 
                value="quick_reset"
                className="font-semibold text-sm data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all"
              >
                <Zap className="h-3.5 w-3.5 mr-1.5" />
                Quick
              </TabsTrigger>
            </TabsList>

            <TabsContent value="recommended" className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {(() => {
                const hour = new Date().getHours();
                const recommended = hour < 12 
                  ? pipelines.find(p => p.type === "daily_routine")
                  : pipelines.find(p => p.type === "quick_reset") || pipelines[0];
                
                if (!recommended) return null;

                return (
                  <Card className="relative overflow-hidden border border-purple-300/50 dark:border-purple-600/50 bg-gradient-to-br from-purple-50/40 via-pink-50/30 to-orange-50/40 dark:from-purple-950/20 dark:via-pink-950/15 dark:to-orange-950/20 shadow-lg hover:shadow-purple-500/20 transition-all duration-500 hover:scale-[1.01] group">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-pink-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    
                    <CardHeader className="relative space-y-3 pb-4 px-5 pt-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2 flex-1">
                          <Badge className="bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 text-white font-semibold text-xs px-3 py-1 shadow-md w-fit">
                            <Sparkles className="h-3 w-3 mr-1.5" />
                            Perfect for {hour < 12 ? 'your morning' : 'right now'}
                          </Badge>
                          
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-600 via-pink-600 to-orange-600 flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform duration-300">
                              {getPipelineIcon(recommended.type)}
                            </div>
                            <div className="flex-1">
                              <CardTitle className="text-2xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                                {recommended.name}
                              </CardTitle>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {recommended.estimated_duration_minutes} min • {recommended.steps.length} steps
                              </p>
                            </div>
                          </div>
                          
                          <CardDescription className="text-sm leading-relaxed">
                            {recommended.description}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="relative pt-0 px-5 pb-5">
                      <Button 
                        onClick={() => startPipeline(recommended.id)}
                        size="lg"
                        className="w-full bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 hover:from-purple-700 hover:via-pink-700 hover:to-orange-700 text-white font-bold py-6 shadow-xl hover:shadow-purple-500/40 transition-all hover:scale-[1.02] rounded-xl"
                      >
                        <Play className="h-5 w-5 mr-2" />
                        Start This Practice
                      </Button>
                    </CardContent>
                  </Card>
                );
              })()}

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-purple-300/30 to-transparent dark:via-purple-700/30"></div>
                  <h3 className="font-bold text-base text-muted-foreground flex items-center gap-1.5">
                    <ChevronRight className="h-4 w-4" />
                    More Practices
                  </h3>
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-purple-300/30 to-transparent dark:via-purple-700/30"></div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pipelines.slice(0, 6).map((pipeline, index) => (
                    <div 
                      key={pipeline.id}
                      className="animate-in fade-in slide-in-from-bottom-6 duration-700"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <PipelineCard 
                        pipeline={pipeline} 
                        onStart={() => startPipeline(pipeline.id)} 
                        icon={getPipelineIcon(pipeline.type)} 
                      />
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="daily_routine" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {pipelines.filter(p => p.type === "daily_routine").map((pipeline, index) => (
                <div 
                  key={pipeline.id}
                  className="animate-in fade-in slide-in-from-bottom-6 duration-700"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <PipelineCard 
                    pipeline={pipeline} 
                    onStart={() => startPipeline(pipeline.id)} 
                    icon={getPipelineIcon(pipeline.type)} 
                  />
                </div>
              ))}
            </TabsContent>

            <TabsContent value="transformation" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {pipelines.filter(p => p.type === "transformation").map((pipeline, index) => (
                <div 
                  key={pipeline.id}
                  className="animate-in fade-in slide-in-from-bottom-6 duration-700"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <PipelineCard 
                    pipeline={pipeline} 
                    onStart={() => startPipeline(pipeline.id)} 
                    icon={getPipelineIcon(pipeline.type)} 
                  />
                </div>
              ))}
            </TabsContent>

            <TabsContent value="quick_reset" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {pipelines.filter(p => p.type === "quick_reset").map((pipeline, index) => (
                <div 
                  key={pipeline.id}
                  className="animate-in fade-in slide-in-from-bottom-6 duration-700"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <PipelineCard 
                    pipeline={pipeline} 
                    onStart={() => startPipeline(pipeline.id)} 
                    icon={getPipelineIcon(pipeline.type)} 
                  />
                </div>
              ))}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}
