
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle2, 
  Home, 
  Repeat,
  Share2,
  TrendingUp,
  Sparkles,
  Calendar,
  Award,
  Star
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { PipelineSession, Pipeline } from "@/services/pipelineFlowService";
import confetti from "canvas-confetti";

export default function SessionCompletePage() {
  const router = useRouter();
  const { sessionId } = router.query;
  const { user } = useUniversalAuth();
  
  const [session, setSession] = useState<PipelineSession | null>(null);
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [stats, setStats] = useState({
    totalTime: 0,
    streak: 0,
    totalSessions: 0,
    achievements: [] as string[]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionId && user?.id) {
      loadCompletionData();
      celebrateCompletion();
    }
  }, [sessionId, user?.id]);

  const celebrateCompletion = () => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);
  };

  const loadCompletionData = async () => {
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

      const completionStats = await pipelineFlowService.getCompletionStats(user.id);
      setStats(completionStats);
    } catch (error) {
      console.error("Error loading completion data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestartProgram = async () => {
    if (!pipeline || !user?.id) return;
    
    const newSession = await pipelineFlowService.startSession(user.id, pipeline.id);
    router.push(`/daily-program/session/${newSession.id}`);
  };

  const handleShare = async () => {
    if (!pipeline) return;

    const shareText = `Just completed "${pipeline.name}" on Thrive Wealthy Life! 🎉 #PersonalGrowth #Transformation`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Daily Program Complete!",
          text: shareText,
          url: window.location.origin + "/daily-program"
        });
      } catch (error) {
        console.log("Share cancelled");
      }
    } else {
      navigator.clipboard.writeText(shareText);
      alert("Share text copied to clipboard!");
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      </AppLayout>
    );
  }

  if (!session || !pipeline) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <p className="text-lg">Session not found</p>
            <Button onClick={() => router.push("/daily-program")}>
              Return to Daily Program
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Celebration Hero */}
        <div className="text-center space-y-6 py-12">
          <div className="relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-32 h-32 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl"></div>
            </div>
            <CheckCircle2 className="h-24 w-24 text-green-600 mx-auto relative" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
              Program Complete! 🎉
            </h1>
            <p className="text-xl text-muted-foreground">
              You've finished "{pipeline.name}"
            </p>
          </div>

          <div className="flex items-center justify-center gap-4">
            <Badge variant="secondary" className="text-lg px-4 py-2">
              <Star className="h-5 w-5 mr-2 text-yellow-600" />
              {pipeline.estimated_duration} minutes invested
            </Badge>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <div className="p-3 bg-orange-500/10 rounded-full w-fit mx-auto">
                  <TrendingUp className="h-6 w-6 text-orange-600" />
                </div>
                <p className="text-3xl font-bold">{stats.streak}</p>
                <p className="text-sm text-muted-foreground">Day Streak</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <div className="p-3 bg-blue-500/10 rounded-full w-fit mx-auto">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <p className="text-3xl font-bold">{stats.totalSessions}</p>
                <p className="text-sm text-muted-foreground">Total Sessions</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <div className="p-3 bg-purple-500/10 rounded-full w-fit mx-auto">
                  <Sparkles className="h-6 w-6 text-purple-600" />
                </div>
                <p className="text-3xl font-bold">{stats.totalTime}</p>
                <p className="text-sm text-muted-foreground">Total Minutes</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Achievements */}
        {stats.achievements.length > 0 && (
          <Card className="border-2 border-yellow-500/50 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-6 w-6 text-yellow-600" />
                New Achievement Unlocked!
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {stats.achievements.map((achievement, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-white/50 dark:bg-black/20 rounded-lg">
                    <Star className="h-5 w-5 text-yellow-600" />
                    <span className="font-medium">{achievement}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Reflection */}
        {session.state?.reflections && (
          <Card>
            <CardHeader>
              <CardTitle>Your Journey Today</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(session.state.reflections).map(([key, value]) => (
                  <div key={key} className="border-l-4 border-purple-500 pl-4 py-2">
                    <p className="text-sm text-muted-foreground mb-1 capitalize">{key.replace(/_/g, ' ')}</p>
                    <p className="leading-relaxed">{value as string}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button 
            onClick={() => router.push("/daily-program")}
            variant="outline"
            size="lg"
            className="w-full"
          >
            <Home className="h-5 w-5 mr-2" />
            Daily Program
          </Button>

          <Button 
            onClick={handleRestartProgram}
            variant="outline"
            size="lg"
            className="w-full"
          >
            <Repeat className="h-5 w-5 mr-2" />
            Restart Program
          </Button>

          <Button 
            onClick={handleShare}
            size="lg"
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600"
          >
            <Share2 className="h-5 w-5 mr-2" />
            Share Progress
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
