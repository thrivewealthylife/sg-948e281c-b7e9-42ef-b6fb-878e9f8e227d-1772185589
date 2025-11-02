
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  User, 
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
    { icon: Brain, label: "Affirmations", count: stats.affirmationsCount, color: "text-amber-600 dark:text-amber-400", href: "/affirmations" },
    { icon: Brain, label: "Meditations", count: stats.meditationStreak, color: "text-blue-600 dark:text-blue-400", href: "/meditation" },
    { icon: Heart, label: "Gratitude", count: stats.gratitudeEntries, color: "text-rose-600 dark:text-rose-400", href: "/gratitude" },
    { icon: BookOpen, label: "Journal", count: stats.journalEntries, color: "text-teal-600 dark:text-teal-400", href: "/journaling" },
    { icon: Eye, label: "Visualizations", count: 4, color: "text-purple-600 dark:text-purple-400", href: "/visualization" },
    { icon: ImageIcon, label: "Vision Boards", count: 1, color: "text-violet-600 dark:text-violet-400", href: "/vision-board" },
    { icon: Target, label: "Habits", count: stats.habitsActive, color: "text-green-600 dark:text-green-400", href: "/habits" }
  ];

  const achievements = [
    { title: "First Steps", description: "Created your first affirmation", unlocked: true },
    { title: "Meditation Master", description: "7-day meditation streak", unlocked: stats.meditationStreak >= 7 },
    { title: "Grateful Heart", description: "10 gratitude entries", unlocked: stats.gratitudeEntries >= 10 },
    { title: "Journaling Pro", description: "Write 20 journal entries", unlocked: stats.journalEntries >= 20 },
    { title: "Habit Hero", description: "30-day habit streak", unlocked: stats.totalStreaks >= 30 },
    { title: "Vision Architect", description: "Create 5 vision boards", unlocked: false }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900">
      <Navigation 
        title="Profile & Dashboard" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center shadow-lg">
          <User className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-8 relative">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center ring-4 ring-white/30">
                  <User className="w-12 h-12" />
                </div>
                <div className="flex-1 text-center md:text-left space-y-3">
                  <h2 className="text-3xl font-bold">Welcome Back!</h2>
                  <p className="text-white/80">Continue your journey to manifestation and personal growth</p>
                  <div className="flex flex-wrap items-center gap-3 justify-center md:justify-start">
                    <Badge variant="secondary" className="bg-white text-indigo-600 px-3 py-1">
                      Free Plan
                    </Badge>
                    <Link href="/settings">
                      <Button variant="outline" size="sm" className="border-white text-white hover:bg-white/10">
                        Upgrade to Premium
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
              <CardContent className="pt-6 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.totalStreaks}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Total Days</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
              <CardContent className="pt-6 text-center">
                <Flame className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.meditationStreak}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Meditation Streak</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
              <CardContent className="pt-6 text-center">
                <Calendar className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.journalEntries}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Journal Entries</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
              <CardContent className="pt-6 text-center">
                <Award className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                  {achievements.filter(a => a.unlocked).length}/{achievements.length}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Achievements</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle>Your Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activities.map((activity, index) => (
                  <Link key={index} href={activity.href}>
                    <Card className="group hover:shadow-lg transition-all cursor-pointer border-2 hover:border-indigo-200 dark:hover:border-indigo-800 bg-white dark:bg-slate-800">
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

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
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
                    className={`p-4 rounded-lg border-2 transition-all ${
                      achievement.unlocked
                        ? "bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/20 dark:to-yellow-950/20 border-amber-300 dark:border-amber-700"
                        : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        achievement.unlocked ? "bg-yellow-400" : "bg-slate-300 dark:bg-slate-600"
                      }`}>
                        <Award className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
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
