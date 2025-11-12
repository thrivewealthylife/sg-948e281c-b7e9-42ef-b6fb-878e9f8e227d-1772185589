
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
  ArrowLeft,
  Loader2
} from "lucide-react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { habitsService } from "@/services/habitsService";
import type { Database } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";

type Habit = Database["public"]["Tables"]["habits"]["Row"];
type HabitWithStatus = Habit & { completedToday: boolean };

export default function HabitsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [habits, setHabits] = useState<HabitWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingHabit, setSavingHabit] = useState(false);
  const [newHabit, setNewHabit] = useState("");
  const [newGoal, setNewGoal] = useState("");

  // Load habits on mount
  useEffect(() => {
    if (user) {
      loadHabits();
    }
  }, [user]);

  const loadHabits = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const habitsData = await habitsService.getHabitsWithTodayStatus(user.id);
      setHabits(habitsData);
    } catch (error) {
      console.error("Error loading habits:", error);
      toast({
        title: "Error loading habits",
        description: "Please try refreshing the page",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addHabit = async () => {
    if (!newHabit.trim() || !user) return;
    
    try {
      setSavingHabit(true);
      
      const colors = [
        "from-blue-400 to-indigo-500",
        "from-rose-400 to-pink-500",
        "from-green-400 to-emerald-500",
        "from-amber-400 to-orange-500",
        "from-purple-400 to-violet-500",
        "from-cyan-400 to-teal-500"
      ];
      
      const newHabitData = {
        user_id: user.id,
        title: newHabit,
        description: newGoal || "Personal growth",
        frequency: "daily" as const,
        color: colors[Math.floor(Math.random() * colors.length)],
        is_active: true,
        is_archived: false,
      };
      
      const createdHabit = await habitsService.createHabit(newHabitData);
      
      setHabits([{ ...createdHabit, completedToday: false }, ...habits]);
      setNewHabit("");
      setNewGoal("");
      
      toast({
        title: "Habit created!",
        description: `"${createdHabit.title}" has been added to your tracker`,
      });
    } catch (error) {
      console.error("Error creating habit:", error);
      toast({
        title: "Error creating habit",
        description: "Please try again",
        variant: "destructive",
      });
    } finally {
      setSavingHabit(false);
    }
  };

  const toggleHabit = async (habitId: string) => {
    if (!user) return;
    
    try {
      const result = await habitsService.toggleHabitCompletion(habitId, user.id);
      
      // Update local state
      setHabits(habits.map(habit => {
        if (habit.id === habitId) {
          return {
            ...habit,
            completedToday: result.completed,
            // Streak will be updated on next load or we can fetch it
          };
        }
        return habit;
      }));

      // Reload habits to get updated streak
      await loadHabits();
      
      if (result.completed) {
        toast({
          title: "Great job! 🎉",
          description: "Habit completed for today",
        });
      }
    } catch (error) {
      console.error("Error toggling habit:", error);
      toast({
        title: "Error updating habit",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const deleteHabit = async (habitId: string, habitTitle: string) => {
    if (!confirm(`Are you sure you want to delete "${habitTitle}"? This action cannot be undone.`)) {
      return;
    }
    
    try {
      await habitsService.deleteHabit(habitId);
      setHabits(habits.filter(h => h.id !== habitId));
      
      toast({
        title: "Habit deleted",
        description: `"${habitTitle}" has been removed`,
      });
    } catch (error) {
      console.error("Error deleting habit:", error);
      toast({
        title: "Error deleting habit",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  // Calculate stats
  const totalStreak = habits.reduce((sum, h) => sum + (h.current_streak || 0), 0);
  const completedToday = habits.filter(h => h.completedToday).length;
  const completionRate = habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0;

  if (!user) {
    return (
      <AppLayout hideTopMenu>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="max-w-md w-full mx-4">
            <CardContent className="pt-6 text-center space-y-4">
              <Target className="w-16 h-16 text-muted-foreground mx-auto" />
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Sign in to track habits</h3>
                <p className="text-sm text-muted-foreground">
                  Create an account to start building better habits
                </p>
              </div>
              <Button onClick={() => router.push("/login")} className="w-full">
                Sign In
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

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

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
          </div>
        ) : (
          <>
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
                  disabled={savingHabit}
                />
                <Input
                  id="goal-input"
                  placeholder="Link to goal (e.g., Healthy Body, Continuous Learning)"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addHabit()}
                  disabled={savingHabit}
                />
                <Button 
                  onClick={addHabit} 
                  disabled={!newHabit.trim() || savingHabit}
                  className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
                >
                  {savingHabit ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Habit
                    </>
                  )}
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
                      <div className="relative h-32 overflow-hidden">
                        <img
                          src={`https://images.unsplash.com/photo-${getHabitCoverImage(habit.title)}?w=800&q=80&fit=crop`}
                          alt={habit.title}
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
                                {habit.title}
                              </h4>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <Badge className="bg-gradient-to-r from-orange-400 to-red-500 text-white border-0 gap-1 shadow-md">
                                  <Flame className="w-3 h-3" />
                                  {habit.current_streak || 0}
                                </Badge>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => deleteHabit(habit.id, habit.title)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20 h-8 w-8"
                                >
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                </Button>
                              </div>
                            </div>
                            
                            {habit.description && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <Target className="w-3 h-3" />
                                Goal: {habit.description}
                              </p>
                            )}
                            
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Progress to mastery</span>
                                <span className="font-medium">{habit.current_streak || 0}/30 days</span>
                              </div>
                              <Progress value={((habit.current_streak || 0) / 30) * 100} className="h-2" />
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
          </>
        )}
      </div>
    </AppLayout>
  );
}

// Helper function to get cover images for habits
function getHabitCoverImage(habitTitle: string): string {
  const lowerName = habitTitle.toLowerCase();
  
  if (lowerName.includes("meditat") || lowerName.includes("mindful")) {
    return "1506126613408-eca07ce68773";
  }
  if (lowerName.includes("exercise") || lowerName.includes("workout") || lowerName.includes("gym") || lowerName.includes("run")) {
    return "1517836357463-d25dfeac3438";
  }
  if (lowerName.includes("read") || lowerName.includes("book")) {
    return "1512820790803-83ca734da794";
  }
  if (lowerName.includes("journal") || lowerName.includes("write") || lowerName.includes("gratitude")) {
    return "1499209974431-9dddcece7f88";
  }
  if (lowerName.includes("water") || lowerName.includes("eat") || lowerName.includes("health") || lowerName.includes("nutrition")) {
    return "1490645935967-10de6ba17061";
  }
  if (lowerName.includes("sleep") || lowerName.includes("rest")) {
    return "1541781774459-bb2af2f05b55";
  }
  if (lowerName.includes("learn") || lowerName.includes("study") || lowerName.includes("course")) {
    return "1503676260728-1c00da094a0b";
  }
  
  return "1518531933037-91b2f5f229cc";
}
