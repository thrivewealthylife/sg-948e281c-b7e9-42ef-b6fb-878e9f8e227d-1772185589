import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ImmersiveMediaPlayer } from "@/components/ImmersiveMediaPlayer";
import { Skeleton } from "@/components/ui/skeleton";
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
  Zap,
  Loader2
} from "lucide-react";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { pillarsService } from "@/services/pillarsService";
import { personalizationService } from "@/services/personalizationService";
import {
  meditationLibraryService,
  MeditationItem,
  affirmationLibraryService,
  AffirmationItem,
  quickFixLibraryService,
  QuickFixItem,
  gratitudeLibraryService,
  GratitudeItem
} from "@/services/contentLibraryService";
import type { Database } from "@/integrations/supabase/types";

type UserGoal = Database["public"]["Tables"]["user_goals"]["Row"];
type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

export default function TodayPage() {
  const { user, profile } = useAuth();
  const router = useRouter();
  
  // User data
  const [userGoals, setUserGoals] = useState<UserGoal | null>(null);
  const [primaryPillar, setPrimaryPillar] = useState<Pillar | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);
  
  // Personalized content
  const [isLoading, setIsLoading] = useState(true);
  const [todaysMeditations, setTodaysMeditations] = useState<MeditationItem[]>([]);
  const [quickResetTools, setQuickResetTools] = useState<QuickFixItem[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<(AffirmationItem | GratitudeItem | MeditationItem)[]>([]);
  
  // Player state
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerContent, setPlayerContent] = useState<any>(null);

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
      setIsLoading(true);

      // Load user-specific data
      const [goals, streak, personalizationData] = await Promise.all([
        userGoalsService.getUserGoals(user.id),
        progressService.calculateStreak(user.id),
        personalizationService.getDailyPersonalizedContent(user.id)
      ]);

      setUserGoals(goals);
      setCurrentStreak(streak);

      // Load primary pillar
      if (goals?.primary_focus_pillar_id) {
        const pillars = await pillarsService.getAllPillars();
        const pillar = pillars.find(p => p.id === goals.primary_focus_pillar_id);
        setPrimaryPillar(pillar || null);
      }

      // Load all content
      const [allMeditations, allQuickFixes, allAffirmations, allGratitude] = await Promise.all([
        meditationLibraryService.getAll(),
        quickFixLibraryService.getAll(),
        affirmationLibraryService.getAll(),
        gratitudeLibraryService.getAll()
      ]);

      // Personalize meditations
      const personalizedMeditations = personalizationService.personalizeContent(
        allMeditations,
        personalizationData
      );
      setTodaysMeditations(personalizedMeditations.slice(0, 3));

      // Set Quick Reset tools (dynamic from database)
      setQuickResetTools(allQuickFixes.slice(0, 3));

      // Mix AI recommendations with variety
      const recommendations: any[] = [];
      const seed = personalizationService.getDailyRotationSeed();
      
      // Add personalized affirmation
      if (allAffirmations.length > 0) {
        const personalizedAffirmations = personalizationService.personalizeContent(
          allAffirmations,
          personalizationData
        );
        recommendations.push({
          ...personalizedAffirmations[0],
          type: "Affirmation",
          href: "/affirmations"
        });
      }

      // Add gratitude prompt
      if (allGratitude.length > 0) {
        const shuffledGratitude = personalizationService.shuffleWithSeed(allGratitude, seed);
        recommendations.push({
          ...shuffledGratitude[0],
          type: "Gratitude",
          href: "/gratitude"
        });
      }

      // Add another meditation
      if (personalizedMeditations.length > 1) {
        recommendations.push({
          ...personalizedMeditations[1],
          type: "Meditation",
          href: "/meditation"
        });
      }

      setAiRecommendations(recommendations);

    } catch (error) {
      console.error("Error loading today's data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPlayer = (content: any, type: string) => {
    setPlayerContent({ ...content, type });
    setShowPlayer(true);
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerContent(null);
  };

  if (!user) return null;

  const today = new Date().toLocaleDateString("en-US", { 
    weekday: "long", 
    month: "long", 
    day: "numeric" 
  });

  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? "Good morning" : currentHour < 18 ? "Good afternoon" : "Good evening";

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
      <div className="min-h-screen bg-background p-6 pb-24 lg:pb-6 space-y-8">
        {/* Header with greeting and streak */}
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

        {/* Primary Focus Pillar */}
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

        {/* Today's Meditations */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <Brain className="w-6 h-6 text-brand-primary" />
                Your Meditation for Today
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Personalized for your current focus and time of day
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="h-48 w-full" />
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-10 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {todaysMeditations.map((meditation, index) => (
                <Card 
                  key={meditation.id}
                  className="group hover:shadow-2xl transition-all cursor-pointer border-2 hover:border-brand-primary/50 h-full overflow-hidden"
                  onClick={() => handleOpenPlayer(meditation, "meditation")}
                >
                  <div className="relative h-48 overflow-hidden">
                    {meditation.image_url ? (
                      <img
                        src={meditation.image_url}
                        alt={meditation.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500">
                        <div className="w-full h-full flex items-center justify-center">
                          <Brain className="w-16 h-16 text-white/30" />
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                    <div className="absolute bottom-4 left-4 w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center shadow-lg">
                      <Brain className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <CardContent className="p-6 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs">
                          <Clock className="w-3 h-3 mr-1" />
                          {meditation.duration || "10 min"}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {meditation.category}
                        </Badge>
                      </div>
                      <h3 className="text-xl font-bold text-foreground group-hover:text-brand-primary transition-colors">
                        {meditation.title}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {meditation.description}
                      </p>
                    </div>
                    <Button className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                      <Play className="w-4 h-4 mr-2" />
                      Begin Meditation
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Quick Reset Tools (Dynamic from Database) */}
        {quickResetTools.length > 0 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <Zap className="w-6 h-6 text-brand-primary" />
                Quick Reset Tools
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Fast techniques when you need them most
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {quickResetTools.map((tool) => (
                <Card 
                  key={tool.id}
                  className="group hover:shadow-2xl transition-all cursor-pointer border-2 hover:border-brand-primary/50 overflow-hidden"
                  onClick={() => handleOpenPlayer(tool, "quickfix")}
                >
                  <div className="relative h-32 overflow-hidden">
                    {tool.image_url ? (
                      <img
                        src={tool.image_url}
                        alt={tool.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${tool.color_gradient || "from-blue-400 to-cyan-500"}`}>
                        <div className="w-full h-full flex items-center justify-center">
                          <Zap className="w-12 h-12 text-white/30" />
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                  </div>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tool.color_gradient || "from-blue-400/20 to-cyan-500/20"} flex items-center justify-center -mt-8 relative z-10 border-4 border-background shadow-lg`}>
                        <Zap className="w-6 h-6 text-brand-primary" />
                      </div>
                      <Badge variant="outline" className="text-xs">
                        <Clock className="w-3 h-3 mr-1" />
                        {tool.duration}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-semibold text-foreground group-hover:text-brand-primary transition-colors">
                        {tool.title}
                      </h4>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {tool.description}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" className="w-full group-hover:bg-muted">
                      <Play className="w-4 h-4 mr-2" />
                      Start
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* AI Recommendations */}
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-brand-primary" />
              TWL-AI's Recommendations for {profile?.full_name?.split(" ")[0]}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Personalized practices based on your journey • Updates daily
            </p>
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="h-32 w-full" />
                  <CardContent className="p-5 space-y-3">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-9 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-4">
              {aiRecommendations.map((rec: any, index) => {
                const title = rec.title || rec.content || rec.prompt || "Practice";
                const description = rec.description || "Personalized for you";
                
                return (
                  <Card 
                    key={rec.id || index}
                    className="group hover:shadow-lg transition-all cursor-pointer border-2 hover:border-brand-primary/30 overflow-hidden"
                    onClick={() => handleOpenPlayer(rec, rec.type?.toLowerCase() || "practice")}
                  >
                    <div className="relative h-32 overflow-hidden">
                      {rec.image_url ? (
                        <img
                          src={rec.image_url}
                          alt={title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500">
                          <div className="w-full h-full flex items-center justify-center">
                            {rec.type === "Affirmation" ? (
                              <Sparkles className="w-12 h-12 text-white/30" />
                            ) : rec.type === "Gratitude" ? (
                              <Heart className="w-12 h-12 text-white/30" />
                            ) : (
                              <Star className="w-12 h-12 text-white/30" />
                            )}
                          </div>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    </div>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center -mt-8 relative z-10 border-4 border-background shadow-lg">
                          {rec.type === "Affirmation" ? (
                            <Sparkles className="w-6 h-6 text-brand-primary" />
                          ) : rec.type === "Gratitude" ? (
                            <Heart className="w-6 h-6 text-brand-primary" />
                          ) : (
                            <Star className="w-6 h-6 text-brand-primary" />
                          )}
                        </div>
                        <Badge variant="outline" className="text-xs">{rec.type}</Badge>
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-semibold text-foreground group-hover:text-brand-primary transition-colors line-clamp-1">
                          {title}
                        </h4>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {description}
                        </p>
                      </div>
                      <Button variant="ghost" size="sm" className="w-full group-hover:bg-muted">
                        <Play className="w-4 h-4 mr-2" />
                        Try Now
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Daily Shorts (Wisdom) */}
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
                "photo-1519834785169-98be25ec3f84",
                "photo-1506126613408-eca07ce68773",
                "photo-1499209974431-9dddcece7f88"
              ];
              return (
                <Card key={index} className="bg-gradient-to-br from-muted/50 to-muted border-2 overflow-hidden group hover:shadow-xl transition-all">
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

        {/* Premium Upgrade CTA */}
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

      {/* Immersive Media Player */}
      {showPlayer && playerContent && (
        <ImmersiveMediaPlayer
          title={playerContent.title || playerContent.content || playerContent.prompt || "Practice"}
          subtitle={`PLAYING FROM ${playerContent.type?.toUpperCase() || "LIBRARY"}`}
          category={playerContent.category || "Wellness"}
          coverImage={playerContent.image_url}
          audioUrl={playerContent.audio_url}
          videoUrl={playerContent.video_url}
          isFavorited={false}
          onFavoriteToggle={() => {}}
          onClose={handleClosePlayer}
        />
      )}
    </AppLayout>
  );
}
