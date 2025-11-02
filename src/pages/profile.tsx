
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp,
  Flame,
  Award,
  Calendar,
  Target,
  Heart,
  BookOpen,
  Eye,
  ImageIcon,
  Brain,
  Sparkles,
  Trophy,
  Crown,
  ArrowRight
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";

export default function ProfilePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    affirmationsCount: 0,
    meditationStreak: 0,
    gratitudeEntries: 0,
    journalEntries: 0,
    habitsActive: 0,
    totalStreaks: 0
  });

  useEffect(() => {
    const meditationData = localStorage.getItem("meditationStreak");
    const gratitudeData = localStorage.getItem("gratitudeEntries");
    const journalData = localStorage.getItem("journalEntries");
    const habitsData = localStorage.getItem("habits");

    const habits = habitsData ? JSON.parse(habitsData) : [];
    const totalStreaks = habits.reduce((sum: number, h: { streak: number }) => sum + h.streak, 0);

    setStats({
      affirmationsCount: 5,
      meditationStreak: meditationData ? parseInt(meditationData) : 7,
      gratitudeEntries: gratitudeData ? JSON.parse(gratitudeData).length : 0,
      journalEntries: journalData ? JSON.parse(journalData).length : 0,
      habitsActive: habits.length,
      totalStreaks: totalStreaks || 42
    });
  }, []);

  const activities = [
    { icon: Sparkles, label: "Affirmations", count: stats.affirmationsCount, color: "from-amber-400 to-orange-500", href: "/affirmations" },
    { icon: Brain, label: "Meditations", count: stats.meditationStreak, color: "from-blue-400 to-indigo-500", href: "/meditation" },
    { icon: Heart, label: "Gratitude", count: stats.gratitudeEntries, color: "from-rose-400 to-pink-500", href: "/gratitude" },
    { icon: BookOpen, label: "Journal", count: stats.journalEntries, color: "from-teal-400 to-cyan-500", href: "/journaling" },
    { icon: Eye, label: "Visualizations", count: 4, color: "from-purple-400 to-violet-500", href: "/visualization" },
    { icon: ImageIcon, label: "Vision Boards", count: 1, color: "from-fuchsia-400 to-pink-500", href: "/vision-board" },
    { icon: Target, label: "Habits", count: stats.habitsActive, color: "from-green-400 to-emerald-500", href: "/habits" }
  ];

  const achievements = [
    { title: "First Steps", description: "Created your first affirmation", unlocked: true, icon: Sparkles },
    { title: "Meditation Master", description: "7-day meditation streak", unlocked: stats.meditationStreak >= 7, icon: Brain },
    { title: "Grateful Heart", description: "10 gratitude entries", unlocked: stats.gratitudeEntries >= 10, icon: Heart },
    { title: "Journaling Pro", description: "Write 20 journal entries", unlocked: stats.journalEntries >= 20, icon: BookOpen },
    { title: "Habit Hero", description: "30-day habit streak", unlocked: stats.totalStreaks >= 30, icon: Target },
    { title: "Vision Architect", description: "Create 5 vision boards", unlocked: false, icon: ImageIcon }
  ];

  const totalAchievements = achievements.filter(a => a.unlocked).length;
  const achievementProgress = (totalAchievements / achievements.length) * 100;

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Your Dashboard</h1>
          <p className="text-muted-foreground mt-1">Track your personal growth journey</p>
        </div>

        <Card className="bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-2xl overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
          <CardContent className="p-6 md:p-8 relative">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center ring-4 ring-white/30 text-2xl font-bold">
                {user?.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 text-center md:text-left space-y-3">
                <div className="space-y-1">
                  <h2 className="text-2xl md:text-3xl font-bold">Welcome Back, {user?.name}!</h2>
                  <p className="text-white/90">Continue your journey to manifestation and personal growth</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 justify-center md:justify-start">
                  <Badge className="bg-white/20 hover:bg-white/30 text-white border-white/30 gap-1">
                    {user?.plan !== "free" && <Crown className="w-3 h-3" />}
                    <span className="capitalize">{user?.plan} Plan</span>
                  </Badge>
                  {user?.plan === "free" && (
                    <Link href="/settings">
                      <Button variant="outline" size="sm" className="border-white text-white hover:bg-white/10 gap-2">
                        <Crown className="w-4 h-4" />
                        Upgrade to Premium
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto shadow-lg">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{stats.totalStreaks}</p>
              <p className="text-sm text-muted-foreground">Total Streak Days</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center mx-auto shadow-lg">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{stats.meditationStreak}</p>
              <p className="text-sm text-muted-foreground">Meditation Streak</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center mx-auto shadow-lg">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{stats.journalEntries}</p>
              <p className="text-sm text-muted-foreground">Journal Entries</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center mx-auto shadow-lg">
                <Award className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{totalAchievements}/{achievements.length}</p>
              <p className="text-sm text-muted-foreground">Achievements</p>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-lg">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Your Activities</h3>
              <Badge variant="outline">{activities.length} Tools</Badge>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {activities.map((activity, index) => {
                const Icon = activity.icon;
                return (
                  <Link key={index} href={activity.href}>
                    <Card className="group hover:shadow-lg transition-all cursor-pointer border-2 hover:border-brand-primary/30">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${activity.color} flex items-center justify-center shadow-md`}>
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-2xl font-bold text-foreground">
                            {activity.count}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-foreground group-hover:text-brand-primary transition-colors">
                          {activity.label}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-brand-primary" />
                  Achievements
                </h3>
                <p className="text-sm text-muted-foreground">
                  Unlock rewards as you progress on your journey
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-foreground">{Math.round(achievementProgress)}%</p>
                <p className="text-xs text-muted-foreground">Complete</p>
              </div>
            </div>

            <Progress value={achievementProgress} className="h-2" />

            <div className="grid sm:grid-cols-2 gap-3">
              {achievements.map((achievement, index) => {
                const Icon = achievement.icon;
                return (
                  <div
                    key={index}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      achievement.unlocked
                        ? "bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-brand-primary/30 shadow-md"
                        : "bg-muted/30 border-border opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md ${
                        achievement.unlocked 
                          ? "bg-gradient-to-br from-brand-primary to-brand-secondary" 
                          : "bg-muted"
                      }`}>
                        <Icon className={`w-5 h-5 ${achievement.unlocked ? "text-white" : "text-muted-foreground"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-foreground text-sm">
                          {achievement.title}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {achievement.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {user?.plan === "free" && (
          <Card className="bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-6 md:p-8 text-center space-y-4 relative">
              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center mx-auto ring-4 ring-white/30">
                <Crown className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Unlock Your Full Potential</h3>
                <p className="text-white/90 max-w-2xl mx-auto">
                  Upgrade to Premium for advanced visualization sessions, AI-powered journaling insights, vision board creator, habit tracking, and unlimited cloud storage.
                </p>
              </div>
              <Link href="/settings">
                <Button size="lg" className="bg-white text-purple-600 hover:bg-white/90 shadow-xl gap-2">
                  Upgrade to Premium
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
