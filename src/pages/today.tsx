
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { 
  Sparkles, 
  Brain, 
  Heart,
  Clock,
  Play,
  Star,
  TrendingUp,
  Flame,
  Crown,
  ArrowRight,
  Zap
} from "lucide-react";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { pillarsService } from "@/services/pillarsService";
import type { Database } from "@/integrations/supabase/types";

type UserGoal = Database["public"]["Tables"]["user_goals"]["Row"];
type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

export default function TodayPage() {
  const { user, profile, hasAccess } = useAuth();
  const router = useRouter();
  const [userGoals, setUserGoals] = useState<UserGoal | null>(null);
  const [primaryPillar, setPrimaryPillar] = useState<Pillar | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);

  useEffect(() => {
    if (!user) {
      router.push("/welcome");
      return;
    }

    loadTodayData();
  }, [user, router]);

  const loadTodayData = async () => {
    if (!user) return;

    try {
      const [goals, streak] = await Promise.all([
        userGoalsService.getUserGoals(user.id),
        progressService.calculateStreak(user.id)
      ]);

      setUserGoals(goals);
      setCurrentStreak(streak);

      if (goals?.primary_focus_pillar_id) {
        const pillars = await pillarsService.getAllPillars();
        const pillar = pillars.find(p => p.id === goals.primary_focus_pillar_id);
        setPrimaryPillar(pillar || null);
      }
    } catch (error) {
      console.error("Error loading today's data:", error);
    }
  };

  if (!user) return null;

  const today = new Date().toLocaleDateString("en-US", { 
    weekday: "long", 
    month: "long", 
    day: "numeric" 
  });

  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? "Good morning" : currentHour < 18 ? "Good afternoon" : "Good evening";

  const meditationDurations = [
    {
      duration: "Under 5 min",
      title: "Quick Reset",
      description: "Perfect for a busy day",
      icon: Zap,
      color: "from-blue-400 to-cyan-500",
      href: "/meditation?duration=5"
    },
    {
      duration: "Under 10 min",
      title: "Deep Breath",
      description: "Find your center",
      icon: Brain,
      color: "from-indigo-400 to-purple-500",
      href: "/meditation?duration=10"
    },
    {
      duration: "Under 20 min",
      title: "Full Journey",
      description: "Complete transformation",
      icon: Sparkles,
      color: "from-violet-400 to-fuchsia-500",
      href: "/meditation?duration=20"
    }
  ];

  const aiRecommendations = [
    {
      title: "Morning Abundance Affirmation",
      description: "Start your day with powerful intentions",
      type: "Affirmation",
      href: "/affirmations?collection=abundance",
      icon: Sparkles
    },
    {
      title: "Gratitude Practice",
      description: "Reflect on what you're grateful for today",
      type: "Gratitude",
      href: "/gratitude",
      icon: Heart
    },
    {
      title: "Success Visualization",
      description: "See yourself achieving your goals",
      type: "Visualization",
      href: "/visualization?collection=success",
      icon: Star
    }
  ];

  const dailyShorts = [
    {
      message: "Your thoughts create your reality. Choose them wisely.",
      author: "TWL Wisdom"
    },
    {
      message: "Abundance is not something we acquire, it is something we tune into.",
      author: "Wayne Dyer"
    },
    {
      message: "The only impossible journey is the one you never begin.",
      author: "Tony Robbins"
    }
  ];

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {greeting}, {profile?.full_name?.split(" ")[0]}! ✨
            </h1>
            <p className="text-muted-foreground mt-1">{today}</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="gap-2 px-4 py-2">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="font-semibold">{currentStreak} Day Streak</span>
            </Badge>
          </div>
        </div>

        {primaryPillar && (
          <Card className="border-2 border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-xl">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-xl text-4xl">
                  {primaryPillar.icon}
                </div>
                <div className="flex-1 text-center md:text-left space-y-2">
                  <Badge variant="secondary" className="bg-brand-primary/20 text-brand-primary mb-2">
                    Today's Focus
                  </Badge>
                  <h2 className="text-2xl font-bold text-foreground">
                    {primaryPillar.name}
                  </h2>
                  <p className="text-muted-foreground">
                    Your personalized program for transformation and growth
                  </p>
                </div>
                <Link href="/ai-coach">
                  <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg min-w-[160px]">
                    <Play className="w-5 h-5 mr-2" />
                    Start Session
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <Brain className="w-6 h-6 text-brand-primary" />
                Your Meditation for Today
              </h2>
              <p className="text-sm text-muted-foreground mt-1">Choose the duration that fits your schedule</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {meditationDurations.map((meditation, index) => {
              const Icon = meditation.icon;
              return (
                <Link key={index} href={meditation.href}>
                  <Card className="group hover:shadow-2xl transition-all cursor-pointer border-2 hover:border-brand-primary/50 h-full overflow-hidden">
                    {/* Add cover image */}
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={`https://images.unsplash.com/photo-${
                          meditation.duration === "Under 5 min" 
                            ? "1506126613408-eca07ce68773" // Quick zen
                            : meditation.duration === "Under 10 min"
                            ? "1545389336-cf090694435e" // Deep meditation
                            : "1499209974431-9dddcece7f88" // Full journey
                        }?w=800&q=80&fit=crop`}
                        alt={meditation.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                      <div className={`absolute bottom-4 left-4 w-12 h-12 rounded-xl bg-gradient-to-br ${meditation.color} flex items-center justify-center shadow-lg`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <CardContent className="p-6 space-y-4">
                      <div className="space-y-2">
                        <Badge variant="outline" className="text-xs">
                          <Clock className="w-3 h-3 mr-1" />
                          {meditation.duration}
                        </Badge>
                        <h3 className="text-xl font-bold text-foreground group-hover:text-brand-primary transition-colors">
                          {meditation.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {meditation.description}
                        </p>
                      </div>
                      <Button className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                        Begin Meditation
                      </Button>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-brand-primary" />
              TWL-AI's Recommendations for {profile?.full_name?.split(" ")[0]}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Personalized practices based on your journey</p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {aiRecommendations.map((rec, index) => {
              const Icon = rec.icon;
              const coverImages = [
                "photo-1518531933037-91b2f5f229cc", // Affirmation
                "photo-1499209974431-9dddcece7f88", // Gratitude  
                "photo-1506126613408-eca07ce68773"  // Visualization
              ];
              return (
                <Link key={index} href={rec.href}>
                  <Card className="group hover:shadow-lg transition-all cursor-pointer border-2 hover:border-brand-primary/30 overflow-hidden">
                    {/* Add cover image */}
                    <div className="relative h-32 overflow-hidden">
                      <img
                        src={`https://images.unsplash.com/${coverImages[index]}?w=600&q=80&fit=crop`}
                        alt={rec.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    </div>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center -mt-8 relative z-10 border-4 border-background shadow-lg">
                          <Icon className="w-6 h-6 text-brand-primary" />
                        </div>
                        <Badge variant="outline" className="text-xs">{rec.type}</Badge>
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-semibold text-foreground group-hover:text-brand-primary transition-colors">
                          {rec.title}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {rec.description}
                        </p>
                      </div>
                      <div className="pt-2">
                        <Button variant="ghost" size="sm" className="w-full group-hover:bg-muted">
                          Try Now
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-brand-primary" />
              <h3 className="text-lg font-bold text-foreground">Favorites</h3>
            </div>
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                Your favorite practices will appear here
              </p>
              <Link href="/explore">
                <Button variant="outline">
                  Explore Practices
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-brand-primary" />
              Daily Shorts
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Wisdom to inspire your day</p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {dailyShorts.map((short, index) => {
              const shortCoverImages = [
                "photo-1519834785169-98be25ec3f84", // Wisdom 1
                "photo-1506126613408-eca07ce68773", // Wisdom 2
                "photo-1499209974431-9dddcece7f88"  // Wisdom 3
              ];
              return (
                <Card key={index} className="bg-gradient-to-br from-muted/50 to-muted border-2 overflow-hidden group hover:shadow-xl transition-all">
                  {/* Add cover image */}
                  <div className="relative h-32 overflow-hidden">
                    <img
                      src={`https://images.unsplash.com/${shortCoverImages[index]}?w=600&q=80&fit=crop`}
                      alt="Daily wisdom"
                      className="w-full h-full object-cover opacity-40 group-hover:opacity-60 group-hover:scale-110 transition-all duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent"></div>
                  </div>
                  <CardContent className="p-6 -mt-8 relative z-10">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-lg">
                        <Sparkles className="w-5 h-5 text-white" />
                      </div>
                      <p className="text-sm font-medium text-foreground leading-relaxed italic">
                        "{short.message}"
                      </p>
                      <p className="text-xs text-muted-foreground">— {short.author}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {profile?.plan === "free" && (
          <Card className="border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5 shadow-xl">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-xl">
                  <Crown className="w-10 h-10 text-white" />
                </div>
                <div className="flex-1 text-center md:text-left space-y-2">
                  <h3 className="text-2xl font-bold text-foreground">Unlock Premium Features</h3>
                  <p className="text-muted-foreground">
                    Access unlimited meditations, personalized AI coaching, advanced visualizations, and exclusive content designed for your transformation journey.
                  </p>
                </div>
                <Link href="/settings">
                  <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg min-w-[160px]">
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
