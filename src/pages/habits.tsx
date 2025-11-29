import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { 
  Target, 
  Plus,
  Check,
  Flame,
  Trophy,
  TrendingUp,
  Trash2,
  Award,
  ArrowLeft,
  Loader2,
  Repeat,
  Calendar,
  Sun,
  Sunset,
  Moon,
  Heart,
  Brain,
  Book,
  DollarSign,
  Dumbbell,
  Sparkles,
  Coffee,
  BedDouble,
  Activity,
  Wind,
  Bell,
  X,
  ChevronRight
} from "lucide-react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { habitsService } from "@/services/habitsService";
import type { Database } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";

type Habit = Database["public"]["Tables"]["habits"]["Row"];
type HabitWithStatus = Habit & { completedToday: boolean };

// Habit Categories with images
const HABIT_CATEGORIES = [
  {
    id: "morning-routine",
    title: "Morning Routine",
    icon: Coffee,
    image: "1495364141340-53861afd1e26",
    color: "from-amber-400 to-orange-500",
    description: "Start your day right"
  },
  {
    id: "nighttime-rituals",
    title: "Nighttime Rituals",
    icon: BedDouble,
    image: "1541781774459-bb2af2f05b55",
    color: "from-indigo-400 to-purple-500",
    description: "Wind down peacefully"
  },
  {
    id: "healthy-body",
    title: "Healthy Body",
    icon: Activity,
    image: "1517836357463-d25dfeac3438",
    color: "from-green-400 to-emerald-500",
    description: "Physical wellness"
  },
  {
    id: "stress-relief",
    title: "Stress Relief",
    icon: Wind,
    image: "1506126613408-eca07ce68773",
    color: "from-cyan-400 to-blue-500",
    description: "Find your calm"
  },
  {
    id: "mindful-self-care",
    title: "Mindful Self-Care",
    icon: Heart,
    image: "1544551763-46a013bb70d5",
    color: "from-rose-400 to-pink-500",
    description: "Nurture yourself"
  },
  {
    id: "learn",
    title: "Learn",
    icon: Book,
    image: "1503676260728-1c00da094a0b",
    color: "from-blue-400 to-indigo-500",
    description: "Expand your mind"
  },
  {
    id: "personal-finance",
    title: "Personal Finance",
    icon: DollarSign,
    image: "1579621970795-87facc2f976d",
    color: "from-yellow-400 to-amber-500",
    description: "Build wealth"
  },
  {
    id: "staying-fit",
    title: "Staying Fit",
    icon: Dumbbell,
    image: "1517836357463-d25dfeac3438",
    color: "from-purple-400 to-violet-500",
    description: "Stay active"
  }
];

// Trending habits by category
const TRENDING_HABITS: Record<string, Array<{ name: string; description: string; icon: any }>> = {
  "morning-routine": [
    { name: "Morning Meditation", description: "5-10 minutes of mindfulness", icon: Brain },
    { name: "Gratitude Practice", description: "Write 3 things you're grateful for", icon: Heart },
    { name: "Morning Exercise", description: "Start your day with movement", icon: Dumbbell },
    { name: "Healthy Breakfast", description: "Fuel your body right", icon: Coffee },
    { name: "Goal Review", description: "Review your daily intentions", icon: Target },
    { name: "Cold Shower", description: "Boost energy and alertness", icon: Activity }
  ],
  "nighttime-rituals": [
    { name: "Evening Meditation", description: "Wind down mindfully", icon: Brain },
    { name: "Journaling", description: "Reflect on your day", icon: Book },
    { name: "Reading", description: "Read before bed", icon: Book },
    { name: "Gentle Stretching", description: "Release tension", icon: Activity },
    { name: "Digital Detox", description: "No screens 1 hour before bed", icon: Moon },
    { name: "Gratitude Reflection", description: "End day with appreciation", icon: Heart }
  ],
  "healthy-body": [
    { name: "Drink Water", description: "Stay hydrated throughout day", icon: Activity },
    { name: "Healthy Meals", description: "Nutritious eating", icon: Heart },
    { name: "Take Vitamins", description: "Daily supplements", icon: Sparkles },
    { name: "Walk Outside", description: "Get fresh air and movement", icon: Sun },
    { name: "Stretch Breaks", description: "Regular body movement", icon: Activity },
    { name: "Sleep 8 Hours", description: "Quality rest", icon: Moon }
  ],
  "stress-relief": [
    { name: "Meditation", description: "Calm your mind", icon: Brain },
    { name: "Deep Breathing", description: "Practice breathwork", icon: Wind },
    { name: "Visualization", description: "Guided imagery", icon: Sparkles },
    { name: "Nature Walk", description: "Connect with outdoors", icon: Sun },
    { name: "Gentle Yoga", description: "Mind-body practice", icon: Activity },
    { name: "Music Therapy", description: "Soothing sounds", icon: Heart }
  ],
  "mindful-self-care": [
    { name: "Practice Affirmations", description: "Positive self-talk", icon: Heart },
    { name: "Self-Compassion", description: "Be kind to yourself", icon: Heart },
    { name: "Mindful Moments", description: "Present awareness", icon: Brain },
    { name: "Creative Expression", description: "Art, music, writing", icon: Sparkles },
    { name: "Connect with Loved Ones", description: "Quality relationships", icon: Heart },
    { name: "Digital Boundaries", description: "Healthy tech habits", icon: Wind }
  ],
  "learn": [
    { name: "Read Daily", description: "Books, articles, learning", icon: Book },
    { name: "Online Course", description: "Skill development", icon: Book },
    { name: "Practice New Skill", description: "Deliberate practice", icon: Brain },
    { name: "Language Learning", description: "Study new language", icon: Book },
    { name: "Podcast Learning", description: "Educational content", icon: Brain },
    { name: "Write & Reflect", description: "Document learnings", icon: Book }
  ],
  "personal-finance": [
    { name: "Track Expenses", description: "Monitor spending", icon: DollarSign },
    { name: "Save Money", description: "Put aside savings", icon: DollarSign },
    { name: "Budget Review", description: "Check financial goals", icon: Target },
    { name: "Invest", description: "Build wealth", icon: TrendingUp },
    { name: "Learn Finance", description: "Financial education", icon: Book },
    { name: "No Impulse Buying", description: "Mindful spending", icon: DollarSign }
  ],
  "staying-fit": [
    { name: "Workout", description: "Exercise session", icon: Dumbbell },
    { name: "Run or Jog", description: "Cardio activity", icon: Activity },
    { name: "Strength Training", description: "Build muscle", icon: Dumbbell },
    { name: "Yoga Practice", description: "Flexibility & strength", icon: Activity },
    { name: "Sports Activity", description: "Play sports", icon: Activity },
    { name: "Active Rest Day", description: "Light movement", icon: Sun }
  ]
};

export default function HabitsPage() {
  const router = useRouter();
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  
  const [habits, setHabits] = useState<HabitWithStatus[]>([]);
  const [loading, setLoading] = useState(true);

  // Multi-step dialog state
  const [showAddHabitDialog, setShowAddHabitDialog] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<typeof HABIT_CATEGORIES[0] | null>(null);
  const [selectedHabit, setSelectedHabit] = useState<typeof TRENDING_HABITS[string][0] | null>(null);

  // Configuration state
  const [habitConfig, setHabitConfig] = useState({
    frequency: "daily" as "daily" | "weekly" | "monthly",
    repeatDaily: true,
    dailyTiming: [] as string[],
    hasEndDate: false,
    endDate: "",
    targetAmount: "",
    reminderEnabled: false,
    reminderTime: "09:00"
  });

  const [savingHabit, setSavingHabit] = useState(false);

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

  const resetDialog = () => {
    setCurrentStep(1);
    setSelectedCategory(null);
    setSelectedHabit(null);
    setHabitConfig({
      frequency: "daily",
      repeatDaily: true,
      dailyTiming: [],
      hasEndDate: false,
      endDate: "",
      targetAmount: "",
      reminderEnabled: false,
      reminderTime: "09:00"
    });
  };

  const handleCategorySelect = (category: typeof HABIT_CATEGORIES[0]) => {
    setSelectedCategory(category);
    setCurrentStep(2);
  };

  const handleHabitSelect = (habit: typeof TRENDING_HABITS[string][0]) => {
    setSelectedHabit(habit);
    setCurrentStep(3);
  };

  const toggleDailyTiming = (timing: string) => {
    setHabitConfig(prev => ({
      ...prev,
      dailyTiming: prev.dailyTiming.includes(timing)
        ? prev.dailyTiming.filter(t => t !== timing)
        : [...prev.dailyTiming, timing]
    }));
  };

  const handleCreateHabit = async () => {
    if (!user || !selectedCategory || !selectedHabit) return;
    
    try {
      setSavingHabit(true);
      
      const newHabitData = {
        user_id: user.id,
        title: selectedHabit.name,
        description: `${selectedCategory.title} - ${selectedHabit.description}`,
        frequency: habitConfig.frequency,
        color: selectedCategory.color,
        is_active: true,
      };
      
      const createdHabit = await habitsService.createHabit(newHabitData);
      
      setHabits([{ ...createdHabit, completedToday: false }, ...habits]);
      
      toast({
        title: "Habit created! 🎉",
        description: `"${createdHabit.title}" has been added to your tracker`,
      });

      setShowAddHabitDialog(false);
      resetDialog();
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
      
      setHabits(habits.map(habit => {
        if (habit.id === habitId) {
          return {
            ...habit,
            completedToday: result.completed,
          };
        }
        return habit;
      }));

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
    if (!confirm(`Are you sure you want to delete "${habitTitle}"?`)) {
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
  const longestStreak = Math.max(...habits.map(h => h.longest_streak || 0), 0);

  // Categorize habits by frequency
  const categorizedHabits = habits.reduce((acc, habit) => {
    const category = habit.frequency.charAt(0).toUpperCase() + habit.frequency.slice(1);
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(habit);
    return acc;
  }, {} as Record<string, HabitWithStatus[]>);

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
      <div className="min-h-screen pb-32 lg:pb-6">
        {/* Hero Header */}
        <div className="relative h-[35vh] md:h-[40vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-400"></div>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-96 h-96 bg-green-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
            <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-teal-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
          </div>
          
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/20"></div>
          
          <div className="relative h-full flex flex-col justify-center px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto w-full">
              <button
                onClick={() => router.back()}
                className="mb-4 hover:bg-white/10 rounded-lg p-2 -ml-2 transition-colors inline-flex items-center text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              
              <div className="space-y-4">
                <Badge className="bg-white/25 text-white border-0 backdrop-blur-md hover:bg-white/35 transition-all text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 shadow-lg">
                  <Target className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 fill-current" />
                  Habit Tracker
                </Badge>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight drop-shadow-lg">
                  Build Better Habits
                </h1>
                <p className="text-base sm:text-lg text-white/95 max-w-2xl leading-relaxed drop-shadow">
                  Track your daily progress and achieve your goals
                </p>
              </div>
            </div>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 100L48 95C96 90 192 80 288 75C384 70 480 70 576 72.5C672 75 768 80 864 77.5C960 75 1056 65 1152 62.5C1248 60 1344 65 1392 67.5L1440 70V100H1392C1344 100 1248 100 1152 100C1056 100 960 100 864 100C768 100 672 100 576 100C480 100 384 100 288 100C192 100 96 100 48 100H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-8 sm:-mt-12 relative z-10 mb-8">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
            </div>
          ) : (
            <>
              {/* Condensed Stats Dashboard */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                <Card className="shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4 text-center space-y-1">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center mx-auto shadow-md">
                      <Flame className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl font-bold text-foreground">{totalStreak}</p>
                    <p className="text-xs text-muted-foreground">Total Streak</p>
                  </CardContent>
                </Card>
                
                <Card className="shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4 text-center space-y-1">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto shadow-md">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl font-bold text-foreground">{completedToday}/{habits.length}</p>
                    <p className="text-xs text-muted-foreground">Today</p>
                  </CardContent>
                </Card>
                
                <Card className="shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4 text-center space-y-1">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center mx-auto shadow-md">
                      <Trophy className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl font-bold text-foreground">{completionRate}%</p>
                    <p className="text-xs text-muted-foreground">Rate</p>
                  </CardContent>
                </Card>
                
                <Card className="shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4 text-center space-y-1">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-400 to-violet-500 flex items-center justify-center mx-auto shadow-md">
                      <Award className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl font-bold text-foreground">{longestStreak}</p>
                    <p className="text-xs text-muted-foreground">Best Streak</p>
                  </CardContent>
                </Card>
              </div>

              {/* Add New Habit Button */}
              <Card className="shadow-lg border-2 border-brand-primary/20 mb-6">
                <CardContent className="p-4">
                  <Button
                    onClick={() => setShowAddHabitDialog(true)}
                    className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg h-14 text-lg"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Add New Habit
                  </Button>
                </CardContent>
              </Card>

              {/* Categorized Habits with Carousels */}
              {habits.length === 0 ? (
                <Card className="border-2 border-dashed border-border">
                  <CardContent className="p-12 text-center space-y-4">
                    <Target className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                    <div className="space-y-2">
                      <h4 className="text-lg font-semibold text-foreground">No habits yet</h4>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">
                        Click "Add New Habit" to start building better routines
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-8">
                  {Object.entries(categorizedHabits).map(([category, categoryHabits]) => (
                    <div key={category} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                          <Repeat className="w-6 h-6" />
                          {category} Habits
                          <Badge variant="secondary" className="text-xs">
                            {categoryHabits.length}
                          </Badge>
                        </h2>
                      </div>

                      <Carousel
                        opts={{
                          align: "start",
                          loop: false,
                        }}
                        className="w-full"
                      >
                        <CarouselContent className="-ml-2 md:-ml-4">
                          {categoryHabits.map((habit) => (
                            <CarouselItem
                              key={habit.id}
                              className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/4"
                            >
                              <Card className="group hover:shadow-xl transition-all h-full border-2 hover:border-brand-primary/30">
                                <div className="relative h-32 overflow-hidden">
                                  <img
                                    src={`https://images.unsplash.com/photo-${getHabitCoverImage(habit.title)}?w=800&q=80&fit=crop`}
                                    alt={habit.title}
                                    className="w-full h-full object-cover opacity-40 group-hover:opacity-60 group-hover:scale-110 transition-all duration-500"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent"></div>
                                </div>
                                
                                <CardContent className="p-4 -mt-16 relative z-10">
                                  <div className="flex items-start gap-3">
                                    <Button
                                      size="icon"
                                      variant={habit.completedToday ? "default" : "outline"}
                                      onClick={() => toggleHabit(habit.id)}
                                      className={`flex-shrink-0 h-11 w-11 ${
                                        habit.completedToday 
                                          ? "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg" 
                                          : "border-2 bg-background/80 backdrop-blur-sm"
                                      }`}
                                    >
                                      <Check className={`w-5 h-5 ${habit.completedToday ? "text-white" : ""}`} />
                                    </Button>
                                    
                                    <div className="flex-1 min-w-0 space-y-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <h4 className="font-semibold text-base text-foreground truncate">
                                          {habit.title}
                                        </h4>
                                        <div className="flex items-center gap-1 flex-shrink-0">
                                          <Badge className="bg-gradient-to-r from-orange-400 to-red-500 text-white border-0 gap-1 shadow-md">
                                            <Flame className="w-3 h-3" />
                                            {habit.current_streak || 0}
                                          </Badge>
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => deleteHabit(habit.id, habit.title)}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20 h-7 w-7"
                                          >
                                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                          </Button>
                                        </div>
                                      </div>
                                      
                                      {habit.description && (
                                        <p className="text-xs text-muted-foreground flex items-center gap-1 line-clamp-1">
                                          <Target className="w-3 h-3 flex-shrink-0" />
                                          {habit.description}
                                        </p>
                                      )}
                                      
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                          <span>Progress</span>
                                          <span className="font-medium">{habit.current_streak || 0}/30</span>
                                        </div>
                                        <Progress value={((habit.current_streak || 0) / 30) * 100} className="h-1.5" />
                                      </div>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            </CarouselItem>
                          ))}
                        </CarouselContent>
                        <div className="flex items-center justify-center gap-2 mt-4">
                          <CarouselPrevious className="relative left-0 translate-y-0" />
                          <CarouselNext className="relative right-0 translate-y-0" />
                        </div>
                      </Carousel>
                    </div>
                  ))}
                </div>
              )}

              {/* Perfect Day Achievement */}
              {habits.length > 0 && completedToday === habits.length && (
                <Card className="bg-gradient-to-br from-green-600 to-emerald-600 text-white shadow-2xl overflow-hidden relative mt-8">
                  <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
                  <CardContent className="p-8 text-center space-y-4 relative">
                    <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center mx-auto ring-4 ring-white/30">
                      <Trophy className="w-10 h-10 text-white" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-bold">Perfect Day Achieved!</h3>
                      <p className="text-white/90 max-w-md mx-auto">
                        You've completed all your habits today. Keep up the amazing work! 🎉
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
      </div>

      {/* Multi-Step Add Habit Dialog */}
      <Dialog open={showAddHabitDialog} onOpenChange={(open) => {
        if (!open) resetDialog();
        setShowAddHabitDialog(open);
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              {currentStep === 1 && "Choose a Category"}
              {currentStep === 2 && "Select a Habit"}
              {currentStep === 3 && "Configure Your Habit"}
            </DialogTitle>
            <DialogDescription>
              {currentStep === 1 && "Pick a category that aligns with your goals"}
              {currentStep === 2 && `Popular ${selectedCategory?.title} habits`}
              {currentStep === 3 && "Customize frequency, timing, and reminders"}
            </DialogDescription>
          </DialogHeader>

          {/* Step 1: Category Selection */}
          {currentStep === 1 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-6">
              {HABIT_CATEGORIES.map((category) => {
                const Icon = category.icon;
                return (
                  <button
                    key={category.id}
                    onClick={() => handleCategorySelect(category)}
                    className="group relative overflow-hidden rounded-xl aspect-square transition-all hover:scale-105 hover:shadow-2xl"
                  >
                    <img
                      src={`https://images.unsplash.com/photo-${category.image}?w=400&q=80&fit=crop`}
                      alt={category.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-70 transition-opacity"
                    />
                    <div className={`absolute inset-0 bg-gradient-to-t ${category.color} opacity-80`}></div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white">
                      <Icon className="w-10 h-10 mb-3" />
                      <h3 className="font-bold text-sm mb-1">{category.title}</h3>
                      <p className="text-xs opacity-90">{category.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 2: Trending Habits */}
          {currentStep === 2 && selectedCategory && (
            <div className="space-y-4 py-6">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep(1)}
                className="mb-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Categories
              </Button>

              <div className="grid gap-3">
                {TRENDING_HABITS[selectedCategory.id]?.map((habit) => {
                  const Icon = habit.icon;
                  return (
                    <button
                      key={habit.name}
                      onClick={() => handleHabitSelect(habit)}
                      className="flex items-center gap-4 p-4 rounded-lg border-2 border-border hover:border-brand-primary/50 hover:bg-accent transition-all text-left group"
                    >
                      <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${selectedCategory.color} flex items-center justify-center flex-shrink-0 shadow-md`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-foreground mb-1">{habit.name}</h4>
                        <p className="text-sm text-muted-foreground">{habit.description}</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-brand-primary transition-colors flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Configuration */}
          {currentStep === 3 && selectedHabit && (
            <div className="space-y-6 py-6">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep(2)}
                className="mb-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Habits
              </Button>

              {/* Frequency Selection */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Frequency</Label>
                <div className="grid grid-cols-3 gap-3">
                  {["daily", "weekly", "monthly"].map((freq) => (
                    <button
                      key={freq}
                      onClick={() => setHabitConfig(prev => ({ ...prev, frequency: freq as any }))}
                      className={`p-4 rounded-lg border-2 transition-all font-medium ${
                        habitConfig.frequency === freq
                          ? "border-green-500 bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg"
                          : "border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-foreground hover:border-green-500/50 hover:bg-gray-200 dark:hover:bg-gray-700"
                      }`}
                    >
                      {freq.charAt(0).toUpperCase() + freq.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Repeat Daily Toggle */}
              <div className="flex items-center justify-between p-4 rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50">
                <div className="space-y-0.5">
                  <Label className="text-base">Repeat Every Day</Label>
                  <p className="text-sm text-muted-foreground">Practice this habit daily</p>
                </div>
                <Switch
                  checked={habitConfig.repeatDaily}
                  onCheckedChange={(checked) => setHabitConfig(prev => ({ ...prev, repeatDaily: checked }))}
                />
              </div>

              {/* Daily Timing */}
              {habitConfig.repeatDaily && (
                <div className="space-y-3">
                  <Label className="text-base font-semibold">Time of Day</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: "morning", label: "Morning", icon: Sun },
                      { value: "afternoon", label: "Afternoon", icon: Sunset },
                      { value: "evening", label: "Evening", icon: Moon }
                    ].map((time) => {
                      const TimeIcon = time.icon;
                      const isSelected = habitConfig.dailyTiming.includes(time.value);
                      return (
                        <button
                          key={time.value}
                          onClick={() => toggleDailyTiming(time.value)}
                          className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${
                            isSelected
                              ? "border-green-500 bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg"
                              : "border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-foreground hover:border-green-500/50 hover:bg-gray-200 dark:hover:bg-gray-700"
                          }`}
                        >
                          <TimeIcon className="w-6 h-6" />
                          <span className="text-sm font-medium">{time.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* End Date or Amount */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Goal (Optional)</Label>
                <div className="flex items-center justify-between p-4 rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 mb-3">
                  <Label htmlFor="has-end-date">Set an end date or target</Label>
                  <Switch
                    id="has-end-date"
                    checked={habitConfig.hasEndDate}
                    onCheckedChange={(checked) => setHabitConfig(prev => ({ ...prev, hasEndDate: checked }))}
                  />
                </div>

                {habitConfig.hasEndDate && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="end-date">End Date</Label>
                      <Input
                        id="end-date"
                        type="date"
                        value={habitConfig.endDate}
                        onChange={(e) => setHabitConfig(prev => ({ ...prev, endDate: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="target-amount">Or Target Amount</Label>
                      <Input
                        id="target-amount"
                        type="number"
                        placeholder="e.g., 30 days"
                        value={habitConfig.targetAmount}
                        onChange={(e) => setHabitConfig(prev => ({ ...prev, targetAmount: e.target.value }))}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Reminder */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50">
                  <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <Label htmlFor="reminder">Get Reminder</Label>
                      <p className="text-sm text-muted-foreground">Daily notification</p>
                    </div>
                  </div>
                  <Switch
                    id="reminder"
                    checked={habitConfig.reminderEnabled}
                    onCheckedChange={(checked) => setHabitConfig(prev => ({ ...prev, reminderEnabled: checked }))}
                  />
                </div>

                {habitConfig.reminderEnabled && (
                  <div className="space-y-2">
                    <Label htmlFor="reminder-time">Reminder Time</Label>
                    <Input
                      id="reminder-time"
                      type="time"
                      value={habitConfig.reminderTime}
                      onChange={(e) => setHabitConfig(prev => ({ ...prev, reminderTime: e.target.value }))}
                    />
                  </div>
                )}
              </div>

              {/* Create Button */}
              <Button
                onClick={handleCreateHabit}
                disabled={savingHabit}
                className="w-full h-12 text-lg bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 shadow-lg"
              >
                {savingHabit ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Creating Habit...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Create Habit
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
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
