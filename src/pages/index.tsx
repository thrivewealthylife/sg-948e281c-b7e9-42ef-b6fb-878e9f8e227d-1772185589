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
      
      const [availablePipelines, sessions, stats] = await Promise.all([
        pipelineFlowService.listPipelines(),
        pipelineFlowService.getActiveSessions(user.id),
        pipelineFlowService.getTodayStats(user.id)
      ]);
      
      setPipelines(availablePipelines);
      const validSessions = sessions.filter(isPipelineSessionWithPipeline);
      setActiveSessions(validSessions);
      setTodayStats(stats);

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
        cta: "Continue Session"
      };
    }

    if (hasCompletedToday) {
      return {
        primary: `You crushed it today! Completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'}, ${todayStats.totalMinutes} minutes invested.`,
        secondary: "Ready for more transformation work, or shall we celebrate your wins?",
        cta: "Explore More"
      };
    }

    if (hour >= 5 && hour < 12) {
      const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      return {
        primary: `It's ${time} — Perfect time to align your energy for the day ahead.`,
        secondary: hasStreak ? `Ready to start your Morning Routine? You're on a ${todayStats.streak}-day streak` : "Ready to start your Morning Routine?",
        cta: "Start Morning Routine"
      };
    }

    if (hour >= 12 && hour < 18) {
      return {
        primary: "Midday energy dip? Time to recharge and refocus.",
        secondary: hasStreak ? `Keep your ${todayStats.streak}-day streak alive with a quick reset` : "A 5-minute reset can transform your afternoon.",
        cta: "Quick 5-Min Reset"
      };
    }

    if (hour >= 18 && hour < 22) {
      return {
        primary: "Time to transition from doing to being.",
        secondary: hasStreak ? `End your day strong and maintain that ${todayStats.streak}-day streak` : "An evening practice helps you release and restore.",
        cta: "Evening Reflection"
      };
    }

    return {
      primary: "Rest is part of the transformation.",
      secondary: "Perhaps a gentle reflection before sleep?",
      cta: "Quick Reflection"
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
      <div className="container max-w-7xl mx-auto px-4 py-6 space-y-8">
        {/* Enhanced Hero Section */}
        <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${getTimeBasedGradient()} border border-purple-200/50 dark:border-purple-800/50 shadow-xl`}>
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgxNDcsMTk3LDI1MywwLjEpIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-30"></div>
          
          <div className="relative px-6 py-12 md:px-12 md:py-16 space-y-6">
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 bg-clip-text text-transparent leading-tight tracking-tight">
                {greeting.text}, {greeting.name}
              </h1>

              <div className="max-w-3xl space-y-3">
                <p className="text-lg md:text-xl font-semibold text-foreground/95 leading-relaxed">
                  {contextMessage.primary}
                </p>
                <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                  {contextMessage.secondary}
                </p>
              </div>

              {activeSessions.length === 0 && todayStats.completedSessions === 0 && (
                <div className="pt-4">
                  <Button 
                    size="lg"
                    className="bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 hover:from-purple-700 hover:via-pink-700 hover:to-orange-700 text-white px-10 py-7 text-lg font-bold shadow-2xl hover:shadow-purple-500/50 transition-all hover:scale-105 rounded-2xl"
                    onClick={() => {
                      const hour = new Date().getHours();
                      if (hour >= 5 && hour < 12) {
                        const morningPipeline = pipelines.find(p => p.type === "daily_routine");
                        if (morningPipeline) startPipeline(morningPipeline.id);
                      } else {
                        const quickReset = pipelines.find(p => p.type === "quick_reset");
                        if (quickReset) startPipeline(quickReset.id);
                      }
                    }}
                  >
                    <Play className="h-6 w-6 mr-3" />
                    {contextMessage.cta}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        <MotivationalStrip 
          completedSessions={todayStats.completedSessions}
          totalMinutes={todayStats.totalMinutes}
          streak={todayStats.streak}
          weekProgress={todayStats.weekProgress}
        />

        {/* Enhanced AI Coach Card */}
        <Card className="relative overflow-hidden border-2 border-purple-300/50 dark:border-purple-700/50 bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 dark:from-purple-950/40 dark:via-pink-950/40 dark:to-orange-950/40 shadow-2xl hover:shadow-purple-500/20 transition-all duration-500 hover:scale-[1.01] group">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-pink-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          
          <CardContent className="relative p-8">
            <div className="flex items-start gap-6">
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600 to-pink-600 rounded-3xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative h-20 w-20 rounded-3xl bg-gradient-to-br from-purple-600 via-pink-600 to-orange-600 flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-transform duration-300">
                  <MessageCircle className="h-10 w-10 text-white animate-pulse" />
                </div>
              </div>

              <div className="flex-1 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="font-black text-2xl bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                      TWL AI Coach
                    </h3>
                    <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold px-3 py-1">
                      <Sparkles className="h-3 w-3 mr-1" />
                      LIVE
                    </Badge>
                  </div>
                  
                  <p className="text-base text-foreground/80 leading-relaxed font-medium">
                    {activeSessions.length > 0 
                      ? `I see you've started a journey! Would you like to continue, or shall we explore something new together?`
                      : todayStats.completedSessions > 0
                      ? `Impressive work today! You've completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'}. Want to go deeper, or take a moment to reflect on your progress?`
                      : `${greeting.text}! I notice you haven't started your daily practice yet. Based on your energy and goals, I recommend starting with ${new Date().getHours() < 12 ? 'the Morning Transformation Routine (25 min)' : 'a Quick Reset (5 min)'} to align your day. What feels right for you?`
                    }
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  {activeSessions.length > 0 ? (
                    <>
                      <Button 
                        size="lg" 
                        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold shadow-lg"
                        onClick={() => resumeSession(activeSessions[0].id)}
                      >
                        <Play className="h-5 w-5 mr-2" />
                        Continue Session
                      </Button>
                      <Link href="/ai-coach">
                        <Button size="lg" variant="outline" className="font-bold border-2 hover:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30">
                          <MessageCircle className="h-5 w-5 mr-2" />
                          Chat with Coach
                        </Button>
                      </Link>
                    </>
                  ) : (
                    <>
                      {new Date().getHours() < 12 && pipelines.find(p => p.type === "daily_routine") && (
                        <Button 
                          size="lg" 
                          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold shadow-lg"
                          onClick={() => {
                            const morning = pipelines.find(p => p.type === "daily_routine");
                            if (morning) startPipeline(morning.id);
                          }}
                        >
                          <Play className="h-5 w-5 mr-2" />
                          Start Morning Routine
                        </Button>
                      )}
                      {pipelines.find(p => p.type === "quick_reset") && (
                        <Button 
                          size="lg" 
                          variant="outline"
                          className="font-bold border-2 hover:border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/30"
                          onClick={() => {
                            const reset = pipelines.find(p => p.type === "quick_reset");
                            if (reset) startPipeline(reset.id);
                          }}
                        >
                          <Zap className="h-5 w-5 mr-2" />
                          Quick Reset Instead
                        </Button>
                      )}
                      <Link href="/ai-coach">
                        <Button size="lg" variant="ghost" className="font-bold hover:bg-purple-50 dark:hover:bg-purple-950/30">
                          <MessageCircle className="h-5 w-5 mr-2" />
                          Chat with Coach
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Enhanced Active Sessions Card */}
        {activeSessions.length > 0 && (
          <Card className="border-2 border-orange-400/60 dark:border-orange-600/60 bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 dark:from-orange-950/40 dark:via-amber-950/40 dark:to-yellow-950/40 shadow-xl">
            <CardHeader className="space-y-3 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-600 to-amber-600 flex items-center justify-center shadow-lg">
                  <Target className="h-6 w-6 text-white animate-pulse" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-black bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                    Continue Your Journey
                  </CardTitle>
                  <CardDescription className="text-base font-medium">Pick up where you left off</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-4">
                {activeSessions.map((session) => {
                  const pipeline = session.pipeline;
                  if (!pipeline || !pipeline.steps) return null;
                  const progress = ((session.state?.completed_steps?.length || 0) / pipeline.steps.length) * 100;

                  return (
                    <div key={session.id} className="border-2 border-orange-300/50 dark:border-orange-700/50 rounded-2xl p-6 space-y-4 bg-white/80 dark:bg-black/30 hover:shadow-xl transition-all hover:scale-[1.02] group">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <h3 className="font-bold text-xl flex items-center gap-3">
                            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-orange-600 to-amber-600 flex items-center justify-center">
                              {getPipelineIcon(pipeline.type)}
                            </div>
                            {pipeline.name}
                          </h3>
                          <p className="text-base text-muted-foreground font-medium">
                            {(session.state?.completed_steps?.length || 0)} of {pipeline.steps.length} steps completed • {Math.round(progress)}% done
                          </p>
                        </div>
                        <Button 
                          onClick={() => resumeSession(session.id)} 
                          size="lg"
                          className="bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold shadow-lg group-hover:shadow-orange-500/50"
                        >
                          <Play className="h-5 w-5 mr-2" />
                          Continue
                        </Button>
                      </div>
                      <div className="relative h-3 bg-orange-100 dark:bg-orange-950/50 rounded-full overflow-hidden">
                        <div 
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 rounded-full transition-all duration-700 shadow-lg"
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

        {/* Enhanced Recommended Programs Section */}
        <div className="pb-8">
          <div className="flex items-center justify-between mb-8">
            <div className="space-y-2">
              <h2 className="text-3xl font-black bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 bg-clip-text text-transparent">
                Recommended For You
              </h2>
              <p className="text-lg text-muted-foreground font-medium">
                Practices selected based on your time, energy, and transformation goals
              </p>
            </div>
            <Link href="/ai-coach">
              <Button 
                variant="outline" 
                size="lg"
                className="font-bold border-2 hover:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-all"
              >
                <MessageCircle className="h-5 w-5 mr-2" />
                Get Personalized Guidance
              </Button>
            </Link>
          </div>

          <Tabs defaultValue="recommended" className="space-y-8">
            <TabsList className="grid w-full max-w-3xl mx-auto grid-cols-4 h-14 bg-gradient-to-r from-purple-100/80 via-pink-100/80 to-orange-100/80 dark:from-purple-950/40 dark:via-pink-950/40 dark:to-orange-950/40 p-1.5 rounded-2xl border-2 border-purple-200/50 dark:border-purple-800/50">
              <TabsTrigger 
                value="recommended" 
                className="font-bold text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl transition-all"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                For You
              </TabsTrigger>
              <TabsTrigger 
                value="daily_routine"
                className="font-bold text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl transition-all"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Morning
              </TabsTrigger>
              <TabsTrigger 
                value="transformation"
                className="font-bold text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl transition-all"
              >
                <Brain className="h-4 w-4 mr-2" />
                Deep Work
              </TabsTrigger>
              <TabsTrigger 
                value="quick_reset"
                className="font-bold text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl transition-all"
              >
                <Zap className="h-4 w-4 mr-2" />
                Quick
              </TabsTrigger>
            </TabsList>

            <TabsContent value="recommended" className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {(() => {
                const hour = new Date().getHours();
                const recommended = hour < 12 
                  ? pipelines.find(p => p.type === "daily_routine")
                  : pipelines.find(p => p.type === "quick_reset") || pipelines[0];
                
                if (!recommended) return null;

                return (
                  <Card className="relative overflow-hidden border-2 border-purple-400/60 dark:border-purple-600/60 bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 dark:from-purple-950/40 dark:via-pink-950/40 dark:to-orange-950/40 shadow-2xl hover:shadow-purple-500/30 transition-all duration-500 hover:scale-[1.01] group">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-pink-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    
                    <CardHeader className="relative space-y-4 pb-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-3 flex-1">
                          <Badge className="bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 text-white font-bold text-sm px-4 py-1.5 shadow-lg">
                            <Sparkles className="h-4 w-4 mr-2" />
                            Perfect for {hour < 12 ? 'your morning' : 'right now'}
                          </Badge>
                          
                          <div className="flex items-center gap-4">
                            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-purple-600 via-pink-600 to-orange-600 flex items-center justify-center shadow-xl transform group-hover:scale-110 transition-transform duration-300">
                              {getPipelineIcon(recommended.type)}
                            </div>
                            <div className="flex-1">
                              <CardTitle className="text-3xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                                {recommended.name}
                              </CardTitle>
                              <p className="text-sm text-muted-foreground font-medium mt-1">
                                {recommended.estimated_duration_minutes} minutes • {recommended.steps.length} steps
                              </p>
                            </div>
                          </div>
                          
                          <CardDescription className="text-base leading-relaxed font-medium">
                            {recommended.description}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="relative pt-0">
                      <Button 
                        onClick={() => startPipeline(recommended.id)}
                        size="lg"
                        className="w-full bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 hover:from-purple-700 hover:via-pink-700 hover:to-orange-700 text-white text-lg font-bold py-7 shadow-2xl hover:shadow-purple-500/50 transition-all hover:scale-105 rounded-xl"
                      >
                        <Play className="h-6 w-6 mr-3" />
                        Start This Practice Now
                      </Button>
                    </CardContent>
                  </Card>
                );
              })()}

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-1 flex-1 bg-gradient-to-r from-transparent via-purple-300/50 to-transparent dark:via-purple-700/50 rounded-full"></div>
                  <h3 className="font-bold text-xl text-muted-foreground flex items-center gap-2">
                    <ChevronRight className="h-5 w-5" />
                    More Transformative Practices
                  </h3>
                  <div className="h-1 flex-1 bg-gradient-to-r from-transparent via-purple-300/50 to-transparent dark:via-purple-700/50 rounded-full"></div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

            <TabsContent value="daily_routine" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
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

            <TabsContent value="transformation" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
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

            <TabsContent value="quick_reset" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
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
