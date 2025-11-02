
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  Target, 
  Home,
  Plus,
  Check,
  Flame,
  Trophy,
  TrendingUp
} from "lucide-react";

interface Habit {
  id: string;
  name: string;
  goal: string;
  streak: number;
  completedToday: boolean;
  color: string;
}

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabit, setNewHabit] = useState("");
  const [newGoal, setNewGoal] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("habits");
    if (saved) {
      setHabits(JSON.parse(saved));
    } else {
      const defaultHabits: Habit[] = [
        {
          id: "1",
          name: "Morning Meditation",
          goal: "Calm mind",
          streak: 7,
          completedToday: false,
          color: "from-blue-400 to-indigo-500"
        },
        {
          id: "2",
          name: "Gratitude Journal",
          goal: "Positive mindset",
          streak: 12,
          completedToday: false,
          color: "from-rose-400 to-pink-500"
        }
      ];
      setHabits(defaultHabits);
    }
  }, []);

  const addHabit = () => {
    if (!newHabit.trim()) return;
    
    const colors = [
      "from-blue-400 to-indigo-500",
      "from-rose-400 to-pink-500",
      "from-green-400 to-emerald-500",
      "from-amber-400 to-orange-500",
      "from-purple-400 to-violet-500"
    ];
    
    const habit: Habit = {
      id: Date.now().toString(),
      name: newHabit,
      goal: newGoal || "Personal growth",
      streak: 0,
      completedToday: false,
      color: colors[Math.floor(Math.random() * colors.length)]
    };
    
    const updated = [...habits, habit];
    setHabits(updated);
    localStorage.setItem("habits", JSON.stringify(updated));
    setNewHabit("");
    setNewGoal("");
  };

  const toggleHabit = (id: string) => {
    const updated = habits.map(habit => {
      if (habit.id === id) {
        return {
          ...habit,
          completedToday: !habit.completedToday,
          streak: !habit.completedToday ? habit.streak + 1 : habit.streak
        };
      }
      return habit;
    });
    setHabits(updated);
    localStorage.setItem("habits", JSON.stringify(updated));
  };

  const totalStreak = habits.reduce((sum, h) => sum + h.streak, 0);
  const completedToday = habits.filter(h => h.completedToday).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-slate-950 dark:via-green-950 dark:to-slate-900">
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Target className="w-6 h-6 text-green-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Habit Tracker</h1>
            </div>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20">
              <Target className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-900 dark:text-green-200">
                Daily Habits
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Build Better Habits
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <Flame className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalStreak}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Total Streaks</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{completedToday}/{habits.length}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Today</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <Trophy className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{habits.length}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Active Habits</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Add New Habit</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Habit name (e.g., Morning Exercise)"
                value={newHabit}
                onChange={(e) => setNewHabit(e.target.value)}
              />
              <Input
                placeholder="Link to goal (e.g., Healthy body)"
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
              />
              <Button onClick={addHabit} className="w-full bg-green-600 hover:bg-green-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Habit
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Today's Habits
            </h3>
            {habits.length === 0 ? (
              <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                <CardContent className="p-12 text-center">
                  <Target className="w-16 h-16 text-green-300 mx-auto mb-4" />
                  <p className="text-slate-600 dark:text-slate-400">
                    Add your first habit to get started
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {habits.map((habit) => (
                  <Card key={habit.id} className="group hover:shadow-lg transition-all bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <Button
                          size="icon"
                          variant={habit.completedToday ? "default" : "outline"}
                          onClick={() => toggleHabit(habit.id)}
                          className={habit.completedToday ? "bg-green-600 hover:bg-green-700" : ""}
                        >
                          <Check className="w-5 h-5" />
                        </Button>
                        
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-slate-900 dark:text-white">
                              {habit.name}
                            </h4>
                            <Badge variant="secondary" className="flex items-center gap-1">
                              <Flame className="w-3 h-3 text-orange-500" />
                              {habit.streak} day streak
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            Goal: {habit.goal}
                          </p>
                          <Progress value={(habit.streak / 30) * 100} className="h-1" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
