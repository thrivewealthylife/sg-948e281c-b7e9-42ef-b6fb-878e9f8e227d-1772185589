
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  User, 
  Home,
  TrendingUp,
  Flame,
  Award,
  Calendar,
  Target,
  Heart,
  BookOpen,
  Eye,
  ImageIcon,
  Brain
} from "lucide-react";

export default function ProfilePage() {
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

    setStats({
      affirmationsCount: 5,
      meditationStreak: meditationData ? parseInt(meditationData) : 0,
      gratitudeEntries: gratitudeData ? JSON.parse(gratitudeData).length : 0,
      journalEntries: journalData ? JSON.parse(journalData).length : 0,
      habitsActive: habitsData ? JSON.parse(habitsData).length : 0,
      totalStreaks: 42
    });
  }, []);

  const activities = [
    { icon: Brain, label: "Affirmations", count: stats.affirmationsCount, color: "text-amber-600", href: "/affirmations" },
    { icon: Brain, label: "Meditations", count: stats.meditationStreak, color: "text-blue-600", href: "/meditation" },
    { icon: Heart, label: "Gratitude", count: stats.gratitudeEntries, color: "text-rose-600", href: "/gratitude" },
    { icon: BookOpen, label: "Journal", count: stats.journalEntries, color: "text-teal-600", href: "/journaling" },
    { icon: Eye, label: "Visualizations", count: 4, color: "text-purple-600", href: "/visualization" },
    { icon: ImageIcon, label: "Vision Boards", count: 1, color: "text-violet-600", href: "/vision-board" },
    { icon: Target, label: "Habits", count: stats.habitsActive, color: "text-green-600", href: "/habits" }
  ];

  const achievements = [
    { title: "First Steps", description: "Created your first affirmation", unlocked: true },
    { title: "Meditation Master", description: "7-day meditation streak", unlocked: true },
    { title: "Grateful Heart", description: "10 gratitude entries", unlocked: stats.gratitudeEntries >= 10 },
    { title: "Journaling Pro", description: "Write 20 journal entries", unlocked: stats.journalEntries >= 20 },
    { title: "Habit Hero", description: "30-day habit streak", unlocked: false },
    { title: "Vision Architect", description: "Create 5 vision boards", unlocked: false }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900">
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <User className="w-6 h-6 text-indigo-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Profile</h1>
            </div>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-2xl">
            <CardContent className="p-8">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center">
                  <User className="w-12 h-12" />
                </div>
                <div className="flex-1 space-y-2">
                  <h2 className="text-3xl font-bold">Welcome Back!</h2>
                  <p className="text-white/80">Continue your journey to manifestation</p>
                  <div className="flex items-center gap-4 mt-4">
                    <Badge variant="secondary" className="bg-white text-indigo-600">
                      Free Plan
                    </Badge>
                    <Button variant="outline" size="sm" className="border-white text-white hover:bg-white/10">
                      Upgrade to Premium
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.totalStreaks}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Total Days</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <Flame className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.meditationStreak}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Meditation Streak</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <Calendar className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.journalEntries}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Journal Entries</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <Award className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                  {achievements.filter(a => a.unlocked).length}/{achievements.length}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Achievements</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Your Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activities.map((activity, index) => (
                  <Link key={index} href={activity.href}>
                    <Card className="group hover:shadow-lg transition-all cursor-pointer border-2 hover:border-indigo-200 dark:hover:border-indigo-800">
                      <CardContent className="p-6 space-y-3">
                        <div className="flex items-center justify-between">
                          <activity.icon className={`w-8 h-8 ${activity.color}`} />
                          <span className="text-2xl font-bold text-slate-900 dark:text-white">
                            {activity.count}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                          {activity.label}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5 text-yellow-500" />
                Achievements
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                {achievements.map((achievement, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border-2 ${
                      achievement.unlocked
                        ? "bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/20 dark:to-yellow-950/20 border-amber-300 dark:border-amber-700"
                        : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        achievement.unlocked ? "bg-yellow-400" : "bg-slate-300 dark:bg-slate-600"
                      }`}>
                        <Award className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          {achievement.title}
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {achievement.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
