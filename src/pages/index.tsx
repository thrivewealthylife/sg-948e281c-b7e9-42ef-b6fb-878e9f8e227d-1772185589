
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import { 
  Sparkles, 
  Brain, 
  Eye, 
  Heart, 
  BookOpen, 
  ImageIcon, 
  Target,
  ArrowRight,
  TrendingUp,
  Flame,
  Clock,
  Calendar,
  CheckCircle2,
  Crown,
  Zap,
  Play,
  Plus
} from "lucide-react";

export default function HomePage() {
  const { user, isAuthenticated, hasAccess } = useAuth();

  if (!isAuthenticated) {
    return <UnauthenticatedLanding />;
  }

  const today = new Date().toLocaleDateString("en-US", { 
    weekday: "long", 
    year: "numeric", 
    month: "long", 
    day: "numeric" 
  });

  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? "Good morning" : currentHour < 18 ? "Good afternoon" : "Good evening";

  const todayStats = {
    affirmationsCompleted: 3,
    meditationMinutes: 15,
    gratitudeEntries: 1,
    currentStreak: 7
  };

  const weeklyProgress = {
    affirmations: 65,
    meditation: 40,
    gratitude: 80,
    overall: 62
  };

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

  const recentActivities = [
    { type: "affirmation", text: "Completed morning affirmations", time: "2 hours ago", icon: Sparkles },
    { type: "meditation", text: "10-minute meditation session", time: "5 hours ago", icon: Brain },
    { type: "gratitude", text: "Added 3 gratitude entries", time: "Yesterday", icon: Heart }
  ];

  const upcomingGoals = [
    { title: "7-Day Meditation Streak", progress: 85, current: 6, target: 7 },
    { title: "Monthly Affirmations", progress: 60, current: 18, target: 30 },
    { title: "Gratitude Practice", progress: 75, current: 22, target: 30 }
  ];

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {greeting}, {user?.name.split(" ")[0]}! 👋
            </h1>
            <p className="text-muted-foreground mt-1">{today}</p>
          </div>
          {user?.plan === "free" && (
            <Link href="/settings">
              <Button className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg">
                <Crown className="w-4 h-4 mr-2" />
                Upgrade to Premium
              </Button>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-brand-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Current Streak</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{todayStats.currentStreak} days</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                  <Flame className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Affirmations</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{todayStats.affirmationsCompleted}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Meditation</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{todayStats.meditationMinutes} min</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center">
                  <Brain className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Gratitude</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{todayStats.gratitudeEntries}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rose-400 to-red-500 flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-brand-primary" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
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
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-brand-primary" />
                Weekly Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">Affirmations</span>
                  <span className="text-muted-foreground">{weeklyProgress.affirmations}%</span>
                </div>
                <Progress value={weeklyProgress.affirmations} className="h-2" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">Meditation</span>
                  <span className="text-muted-foreground">{weeklyProgress.meditation}%</span>
                </div>
                <Progress value={weeklyProgress.meditation} className="h-2" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">Gratitude</span>
                  <span className="text-muted-foreground">{weeklyProgress.gratitude}%</span>
                </div>
                <Progress value={weeklyProgress.gratitude} className="h-2" />
              </div>

              <div className="pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Overall Progress</span>
                  <span className="text-2xl font-bold text-brand-primary">{weeklyProgress.overall}%</span>
                </div>
                <Progress value={weeklyProgress.overall} className="h-3 mt-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-brand-primary" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivities.map((activity, index) => {
                  const Icon = activity.icon;
                  return (
                    <div key={index} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-brand-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{activity.text}</p>
                        <p className="text-sm text-muted-foreground">{activity.time}</p>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-brand-primary" />
                Goals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {upcomingGoals.map((goal, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">{goal.title}</span>
                    <span className="text-xs text-muted-foreground">{goal.current}/{goal.target}</span>
                  </div>
                  <Progress value={goal.progress} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {user?.plan === "free" && (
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
      </div>
    </AppLayout>
  );
}

function UnauthenticatedLanding() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900">
      <Navigation />
      
      <div className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-primary/10 border border-brand-primary/20">
            <Zap className="w-4 h-4 text-brand-primary" />
            <span className="text-sm font-medium text-brand-primary">Mindset Coaching Platform</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold text-foreground leading-tight">
            Transform Your Mindset,
            <br />
            <span className="bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent bg-clip-text text-transparent">
              Manifest Your Wealth
            </span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Your complete digital sanctuary for personal growth. Master affirmations, meditation, visualization, and habit tracking in one powerful platform.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
            <Link href="/register">
              <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-xl text-lg px-8 py-6">
                Start Free Today
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                Sign In
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-12">
            {[
              { icon: Sparkles, label: "Affirmations", count: "500+" },
              { icon: Brain, label: "Meditations", count: "50+" },
              { icon: Heart, label: "Active Users", count: "10k+" },
              { icon: Target, label: "Success Rate", count: "95%" }
            ].map((stat, index) => {
              const Icon = stat.icon;
              return (
                <Card key={index} className="text-center">
                  <CardContent className="p-6">
                    <Icon className="w-8 h-8 text-brand-primary mx-auto mb-2" />
                    <p className="text-2xl font-bold text-foreground">{stat.count}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
