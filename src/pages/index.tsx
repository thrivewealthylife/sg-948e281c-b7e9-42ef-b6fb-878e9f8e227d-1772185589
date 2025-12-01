import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Play, 
  Pause, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Sparkles,
  Calendar,
  Target,
  Flame,
  Brain,
  Zap
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { Pipeline } from "@/services/pipelineFlowService";
import { PipelineCard } from "@/components/daily-program/PipelineCard";

// A type guard to check if an object is a PipelineSession with a nested Pipeline
interface PipelineSessionWithPipeline extends Omit<any, 'pipelines'> {
  pipeline: Pipeline;
}
function isPipelineSessionWithPipeline(session: any): session is PipelineSessionWithPipeline {
    return session && typeof session === 'object' && 'pipeline' in session && session.pipeline !== null;
}

export default function HomePage() {
  const { user, loading: authLoading } = useUniversalAuth();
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

  // Dynamic greeting logic
  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = user?.email?.split('@')[0] || 'there';
    
    if (hour >= 5 && hour < 12) return { emoji: '☀️', text: 'Good Morning', name };
    if (hour >= 12 && hour < 18) return { emoji: '🌤️', text: 'Good Afternoon', name };
    if (hour >= 18 && hour < 22) return { emoji: '🌆', text: 'Good Evening', name };
    return { emoji: '🌙', text: 'Still up', name };
  };

  const getContextualMessage = () => {
    const hour = new Date().getHours();
    const hasActiveSession = activeSessions.length > 0;
    const hasCompletedToday = todayStats.completedSessions > 0;
    const hasStreak = todayStats.streak > 0;
    const dayOfWeek = new Date().getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Active session - priority message
    if (hasActiveSession) {
      const session = activeSessions[0];
      const stepsLeft = session.pipeline.steps.length - (session.state?.completed_steps?.length || 0);
      return {
        primary: "You started your transformation earlier - let's finish what you began.",
        secondary: `${stepsLeft} more ${stepsLeft === 1 ? 'step' : 'steps'} to complete today's journey.`,
        cta: "Continue"
      };
    }

    // Completed today - celebration
    if (hasCompletedToday) {
      return {
        primary: `You crushed it today! 🎉 Completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'}, ${todayStats.totalMinutes} minutes invested.`,
        secondary: "Ready for more, or shall we celebrate your wins?",
        cta: "Explore More"
      };
    }

    // Morning routine suggestion
    if (hour >= 5 && hour < 12) {
      const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      return {
        primary: `It's ${time} - Perfect time to align your energy for the day ahead.`,
        secondary: hasStreak ? `Ready to start your Morning Routine? You're on a ${todayStats.streak}-day streak! 🔥` : "Ready to start your Morning Routine?",
        cta: "Start Morning Routine"
      };
    }

    // Afternoon reset
    if (hour >= 12 && hour < 18) {
      return {
        primary: "Midday energy dip? Time to recharge and refocus.",
        secondary: hasStreak ? `Keep your ${todayStats.streak}-day streak alive with a quick reset! 🔥` : "A 5-minute reset can transform your afternoon.",
        cta: "Quick Reset"
      };
    }

    // Evening wind-down
    if (hour >= 18 && hour < 22) {
      return {
        primary: "Time to transition from doing to being.",
        secondary: hasStreak ? `End your day strong and maintain that ${todayStats.streak}-day streak! 🔥` : "An evening practice helps you release and restore.",
        cta: "Evening Practice"
      };
    }

    // Late night gentle reminder
    return {
      primary: "Rest is part of the transformation.",
      secondary: "Perhaps a gentle reflection before sleep?",
      cta: "Quick Reflection"
    };
  };

  const greeting = getGreeting();
  const contextMessage = getContextualMessage();

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading your daily program...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Dynamic Greeting Section */}
        <div className="relative py-12 md:py-16 text-center space-y-6 overflow-hidden">
          {/* Subtle background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 via-pink-50/30 to-blue-50/50 dark:from-purple-950/20 dark:via-pink-950/10 dark:to-blue-950/20 rounded-3xl" />
          
          {/* Content */}
          <div className="relative space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Greeting */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold">
              <span className="text-5xl md:text-6xl lg:text-7xl mr-3">{greeting.emoji}</span>
              <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
                {greeting.text}, {greeting.name}!
              </span>
            </h1>

            {/* Contextual Message */}
            <div className="max-w-2xl mx-auto space-y-3">
              <p className="text-lg md:text-xl text-foreground/90 font-medium leading-relaxed">
                {contextMessage.primary}
              </p>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                {contextMessage.secondary}
              </p>
            </div>

            {/* Quick CTA (optional, can be removed if too much) */}
            {activeSessions.length === 0 && todayStats.completedSessions === 0 && (
              <div className="pt-4">
                <Button 
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-6 text-lg shadow-lg hover:shadow-xl transition-all"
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
                  <Play className="h-5 w-5 mr-2" />
                  {contextMessage.cta}
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-3 bg-green-500/10 rounded-full"><CheckCircle2 className="h-6 w-6 text-green-600" /></div><div><p className="text-2xl font-bold">{todayStats.completedSessions}</p><p className="text-sm text-muted-foreground">Completed Today</p></div></div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-3 bg-blue-500/10 rounded-full"><Clock className="h-6 w-6 text-blue-600" /></div><div><p className="text-2xl font-bold">{todayStats.totalMinutes}</p><p className="text-sm text-muted-foreground">Minutes Practiced</p></div></div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-3 bg-orange-500/10 rounded-full"><Flame className="h-6 w-6 text-orange-600" /></div><div><p className="text-2xl font-bold">{todayStats.streak}</p><p className="text-sm text-muted-foreground">Day Streak</p></div></div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-3 bg-purple-500/10 rounded-full"><TrendingUp className="h-6 w-6 text-purple-600" /></div><div><p className="text-2xl font-bold">{todayStats.weekProgress}%</p><p className="text-sm text-muted-foreground">Week Progress</p></div></div></CardContent></Card>
        </div>

        {activeSessions.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Pause className="h-5 w-5 text-orange-600" />Continue Your Journey</CardTitle><CardDescription>Pick up where you left off</CardDescription></CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activeSessions.map((session) => {
                  const pipeline = session.pipeline;
                  if (!pipeline || !pipeline.steps) return null;
                  const progress = ((session.state?.completed_steps?.length || 0) / pipeline.steps.length) * 100;

                  return (
                    <div key={session.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold flex items-center gap-2">{getPipelineIcon(pipeline.type)}{pipeline.name}</h3>
                          <p className="text-sm text-muted-foreground">{(session.state?.completed_steps?.length || 0)} of {pipeline.steps.length} steps completed</p>
                        </div>
                        <Button onClick={() => resumeSession(session.id)} size="sm"><Play className="h-4 w-4 mr-2" />Continue</Button>
                      </div>
                      <Progress value={progress} className="h-2" />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-4">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="daily_routine">Morning</TabsTrigger>
            <TabsTrigger value="transformation">Deep Work</TabsTrigger>
            <TabsTrigger value="quick_reset">Quick Reset</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pipelines.map((pipeline) => (
              <PipelineCard key={pipeline.id} pipeline={pipeline} onStart={() => startPipeline(pipeline.id)} icon={getPipelineIcon(pipeline.type)} />
            ))}
          </TabsContent>
          <TabsContent value="daily_routine" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pipelines.filter(p => p.type === "daily_routine").map((pipeline) => (
              <PipelineCard key={pipeline.id} pipeline={pipeline} onStart={() => startPipeline(pipeline.id)} icon={getPipelineIcon(pipeline.type)} />
            ))}
          </TabsContent>
          <TabsContent value="transformation" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pipelines.filter(p => p.type === "transformation").map((pipeline) => (
              <PipelineCard key={pipeline.id} pipeline={pipeline} onStart={() => startPipeline(pipeline.id)} icon={getPipelineIcon(pipeline.type)} />
            ))}
          </TabsContent>
          <TabsContent value="quick_reset" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pipelines.filter(p => p.type === "quick_reset").map((pipeline) => (
              <PipelineCard key={pipeline.id} pipeline={pipeline} onStart={() => startPipeline(pipeline.id)} icon={getPipelineIcon(pipeline.type)} />
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
