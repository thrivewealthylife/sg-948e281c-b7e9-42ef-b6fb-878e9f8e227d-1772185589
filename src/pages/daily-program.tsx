
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import AppLayout from "@/components/AppLayout";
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
  Heart,
  Zap
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { Pipeline, PipelineSession } from "@/services/pipelineFlowService";

export default function DailyProgramPage() {
  const { user, isLoading: authLoading } = useUniversalAuth();
  const router = useRouter();
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [activeSessions, setActiveSessions] = useState<PipelineSession[]>([]);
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
    }
  }, [user?.id]);

  const loadDailyProgramData = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      
      // Load available pipelines
      const availablePipelines = await pipelineFlowService.listPipelines();
      setPipelines(availablePipelines);

      // Load active sessions
      const sessions = await pipelineFlowService.getActiveSessions(user.id);
      setActiveSessions(sessions);

      // Load today's stats
      const stats = await pipelineFlowService.getTodayStats(user.id);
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
      case "morning": return <Calendar className="h-5 w-5" />;
      case "transformation": return <Sparkles className="h-5 w-5" />;
      case "meditation": return <Brain className="h-5 w-5" />;
      case "energy": return <Zap className="h-5 w-5" />;
      default: return <Target className="h-5 w-5" />;
    }
  };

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
        {/* Hero Section */}
        <div className="text-center space-y-4 py-8">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
            Your Daily Transformation Journey
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Structured programs that guide you through proven practices for mind, body, and spirit alignment
          </p>
        </div>

        {/* Today's Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-500/10 rounded-full">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.completedSessions}</p>
                  <p className="text-sm text-muted-foreground">Completed Today</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 rounded-full">
                  <Clock className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.totalMinutes}</p>
                  <p className="text-sm text-muted-foreground">Minutes Practiced</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-500/10 rounded-full">
                  <Flame className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.streak}</p>
                  <p className="text-sm text-muted-foreground">Day Streak</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-500/10 rounded-full">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayStats.weekProgress}%</p>
                  <p className="text-sm text-muted-foreground">Week Progress</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Sessions */}
        {activeSessions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pause className="h-5 w-5 text-orange-600" />
                Continue Your Journey
              </CardTitle>
              <CardDescription>Pick up where you left off</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activeSessions.map((session) => {
                  const pipeline = pipelines.find(p => p.id === session.pipeline_id);
                  if (!pipeline) return null;

                  const progress = (session.completed_steps.length / pipeline.steps.length) * 100;

                  return (
                    <div key={session.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold flex items-center gap-2">
                            {getPipelineIcon(pipeline.type)}
                            {pipeline.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {session.completed_steps.length} of {pipeline.steps.length} steps completed
                          </p>
                        </div>
                        <Button onClick={() => resumeSession(session.id)} size="sm">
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

        {/* Available Programs */}
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-4">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="morning">Morning</TabsTrigger>
            <TabsTrigger value="transformation">Deep Work</TabsTrigger>
            <TabsTrigger value="quick">Quick Reset</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pipelines.map((pipeline) => (
                <PipelineCard 
                  key={pipeline.id} 
                  pipeline={pipeline} 
                  onStart={() => startPipeline(pipeline.id)}
                  icon={getPipelineIcon(pipeline.type)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="morning" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pipelines.filter(p => p.type === "morning").map((pipeline) => (
                <PipelineCard 
                  key={pipeline.id} 
                  pipeline={pipeline} 
                  onStart={() => startPipeline(pipeline.id)}
                  icon={getPipelineIcon(pipeline.type)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="transformation" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pipelines.filter(p => p.type === "transformation").map((pipeline) => (
                <PipelineCard 
                  key={pipeline.id} 
                  pipeline={pipeline} 
                  onStart={() => startPipeline(pipeline.id)}
                  icon={getPipelineIcon(pipeline.type)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="quick" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pipelines.filter(p => p.estimated_duration <= 15).map((pipeline) => (
                <PipelineCard 
                  key={pipeline.id} 
                  pipeline={pipeline} 
                  onStart={() => startPipeline(pipeline.id)}
                  icon={getPipelineIcon(pipeline.type)}
                />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

interface PipelineCardProps {
  pipeline: Pipeline;
  onStart: () => void;
  icon: React.ReactNode;
}

function PipelineCard({ pipeline, onStart, icon }: PipelineCardProps) {
  return (
    <Card className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-purple-500/50">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="p-3 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-full group-hover:scale-110 transition-transform">
            {icon}
          </div>
          <Badge variant="secondary" className="text-xs">
            {pipeline.estimated_duration} min
          </Badge>
        </div>
        <CardTitle className="text-xl mt-4">{pipeline.name}</CardTitle>
        <CardDescription>{pipeline.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Target className="h-4 w-4" />
            <span>{pipeline.steps.length} steps</span>
          </div>
          
          {pipeline.tags && pipeline.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {pipeline.tags.slice(0, 3).map((tag, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <Button 
            onClick={onStart} 
            className="w-full group-hover:bg-gradient-to-r group-hover:from-purple-600 group-hover:to-pink-600"
          >
            <Play className="h-4 w-4 mr-2" />
            Start Program
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
