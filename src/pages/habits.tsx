import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Target, 
  Plus,
  Check,
  Flame,
  Trophy,
  TrendingUp,
  Trash2,
  Award,
  Calendar,
  ArrowLeft
} from "lucide-react";
import { useRouter } from "next/router";

interface Habit {
  id: string;
  name: string;
  goal: string;
  streak: number;
  completedToday: boolean;
  color: string;
}

export default function HabitsPage() {
  const router = useRouter();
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
      "from-purple-400 to-violet-500",
      "from-cyan-400 to-teal-500"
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
  const completionRate = habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0;

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Habit Tracker</h1>
            <p className="text-muted-foreground text-sm mt-1">Build consistency and achieve your goals</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center mx-auto shadow-lg">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{totalStreak}</p>
              <p className="text-sm text-muted-foreground">Total Streak Days</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto shadow-lg">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{completedToday}/{habits.length}</p>
              <p className="text-sm text-muted-foreground">Completed Today</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center mx-auto shadow-lg">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{completionRate}%</p>
              <p className="text-sm text-muted-foreground">Completion Rate</p>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-lg border-2 border-brand-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Add New Habit
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Habit name (e.g., Morning Exercise, Read 30 Minutes)"
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !newGoal) {
                  document.getElementById("goal-input")?.focus();
                }
              }}
            />
            <Input
              id="goal-input"
              placeholder="Link to goal (e.g., Healthy Body, Continuous Learning)"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addHabit()}
            />
            <Button 
              onClick={addHabit} 
              disabled={!newHabit.trim()}
              className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Habit
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground">Today's Habits</h3>
            {habits.length > 0 && (
              <Button variant="outline" size="sm" className="gap-2">
                <Calendar className="w-4 h-4" />
                View Calendar
              </Button>
            )}
          </div>

          {habits.length === 0 ? (
            <Card className="border-2 border-dashed border-border">
              <CardContent className="p-12 text-center space-y-4">
                <Target className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                <div className="space-y-2">
                  <h4 className="text-lg font-semibold text-foreground">No habits yet</h4>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Add your first habit above to start building better routines and achieving your goals
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {habits.map((habit) => (
                <Card key={habit.id} className="group hover:shadow-xl transition-all overflow-hidden">
                  {/* Add cover image */}
                  <div className="relative h-32 overflow-hidden">
                    <img
                      src={`https://images.unsplash.com/photo-${getHabitCoverImage(habit.name)}?w=800&q=80&fit=crop`}
                      alt={habit.name}
                      className="w-full h-full object-cover opacity-40 group-hover:opacity-60 group-hover:scale-110 transition-all duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent"></div>
                  </div>
                  <CardContent className="p-5 -mt-16 relative z-10">
                    <div className="flex items-center gap-4">
                      <Button
                        size="icon"
                        variant={habit.completedToday ? "default" : "outline"}
                        onClick={() => toggleHabit(habit.id)}
                        className={`flex-shrink-0 h-12 w-12 ${
                          habit.completedToday 
                            ? "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg" 
                            : "border-2 bg-background/80 backdrop-blur-sm"
                        }`}
                      >
                        <Check className={`w-6 h-6 ${habit.completedToday ? "text-white" : ""}`} />
                      </Button>
                      
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-semibold text-lg text-foreground truncate">
                            {habit.name}
                          </h4>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Badge className="bg-gradient-to-r from-orange-400 to-red-500 text-white border-0 gap-1 shadow-md">
                              <Flame className="w-3 h-3" />
                              {habit.streak}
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
                        
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Target className="w-3 h-3" />
                          Goal: {habit.goal}
                        </p>
                        
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Progress to mastery</span>
                            <span className="font-medium">{habit.streak}/30 days</span>
                          </div>
                          <Progress value={(habit.streak / 30) * 100} className="h-2" />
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
          <Card className="bg-gradient-to-br from-green-600 to-emerald-600 text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-8 text-center space-y-4 relative">
              <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center mx-auto ring-4 ring-white/30">
                <Trophy className="w-10 h-10 text-white" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Perfect Day Achieved!</h3>
                <p className="text-white/90 max-w-md mx-auto">
                  You've completed all your habits today. This consistency is what builds extraordinary lives. Keep going! 🎉
                </p>
              </div>
              <Badge className="bg-white/20 hover:bg-white/30 text-white border-white/30">
                <Award className="w-4 h-4 mr-1" />
                Daily Champion
              </Badge>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}

// Helper function to get cover images for habits
function getHabitCoverImage(habitName: string): string {
  const lowerName = habitName.toLowerCase();
  
  // Meditation/Mindfulness habits
  if (lowerName.includes('meditat') || lowerName.includes('mindful')) {
    return '1506126613408-eca07ce68773';
  }
  // Exercise/Fitness habits
  if (lowerName.includes('exercise') || lowerName.includes('workout') || lowerName.includes('gym') || lowerName.includes('run')) {
    return '1517836357463-d25dfeac3438';
  }
  // Reading habits
  if (lowerName.includes('read') || lowerName.includes('book')) {
    return '1512820790803-83ca734da794';
  }
  // Journaling/Writing habits
  if (lowerName.includes('journal') || lowerName.includes('write') || lowerName.includes('gratitude')) {
    return '1499209974431-9dddcece7f88';
  }
  // Health/Nutrition habits
  if (lowerName.includes('water') || lowerName.includes('eat') || lowerName.includes('health') || lowerName.includes('nutrition')) {
    return '1490645935967-10de6ba17061';
  }
  // Sleep habits
  if (lowerName.includes('sleep') || lowerName.includes('rest')) {
    return '1541781774459-bb2af2f05b55';
  }
  // Learning habits
  if (lowerName.includes('learn') || lowerName.includes('study') || lowerName.includes('course')) {
    return '1503676260728-1c00da094a0b';
  }
  
  // Default inspiring image
  return '1518531933037-91b2f5f229cc';
}
