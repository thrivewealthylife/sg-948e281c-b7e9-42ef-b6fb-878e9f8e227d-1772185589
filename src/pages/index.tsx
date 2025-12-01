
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
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Sparkles,
  Calendar,
  Target,
  Flame,
  Brain,
  Zap,
  MessageCircle,
  ChevronRight
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { Pipeline } from "@/services/pipelineFlowService";
import { PipelineCard } from "@/components/daily-program/PipelineCard";
import Link from "next/link";
import confetti from "canvas-confetti";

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
  const [celebrationShown, setCelebrationShown] = useState(false);

  useEffect(() => {
    if (user?.id) {
      loadDailyProgramData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user?.id, authLoading]);

  // Celebration effect for streaks
  useEffect(() => {
    if (!celebrationShown && todayStats.streak > 0 && todayStats.streak % 7 === 0) {
      celebrateStreak();
      setCelebrationShown(true);
    }
  }, [todayStats.streak, celebrationShown]);

  const celebrateStreak = () => {
    const duration = 2000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 25, spread: 360, ticks: 50, zIndex: 100 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      
      const particleCount = 30 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        colors: ['#9333ea', '#ec4899', '#3b82f6']
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        colors: ['#9333ea', '#ec4899', '#3b82f6']
      });
    }, 250);
  };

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
        primary: `You crushed it today! 🎉 Completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'}, ${todayStats.totalMinutes} minutes invested.`,
        secondary: "Ready for more transformation work, or shall we celebrate your wins?",
        cta: "Explore More"
      };
    }

    if (hour >= 5 && hour < 12) {
      const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      return {
        primary: `It's ${time} — Perfect time to align your energy for the day ahead.`,
        secondary: hasStreak ? `Ready to start your Morning Routine? You're on a ${todayStats.streak}-day streak! 🔥` : "Ready to start your Morning Routine?",
        cta: "Start Morning Routine"
      };
    }

    if (hour >= 12 && hour < 18) {
      return {
        primary: "Midday energy dip? Time to recharge and refocus.",
        secondary: hasStreak ? `Keep your ${todayStats.streak}-day streak alive with a quick reset! 🔥` : "A 5-minute reset can transform your afternoon.",
        cta: "Quick 5-Min Reset"
      };
    }

    if (hour >= 18 && hour < 22) {
      return {
        primary: "Time to transition from doing to being.",
        secondary: hasStreak ? `End your day strong and maintain that ${todayStats.streak}-day streak! 🔥` : "An evening practice helps you release and restore.",
        cta: "Evening Reflection"
      };
    }

    return {
      primary: "Rest is part of the transformation.",
      secondary: "Perhaps a gentle reflection before sleep?",
      cta: "Quick Reflection"
    };
  };

  // Get week calendar for progress visualization
  const getWeekCalendar = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date().getDay();
    return days.map((day, index) => ({
      day,
      isToday: index === today,
      isCompleted: index < today && todayStats.weekProgress > 0,
    }));
  };

  const greeting = getGreeting();
  const contextMessage = getContextualMessage();
  const weekCalendar = getWeekCalendar();

  // Get time-based gradient colors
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

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Dynamic Greeting Section with Time-Based Gradient */}
        <div className={`relative py-12 md:py-16 text-center space-y-6 overflow-hidden rounded-3xl bg-gradient-to-br ${getTimeBasedGradient()}`}>
          <div className="relative space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold">
              <span className="text-5xl md:text-6xl lg:text-7xl mr-3 animate-bounce">{greeting.emoji}</span>
              <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
                {greeting.text}, {greeting.name}!
              </span>
            </h1>

            <div className="max-w-2xl mx-auto space-y-3">
              <p className="text-lg md:text-xl text-foreground/90 font-medium leading-relaxed">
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
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-6 text-lg shadow-lg hover:shadow-xl transition-all hover:scale-105"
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

        {/* Compact 2x2 Stats Grid with Gradient Icons */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-md">
                  <CheckCircle2 className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.completedSessions}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-md">
                  <Clock className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.totalMinutes}</p>
                  <p className="text-xs text-muted-foreground">Minutes</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-md animate-pulse">
                  <Flame className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.streak}</p>
                  <p className="text-xs text-muted-foreground">Day Streak</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-md">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.weekProgress}%</p>
                  <p className="text-xs text-muted-foreground">Week Goal</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Coach Conversational Panel */}
        <Card className="border-2 border-purple-500/20 bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-lg flex-shrink-0 animate-pulse">
                <MessageCircle className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1 space-y-3">
                <div>
                  <h3 className="font-bold text-lg">💬 TWL AI Coach</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {activeSessions.length > 0 
                      ? `"I see you've started a journey! Would you like to continue, or shall we explore something new together?"`
                      : todayStats.completedSessions > 0
                      ? `"Impressive work today! You've completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'}. Want to go deeper, or take a moment to reflect on your progress?"`
                      : `"${getGreeting().text}! I notice you haven't started your daily practice yet. Based on your energy and goals, I recommend starting with ${new Date().getHours() < 12 ? 'the Morning Transformation Routine (25 min)' : 'a Quick Reset (5 min)'} to align your day. What feels right for you?"`
                    }
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeSessions.length > 0 ? (
                    <>
                      <Button size="sm" variant="outline" onClick={() => resumeSession(activeSessions[0].id)}>
                        Continue Session
                      </Button>
                      <Link href="/ai-coach">
                        <Button size="sm" variant="outline">
                          Chat with Coach
                        </Button>
                      </Link>
                    </>
                  ) : (
                    <>
                      {new Date().getHours() < 12 && pipelines.find(p => p.type === "daily_routine") && (
                        <Button 
                          size="sm" 
                          className="bg-gradient-to-r from-purple-600 to-pink-600 text-white"
                          onClick={() => {
                            const morning = pipelines.find(p => p.type === "daily_routine");
                            if (morning) startPipeline(morning.id);
                          }}
                        >
                          Start Morning Routine
                        </Button>
                      )}
                      {pipelines.find(p => p.type === "quick_reset") && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            const reset = pipelines.find(p => p.type === "quick_reset");
                            if (reset) startPipeline(reset.id);
                          }}
                        >
                          Quick Reset Instead
                        </Button>
                      )}
                      <Link href="/ai-coach">
                        <Button size="sm" variant="ghost">
                          <MessageCircle className="h-4 w-4 mr-2" />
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

        {/* Continue Your Journey Section */}
        {activeSessions.length > 0 && (
          <Card className="border-2 border-orange-500/50 bg-gradient-to-br from-orange-50/50 to-amber-50/50 dark:from-orange-950/20 dark:to-amber-950/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-orange-600 animate-pulse" />
                Continue Your Journey
              </CardTitle>
              <CardDescription>Pick up where you left off</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activeSessions.map((session) => {
                  const pipeline = session.pipeline;
                  if (!pipeline || !pipeline.steps) return null;
                  const progress = ((session.state?.completed_steps?.length || 0) / pipeline.steps.length) * 100;

                  return (
                    <div key={session.id} className="border-2 border-orange-500/20 rounded-lg p-4 space-y-3 bg-white/50 dark:bg-black/20">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold flex items-center gap-2">
                            {getPipelineIcon(pipeline.type)}
                            {pipeline.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {(session.state?.completed_steps?.length || 0)} of {pipeline.steps.length} steps completed
                          </p>
                        </div>
                        <Button 
                          onClick={() => resumeSession(session.id)} 
                          size="sm"
                          className="bg-gradient-to-r from-orange-600 to-amber-600"
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Continue
                        </Button>
                      </div>
                      <Progress value={progress} className="h-2" />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Progress Journey Visualization */}
        {todayStats.weekProgress > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-purple-600" />
                Your Week at a Glance
              </CardTitle>
              <CardDescription>Stay consistent, build momentum</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center gap-2">
                  {weekCalendar.map((day, index) => (
                    <div key={index} className="flex-1 text-center space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">{day.day}</p>
                      <div className={`h-10 rounded-lg transition-all ${
                        day.isToday 
                          ? 'bg-gradient-to-br from-purple-600 to-pink-600 shadow-lg scale-110 ring-2 ring-purple-300' 
                          : day.isCompleted 
                          ? 'bg-gradient-to-br from-green-500 to-emerald-600' 
                          : 'bg-muted'
                      }`}>
                        {day.isCompleted && <CheckCircle2 className="h-4 w-4 text-white mx-auto mt-3" />}
                        {day.isToday && <Sparkles className="h-4 w-4 text-white mx-auto mt-3 animate-pulse" />}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-center text-muted-foreground">
                  {todayStats.weekProgress === 100 
                    ? "🎉 Perfect week! You're unstoppable!" 
                    : `You're ${Math.round(todayStats.weekProgress)}% toward your weekly goal — keep going!`
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Smart Recommendations */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold">Recommended For You</h2>
              <p className="text-muted-foreground">Practices selected based on your time and goals</p>
            </div>
            <Link href="/ai-coach">
              <Button variant="outline" size="sm">
                <MessageCircle className="h-4 w-4 mr-2" />
                Get Personalized Guidance
              </Button>
            </Link>
          </div>

          <Tabs defaultValue="recommended" className="space-y-6">
            <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-4">
              <TabsTrigger value="recommended">For You</TabsTrigger>
              <TabsTrigger value="daily_routine">Morning</TabsTrigger>
              <TabsTrigger value="transformation">Deep Work</TabsTrigger>
              <TabsTrigger value="quick_reset">Quick</TabsTrigger>
            </TabsList>

            <TabsContent value="recommended" className="space-y-6">
              {/* Featured recommendation */}
              {(() => {
                const hour = new Date().getHours();
                const recommended = hour < 12 
                  ? pipelines.find(p => p.type === "daily_routine")
                  : pipelines.find(p => p.type === "quick_reset") || pipelines[0];
                
                if (!recommended) return null;

                return (
                  <Card className="border-2 border-purple-500/50 bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white">
                            <Sparkles className="h-3 w-3 mr-1" />
                            Perfect for right now
                          </Badge>
                          <CardTitle className="text-2xl flex items-center gap-3">
                            {getPipelineIcon(recommended.type)}
                            {recommended.name}
                          </CardTitle>
                          <CardDescription className="text-base">{recommended.description}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>{recommended.estimated_duration_minutes} min</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        onClick={() => startPipeline(recommended.id)}
                        size="lg"
                        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                      >
                        <Play className="h-5 w-5 mr-2" />
                        Start Now
                      </Button>
                    </CardContent>
                  </Card>
                );
              })()}

              {/* Other options */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <ChevronRight className="h-5 w-5" />
                  More Options
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {pipelines.slice(0, 6).map((pipeline) => (
                    <PipelineCard 
                      key={pipeline.id} 
                      pipeline={pipeline} 
                      onStart={() => startPipeline(pipeline.id)} 
                      icon={getPipelineIcon(pipeline.type)} 
                    />
                  ))}
                </div>
              </div>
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
      </div>
    </AppLayout>
  );
}
