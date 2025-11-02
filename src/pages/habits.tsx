
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  Target, 
  Plus,
  Check,
  Flame,
  Trophy,
  TrendingUp,
  Trash2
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
      localStorage.setItem("habits", JSON.stringify(defaultHabits));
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

  const deleteHabit = (id: string) => {
    const updated = habits.filter(h => h.id !== id);
    setHabits(updated);
    localStorage.setItem("habits", JSON.stringify(updated));
  };

  const totalStreak = habits.reduce((sum, h) => sum + h.streak, 0);
  const completedToday = habits.filter(h => h.completedToday).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-slate-950 dark:via-green-950 dark:to-slate-900">
      <Navigation 
        title="Habit Tracker" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-lg">
          <Target className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20">
              <Target className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-green-900 dark:text-green-200">
                Daily Progress
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Build Better Habits
            </h2>
            <p className="text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Track your daily habits, build streaks, and achieve your goals
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
              <CardContent className="pt-6 text-center">
                <Flame className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalStreak}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Total Streaks</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
              <CardContent className="pt-6 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{completedToday}/{habits.length}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Completed Today</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
              <CardContent className="pt-6 text-center">
                <Trophy className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{habits.length}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Active Habits</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle>Add New Habit</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Habit name (e.g., Morning Exercise)"
                value={newHabit}
                onChange={(e) => setNewHabit(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && !newGoal && document.getElementById("goal-input")?.focus()}
              />
              <Input
                id="goal-input"
                placeholder="Link to goal (e.g., Healthy body)"
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addHabit()}
              />
              <Button onClick={addHabit} className="w-full bg-green-600 hover:bg-green-700 shadow-lg">
                <Plus className="w-4 h-4 mr-2" />
                Add Habit
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              Today's Habits
            </h3>
            {habits.length === 0 ? (
              <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
                <CardContent className="p-12 text-center space-y-3">
                  <Target className="w-16 h-16 text-green-300 dark:text-green-700 mx-auto" />
                  <p className="text-slate-600 dark:text-slate-400">
                    Add your first habit to get started on your journey
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {habits.map((habit) => (
                  <Card key={habit.id} className="group hover:shadow-xl transition-all bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <Button
                          size="icon"
                          variant={habit.completedToday ? "default" : "outline"}
                          onClick={() => toggleHabit(habit.id)}
                          className={`flex-shrink-0 ${habit.completedToday ? "bg-green-600 hover:bg-green-700" : ""}`}
                        >
                          <Check className="w-5 h-5" />
                        </Button>
                        
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-semibold text-slate-900 dark:text-white truncate">
                              {habit.name}
                            </h4>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Badge variant="secondary" className="flex items-center gap-1">
                                <Flame className="w-3 h-3 text-orange-500" />
                                {habit.streak} days
                              </Badge>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => deleteHabit(habit.id)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20 h-8 w-8"
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </Button>
                            </div>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            Goal: {habit.goal}
                          </p>
                          <div className="space-y-1">
                            <Progress value={(habit.streak / 30) * 100} className="h-2" />
                            <p className="text-xs text-slate-500">
                              {habit.streak}/30 days to master
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {habits.length > 0 && completedToday === habits.length && (
            <Card className="bg-gradient-to-br from-green-500 to-emerald-500 text-white shadow-2xl">
              <CardContent className="p-8 text-center space-y-3">
                <Trophy className="w-16 h-16 mx-auto" />
                <h3 className="text-2xl font-bold">Perfect Day!</h3>
                <p className="text-white/90">
                  You've completed all your habits today. Keep up the amazing work!
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
