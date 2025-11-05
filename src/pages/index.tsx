import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { 
  Sparkles, 
  Brain, 
  Heart, 
  Target,
  ArrowRight,
  TrendingUp,
  Flame,
  Clock,
  CheckCircle2,
  Crown,
  Zap,
  Calendar,
  MessageSquare,
  Loader2,
  Play
} from "lucide-react";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { dailySessionsService } from "@/services/dailySessionsService";
import { pillarsService } from "@/services/pillarsService";
import type { Database } from "@/integrations/supabase/types";

type UserGoal = Database["public"]["Tables"]["user_goals"]["Row"];
type UserProgress = (Database["public"]["Tables"]["user_progress"]["Row"] & { pillars?: Pick<Database["public"]["Tables"]["pillars"]["Row"], "id" | "name" | "slug" | "icon"> | null, completion_percentage?: number });
type DailySession = Database["public"]["Tables"]["daily_sessions"]["Row"];
type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

export default function HomePage() {
  const { user, isAuthenticated, hasAccess, profile } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [userGoals, setUserGoals] = useState<UserGoal | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [todaySession, setTodaySession] = useState<DailySession | null>(null);
  const [primaryPillar, setPrimaryPillar] = useState<Pillar | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/welcome");
      return;
    }

    loadDashboardData();
  }, [isAuthenticated, router, user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      const [goals, progress, sessionResult] = await Promise.all([
        userGoalsService.getUserGoals(user.id),
        progressService.getUserProgress(user.id),
        dailySessionsService.getTodaySession(user.id)
      ]);

      const session = Array.isArray(sessionResult) ? sessionResult[0] : sessionResult;

      setUserGoals(goals);
      setUserProgress(progress);
      setTodaySession(session || null);

      if (goals?.primary_focus_pillar_id) {
        const pillars = await pillarsService.getAllPillars();
        const pillar = pillars.find(p => p.id === goals.primary_focus_pillar_id);
        setPrimaryPillar(pillar || null);
      }

      const streak = await progressService.calculateStreak(user.id);
      setCurrentStreak(streak);
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const startTodaySession = async () => {
    if (!user || !primaryPillar) return;

    try {
      if (!todaySession) {
        await dailySessionsService.createSession({
          user_id: user.id,
          pillar_id: primaryPillar.id,
          session_date: new Date().toISOString().split("T")[0],
          session_type: "coaching"
        });
      }
      router.push("/ai-coach");
    } catch (error) {
      console.error("Error starting session:", error);
      alert("Failed to start session. Please try again.");
    }
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  const today = new Date().toLocaleDateString("en-US", { 
    weekday: "long", 
    year: "numeric", 
    month: "long", 
    day: "numeric" 
  });

  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? "Good morning" : currentHour < 18 ? "Good afternoon" : "Good evening";

  const overallProgress = userProgress.length > 0 
    ? Math.round(userProgress.reduce((acc, p) => acc + (p.completion_percentage || 0), 0) / userProgress.length)
    : 0;

  const quickActions = [
    {
      icon: Sparkles,
      label: "Daily Affirmation",
      description: "Start your day right",
      href: "/affirmations",
      color: "from-brand-primary to-brand-secondary",
      action: "Begin"
    },
    {
      icon: Brain,
      label: "Quick Meditation",
      description: "5 min guided session",
      href: "/meditation",
      color: "from-blue-400 to-indigo-500",
      action: "Meditate"
    },
    {
      icon: Heart,
      label: "Gratitude Moment",
      description: "What are you grateful for?",
      href: "/gratitude",
      color: "from-rose-400 to-red-500",
      action: "Write"
    },
    {
      icon: Target,
      label: "Check Habits",
      description: "Mark today's progress",
      href: "/habits",
      color: "from-green-400 to-emerald-500",
      action: "Track",
      premium: true
    }
  ];

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {greeting}, {profile?.full_name?.split(" ")[0] || "there"}! 👋
            </h1>
            <p className="text-muted-foreground mt-1">{today}</p>
          </div>
          {profile?.plan === "free" && (
            <Link href="/settings">
              <Button className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg">
                <Crown className="w-4 h-4 mr-2" />
                Upgrade to Premium
              </Button>
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
          </div>
        ) : (
          <>
            {!userGoals && (
              <Card className="border-2 border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-xl">
                      <Sparkles className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1 text-center md:text-left">
                      <h3 className="text-xl font-bold text-foreground mb-2">Complete Your Profile</h3>
                      <p className="text-muted-foreground">
                        Let's personalize your journey! Complete the onboarding to get started with your transformation.
                      </p>
                    </div>
                    <Link href="/onboarding">
                      <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg">
                        Start Onboarding
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}

            {userGoals && primaryPillar && (
              <Card className="border-2 border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-2xl">
                <CardContent className="p-8">
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-xl text-4xl">
                      {primaryPillar.icon}
                    </div>
                    <div className="flex-1 text-center md:text-left space-y-2">
                      <div className="flex items-center gap-2 justify-center md:justify-start">
                        <Badge variant="secondary" className="bg-brand-primary/20 text-brand-primary">
                          {primaryPillar.name}
                        </Badge>
                        <Badge variant="outline">
                          {userGoals.engagement_frequency}
                        </Badge>
                      </div>
                      <h2 className="text-2xl font-bold text-foreground">
                        {todaySession ? "Continue Your Journey" : "Today's Session"}
                      </h2>
                      <p className="text-muted-foreground">
                        {todaySession 
                          ? `You're ${Math.round((todaySession.duration_minutes || 0) / 30 * 100)}% through today's practice`
                          : "Start your personalized coaching session with your AI guide"
                        }
                      </p>
                    </div>
                    <Button 
                      size="lg" 
                      onClick={startTodaySession}
                      className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg min-w-[160px]"
                    >
                      <Play className="w-5 h-5 mr-2" />
                      {todaySession ? "Continue" : "Start Session"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-brand-primary/20">
                <CardContent className="p-6">
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                      <Flame className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Current Streak</p>
                      <p className="text-3xl font-bold text-foreground">{currentStreak}</p>
                      <p className="text-xs text-muted-foreground">days</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center">
                      <Target className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Progress</p>
                      <p className="text-3xl font-bold text-foreground">{overallProgress}%</p>
                      <p className="text-xs text-muted-foreground">complete</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Sessions</p>
                      <p className="text-3xl font-bold text-foreground">{userProgress.length}</p>
                      <p className="text-xs text-muted-foreground">completed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rose-400 to-red-500 flex items-center justify-center">
                      <MessageSquare className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">AI Sessions</p>
                      <p className="text-3xl font-bold text-foreground">{todaySession ? 1 : 0}</p>
                      <p className="text-xs text-muted-foreground">today</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center gap-2 mb-4">
                    <Zap className="w-5 h-5 text-brand-primary" />
                    <h2 className="text-xl font-bold text-foreground">Quick Actions</h2>
                  </div>
                  {quickActions.map((action, index) => {
                    const Icon = action.icon;
                    const canAccess = !action.premium || hasAccess("premium");

                    return (
                      <Link key={index} href={canAccess ? action.href : "/settings"}>
                        <div className={`group p-4 rounded-xl border-2 transition-all hover:shadow-lg cursor-pointer ${
                          canAccess ? "border-border hover:border-brand-primary/50" : "border-border/50 opacity-60"
                        }`}>
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
                              <Icon className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-foreground">{action.label}</h4>
                                {action.premium && !canAccess && (
                                  <Crown className="w-4 h-4 text-brand-primary" />
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">{action.description}</p>
                            </div>
                            <Button size="sm" variant="ghost" className="group-hover:bg-muted">
                              {canAccess ? action.action : "Upgrade"}
                              <ArrowRight className="w-4 h-4 ml-1" />
                            </Button>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-brand-primary" />
                    <h2 className="text-xl font-bold text-foreground">Your Progress</h2>
                  </div>
                  
                  {userProgress.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">Start your first session to track progress</p>
                    </div>
                  ) : (
                    <>
                      {userProgress.slice(0, 3).map((progress, index) => (
                        <div key={progress.id} className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-foreground">
                              Module {index + 1}
                            </span>
                            <span className="text-muted-foreground">
                              {Math.round(progress.completion_percentage || 0)}%
                            </span>
                          </div>
                          <Progress value={progress.completion_percentage || 0} className="h-2" />
                        </div>
                      ))}

                      <div className="pt-4 border-t border-border">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">Overall Progress</span>
                          <span className="text-2xl font-bold text-brand-primary">{overallProgress}%</span>
                        </div>
                        <Progress value={overallProgress} className="h-3 mt-2" />
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {userGoals && (
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Target className="w-5 h-5 text-brand-primary" />
                    <h2 className="text-xl font-bold text-foreground">Your Intentions</h2>
                  </div>
                  <div className="space-y-3">
                    {userGoals.goals && Array.isArray(userGoals.goals) && userGoals.goals.length > 0 ? (
                      userGoals.goals.map((goal, index) => (
                        <div key={index} className="p-4 rounded-xl bg-muted border border-border">
                          <p className="text-foreground leading-relaxed">{goal}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-center py-4">No intentions set yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {profile?.plan === "free" && (
              <Card className="border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-xl">
                      <Crown className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1 text-center md:text-left">
                      <h3 className="text-xl font-bold text-foreground mb-2">Unlock Your Full Potential</h3>
                      <p className="text-muted-foreground">
                        Upgrade to Premium for advanced visualization, AI journaling insights, vision boards, and habit tracking with unlimited features.
                      </p>
                    </div>
                    <Link href="/settings">
                      <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg">
                        Upgrade Now
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
