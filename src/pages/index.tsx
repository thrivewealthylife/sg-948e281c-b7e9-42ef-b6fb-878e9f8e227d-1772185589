import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import dynamic from "next/dynamic";
import Image from "next/image";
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
import { pillarsService, PillarProgress } from "@/services/pillarsService";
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
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useToast } from "@/hooks/use-toast";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { meditationFavoritesService } from "@/services/meditationFavoritesService";
import { gratitudeFavoritesService } from "@/services/gratitudeFavoritesService";
import { shortsLibraryService, ShortItem } from "@/services/contentLibraryService";
import { ConciergePanel } from "@/components/ConciergePanel";
import { Progress } from "@/components/ui/progress";
import { cache, cacheKeys } from "@/lib/cache";

type UserGoal = Database["public"]["Tables"]["user_goals"]["Row"];
type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

// Correctly handle named export for dynamic import
const ImmersiveMediaPlayer = dynamic(
  () => import("@/components/ImmersiveMediaPlayer").then((mod) => mod.ImmersiveMediaPlayer),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95">
        <Loader2 className="w-12 h-12 animate-spin text-white" />
      </div>
    ),
  }
);

export default function HomePage() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [userGoals, setUserGoals] = useState<UserGoal | null>(null);
  const [primaryPillar, setPrimaryPillar] = useState<Pillar | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [pillarProgress, setPillarProgress] = useState<PillarProgress[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [todaysMeditations, setTodaysMeditations] = useState<MeditationItem[]>([]);
  const [quickResetTools, setQuickResetTools] = useState<QuickFixItem[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<(AffirmationItem | GratitudeItem | MeditationItem)[]>([]);
  
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerContent, setPlayerContent] = useState<any>(null);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [playerContentArray, setPlayerContentArray] = useState<any[]>([]);
  const [currentIsFavorited, setCurrentIsFavorited] = useState(false);
  const [dailyShorts, setDailyShorts] = useState<ShortItem[]>([]);

  const [nowStr, setNowStr] = useState<string>("");
  const [greeting, setGreeting] = useState<string>("");
  
  useEffect(() => {
    const d = new Date();
    setNowStr(d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
    const hour = d.getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
  }, []);
  
  const displayGreeting = greeting || "Welcome";
  const today = nowStr;

  useEffect(() => {
    if (!user) {
      router.replace("/welcome");
      return;
    }

    // MODIFIED: Allow rendering without profile, but show loading state
    // This prevents complete blocking if profile load fails
    if (!profile) {
      console.log("[HomePage] Profile not yet loaded, showing skeleton UI");
      // Don't return - continue to show skeleton/loading state
    }

    loadTodayData();
  }, [user, profile, router]);

  const loadTodayData = async () => {
    if (!user) return;

    // SAFETY: If profile is missing, show loading but don't crash
    if (!profile) {
      console.warn("[HomePage] Profile not available yet, showing cached data only");
      setIsLoading(true);
      return;
    }

    try {
      // First, try to load from cache immediately (stale-while-revalidate pattern)
      const cachedGoals = cache.get<UserGoal>(cacheKeys.userGoals(user.id));
      const cachedStreak = cache.get<number>(cacheKeys.userStreak(user.id));
      const cachedProgress = cache.get<PillarProgress[]>(cacheKeys.pillarProgress(user.id));
      
      if (cachedGoals || cachedStreak || cachedProgress) {
        // Show cached data immediately
        if (cachedGoals) setUserGoals(cachedGoals);
        if (cachedStreak) setCurrentStreak(cachedStreak);
        if (cachedProgress) setPillarProgress(cachedProgress);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }

      // Fetch fresh data in parallel with caching
      const [
        goalsResult,
        streakResult,
        personalizationResult,
        progressResult,
        allMeditations,
        allQuickFixes,
        allAffirmations,
        allGratitude,
        allShorts,
        pillars
      ] = await Promise.allSettled([
        cache.getOrFetch(cacheKeys.userGoals(user.id), () => 
          userGoalsService.getUserGoals(user.id), { ttl: 5 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.userStreak(user.id), () => 
          progressService.calculateStreak(user.id), { ttl: 5 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.personalization(user.id), () => 
          personalizationService.getDailyPersonalizedContent(user.id), { ttl: 30 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.pillarProgress(user.id), () => 
          pillarsService.getPillarProgress(user.id), { ttl: 5 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.meditations(), () => 
          meditationLibraryService.getAll(), { ttl: 30 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.quickFixes(), () => 
          quickFixLibraryService.getAll(), { ttl: 30 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.affirmations(), () => 
          affirmationLibraryService.getAll(), { ttl: 30 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.gratitude(), () => 
          gratitudeLibraryService.getAll(), { ttl: 30 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.shorts(), () => 
          shortsLibraryService.getAll(), { ttl: 30 * 60 * 1000 }
        ),
        cache.getOrFetch(cacheKeys.pillars(), () => 
          pillarsService.getAllPillars(), { ttl: 60 * 60 * 1000 }
        ),
      ]);

      // Process results safely with detailed error logging
      const goals = goalsResult.status === "fulfilled" ? goalsResult.value : null;
      const streak = streakResult.status === "fulfilled" ? streakResult.value : 0;
      const personalizationData = personalizationResult.status === "fulfilled" ? personalizationResult.value : null;
      const progressData = progressResult.status === "fulfilled" ? progressResult.value : [];
      const meditationsData = allMeditations.status === "fulfilled" ? allMeditations.value : [];
      const quickFixesData = allQuickFixes.status === "fulfilled" ? allQuickFixes.value : [];
      const affirmationsData = allAffirmations.status === "fulfilled" ? allAffirmations.value : [];
      const gratitudeData = allGratitude.status === "fulfilled" ? allGratitude.value : [];
      const shortsData = allShorts.status === "fulfilled" ? allShorts.value : [];
      const pillarsData = pillars.status === "fulfilled" ? pillars.value : [];

      // FIX: Ensure all data is actually an array before using array methods
      const safeMeditations = Array.isArray(meditationsData) ? meditationsData : [];
      const safeQuickFixes = Array.isArray(quickFixesData) ? quickFixesData : [];
      const safeAffirmations = Array.isArray(affirmationsData) ? affirmationsData : [];
      const safeGratitude = Array.isArray(gratitudeData) ? gratitudeData : [];
      const safeShorts = Array.isArray(shortsData) ? shortsData : [];
      const safePillars = Array.isArray(pillarsData) ? pillarsData : [];

      // Log any failed promises for debugging
      if (goalsResult.status === "rejected") {
        console.error("[HomePage] Failed to load user goals:", goalsResult.reason);
      }
      if (streakResult.status === "rejected") {
        console.error("[HomePage] Failed to load streak:", streakResult.reason);
      }
      if (personalizationResult.status === "rejected") {
        console.error("[HomePage] Failed to load personalization:", personalizationResult.reason);
      }
      if (progressResult.status === "rejected") {
        console.error("[HomePage] Failed to load progress:", progressResult.reason);
      }
      if (allMeditations.status === "rejected") {
        console.error("[HomePage] Failed to load meditations:", allMeditations.reason);
      }
      if (allQuickFixes.status === "rejected") {
        console.error("[HomePage] Failed to load quick fixes:", allQuickFixes.reason);
      }
      if (allAffirmations.status === "rejected") {
        console.error("[HomePage] Failed to load affirmations:", allAffirmations.reason);
      }
      if (allGratitude.status === "rejected") {
        console.error("[HomePage] Failed to load gratitude:", allGratitude.reason);
      }
      if (allShorts.status === "rejected") {
        console.error("[HomePage] Failed to load shorts:", allShorts.reason);
      }
      if (pillars.status === "rejected") {
        console.error("[HomePage] Failed to load pillars:", pillars.reason);
      }

      setUserGoals(goals);
      setCurrentStreak(streak);
      setPillarProgress(progressData);

      if (goals?.primary_focus_pillar_id && pillarsData.length > 0) {
        // FIX: Convert both to strings for safe comparison (primary_focus_pillar_id may be string or number)
        const pillar = pillarsData.find(p => String(p.id) === String(goals.primary_focus_pillar_id));
        setPrimaryPillar(pillar || null);
      }

      const personalizedMeditations = personalizationService.personalizeContent(
        safeMeditations,
        personalizationData
      );
      
      setTodaysMeditations(personalizedMeditations.slice(0, 3));
      setQuickResetTools(safeQuickFixes.slice(0, 3));

      const recommendations: any[] = [];
      const seed = personalizationService.getDailyRotationSeed();
      
      if (safeAffirmations.length > 0) {
        const personalizedAffirmations = personalizationService.personalizeContent(
          safeAffirmations,
          personalizationData
        );
        // FIX: Only add if personalizedAffirmations has items
        if (personalizedAffirmations.length > 0) {
          recommendations.push({
            ...personalizedAffirmations[0],
            type: "Affirmation",
            href: "/affirmations"
          });
        }
      }

      if (safeGratitude.length > 0) {
        const shuffledGratitude = personalizationService.shuffleWithSeed(safeGratitude, seed);
        // FIX: Only add if shuffledGratitude has items
        if (shuffledGratitude.length > 0) {
          recommendations.push({
            ...shuffledGratitude[0],
            type: "Gratitude",
            href: "/gratitude"
          });
        }
      }

      if (personalizedMeditations.length > 1) {
        recommendations.push({
          ...personalizedMeditations[1],
          type: "Meditation",
          href: "/meditation"
        });
      }

      setAiRecommendations(recommendations);

      const shortsShuffled = personalizationService.shuffleWithSeed(safeShorts, seed);
      setDailyShorts(shortsShuffled.slice(0, 3));
    } catch (error) {
      console.error("[HomePage] Critical error loading today's data:", error);
      
      // Check if it's a Supabase connection error
      if (error && typeof error === "object" && "message" in error) {
        const errorMessage = (error as Error).message.toLowerCase();
        if (errorMessage.includes("requested path is invalid") || 
            errorMessage.includes("network") ||
            errorMessage.includes("fetch")) {
          toast({
            title: "Connection Error",
            description: "Unable to connect to the server. Please check your internet connection and refresh the page.",
            variant: "destructive"
          });
        } else {
          toast({
            title: "Loading Error",
            description: "Some content failed to load. Please refresh the page.",
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "Loading Error",
          description: "Some content failed to load. Please refresh the page.",
          variant: "destructive"
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPlayer = (content: any, type: string) => {
    // FIX: Validate content has at least one media URL before opening player
    if (!content.video_url && !content.audio_url && !content.message && !content.content && !content.prompt) {
      toast({
        title: "Media not available",
        description: "This content doesn't have any media to play",
        variant: "destructive"
      });
      return;
    }

    let contentArray: any[] = [];
    let contentIndex = 0;

    switch(type.toLowerCase()) {
      case "meditation":
        contentArray = todaysMeditations;
        contentIndex = todaysMeditations.findIndex((m: any) => m.id === content.id);
        break;
      case "quickfix":
        contentArray = quickResetTools;
        contentIndex = quickResetTools.findIndex((q: any) => q.id === content.id);
        break;
      case "affirmation":
      case "gratitude":
      case "practice":
        contentArray = aiRecommendations;
        contentIndex = aiRecommendations.findIndex((r: any) => r.id === content.id);
        break;
      case "short":
        contentArray = [content];
        contentIndex = 0;
        break;
      default:
        contentArray = [content];
        contentIndex = 0;
    }

    setPlayerContentArray(contentArray);
    setPlayerIndex(contentIndex >= 0 ? contentIndex : 0);
    
    // FIX: Set content with type BEFORE setting showPlayer to true
    // This prevents hydration mismatch where player renders before type is available
    const contentWithType = { ...content, type };
    setPlayerContent(contentWithType);
    
    // Use setTimeout to ensure state updates are processed
    setTimeout(() => {
      setShowPlayer(true);
    }, 0);
  };

  useEffect(() => {
    if (!user || !showPlayer || !playerContent?.id) return;
    loadFavoriteStatus();
  }, [user, showPlayer, playerContent]);

  const loadFavoriteStatus = async () => {
    if (!user || !playerContent?.id) return;
    try {
      const type = String(playerContent.type || "").toLowerCase();
      let isFav = false;
      if (type === "affirmation") {
        isFav = await affirmationFavoritesService.isFavorited(user.id, playerContent.id);
      } else if (type === "gratitude") {
        isFav = await gratitudeFavoritesService.isFavorited(user.id, playerContent.id);
      } else if (type === "meditation") {
        isFav = await meditationFavoritesService.isFavorited(user.id, playerContent.id);
      } else {
        isFav = false;
      }
      setCurrentIsFavorited(isFav);
    } catch (error) {
      console.error("Error loading favorite status:", error);
    }
  };

  const handleNavigate = (newIndex: number) => {
    if (newIndex >= 0 && newIndex < playerContentArray.length) {
      setPlayerIndex(newIndex);
      setPlayerContent(playerContentArray[newIndex]);
    }
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerContent(null);
    setCurrentIsFavorited(false);
  };

  const handlePlayerFavoriteToggle = async () => {
    if (!user || !playerContent?.id) {
      toast({
        title: "Sign in required",
        description: "Please sign in to save favorites",
        variant: "destructive"
      });
      return;
    }
    try {
      const type = String(playerContent.type || "").toLowerCase();
      let newFav = currentIsFavorited;
      if (type === "affirmation") {
        newFav = await affirmationFavoritesService.toggleFavorite(user.id, playerContent.id);
      } else if (type === "gratitude") {
        newFav = await gratitudeFavoritesService.toggleFavorite(user.id, playerContent.id);
      } else if (type === "meditation") {
        newFav = await meditationFavoritesService.toggleFavorite(user.id, playerContent.id);
      } else {
        toast({
          title: "Favorites not available",
          description: "You can favorite meditations, affirmations, and gratitude prompts.",
        });
        return;
      }
      setCurrentIsFavorited(newFav);
      toast({
        title: newFav ? "Added to favorites" : "Removed from favorites",
        description: newFav ? "Saved to your favorites" : "Removed from your favorites"
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      if ((error as Error).message !== "Favorites unsupported for this content type") {
        toast({
          title: "Error",
          description: "Failed to update favorite status",
          variant: "destructive"
        });
      }
      return;
    }
  };

  if (!user) return null;

  const dailyShortsFallback = [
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

  const supportsFavorite = ["affirmation", "gratitude", "meditation"].includes(String(playerContent?.type || "").toLowerCase());
  const firstName = profile?.full_name?.split(" ")[0] || "Friend";
  const suggestedMeditation = todaysMeditations && todaysMeditations.length > 0 ? todaysMeditations[0] : null;

  const handleStartGuidedMeditation = () => {
    const timeFilter = personalizationService.getTimeBasedFilter();
    const category = suggestedMeditation?.category || primaryPillar?.name || (timeFilter.categories[0] || "Meditation");
    const duration = suggestedMeditation?.duration || (timeFilter.durations[0] || "10 min");
    const pillarName = primaryPillar?.name || "";
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

    router.push({
      pathname: "/ai-coach",
      query: {
        intent: "meditation_today",
        category,
        duration,
        pillarName,
        timeOfDay
      }
    });
  };

  const handlePlayRecordedMeditation = () => {
    if (!suggestedMeditation) return;
    handleOpenPlayer({ ...suggestedMeditation, type: "meditation" }, "meditation");
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-background p-6 pb-24 lg:pb-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {displayGreeting}, {profile?.full_name?.split(" ")[0]}! ✨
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

        {pillarProgress.length > 0 && (
          <Card className="border-2 border-brand-accent/20 bg-gradient-to-br from-background to-brand-accent/5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-brand-primary" />
                    Your Transformation Progress
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Track your growth across all 6 pillars
                  </CardDescription>
                </div>
                <Link href="/pillars">
                  <Button variant="outline" size="sm" className="gap-2">
                    View Details
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pillarProgress.map((pillar) => (
                  <Card key={pillar.id} className="bg-muted/30 border-border/50">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm">{pillar.pillar_name}</h4>
                        <Badge variant="outline" className="text-xs">
                          {pillar.progress_percentage}%
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        <Progress value={pillar.progress_percentage} className="h-2" />
                        <p className="text-xs text-muted-foreground">
                          {pillar.completed_activities} of {pillar.total_activities} activities completed
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <ConciergePanel
          firstName={firstName}
          meditation={suggestedMeditation}
          onStartGuided={handleStartGuidedMeditation}
          onPlayRecorded={handlePlayRecordedMeditation}
        />

        {primaryPillar && (
          <Card className="border-2 border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-xl">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-xl text-4xl">
                  {typeof primaryPillar.icon === "string" ? (
                    <span>{primaryPillar.icon}</span>
                  ) : (
                    primaryPillar.icon
                  )}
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
              <p className="text-sm text-muted-foreground mt-1">
                Personalized for your current focus and time of day
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-56 md:h-64 rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <Carousel
                opts={{
                  align: "start",
                  loop: false,
                }}
                className="w-full"
              >
                <CarouselContent className="-ml-2 md:-ml-4">
                  {todaysMeditations.map((meditation) => (
                    <CarouselItem
                      key={meditation.id}
                      className="pl-2 md:pl-4 basis-1/2"
                    >
                      <Card
                        className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 h-56 md:h-64"
                        onClick={() => handleOpenPlayer(meditation, "meditation")}
                      >
                        <CardContent className="p-0 h-full relative">
                          <div className="absolute inset-0 overflow-hidden">
                            {meditation.image_url ? (
                              <Image
                                src={meditation.image_url}
                                alt={meditation.title}
                                fill
                                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                                className="object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 opacity-80">
                                <div className="w-full h-full flex items-center justify-center">
                                  <Brain className="w-16 h-16 text-white/30" />
                                </div>
                              </div>
                            )}
                          </div>
                          
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                          
                          <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                            <Badge 
                              variant="outline" 
                              className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg"
                            >
                              {meditation.category}
                            </Badge>
                            <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm shadow-lg">
                              <span className="text-xs">{(meditation.duration || "10 min").replace(/^Under\s+/i, "")}</span>
                            </Badge>
                          </div>

                          <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                            <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                              {meditation.title}
                            </h3>
                          </div>
                        </CardContent>
                      </Card>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <CarouselPrevious className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
                  <CarouselNext className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
                </div>
              </Carousel>
            </div>
          )}
        </div>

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

            <div className="space-y-4">
              <Carousel
                opts={{
                  align: "start",
                  loop: false,
                }}
                className="w-full"
              >
                <CarouselContent className="-ml-2 md:-ml-4">
                  {quickResetTools.map((tool) => (
                    <CarouselItem
                      key={tool.id}
                      className="pl-2 md:pl-4 basis-1/2"
                    >
                      <Card 
                        className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 h-56 md:h-64"
                        onClick={() => handleOpenPlayer(tool, "quickfix")}
                      >
                        <CardContent className="p-0 h-full relative">
                          <div className="absolute inset-0 overflow-hidden">
                            {tool.image_url ? (
                              <Image
                                src={tool.image_url}
                                alt={tool.title}
                                fill
                                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                                className="object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                            ) : (
                              <div className={`w-full h-full bg-gradient-to-br ${tool.color_gradient || "from-blue-400 to-cyan-500"} opacity-80`}>
                                <div className="w-full h-full flex items-center justify-center">
                                  <Zap className="w-16 h-16 text-white/30" />
                                </div>
                              </div>
                            )}
                          </div>
                          
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                          
                          <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                            <Badge 
                              variant="outline" 
                              className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg"
                            >
                              Quick Fix
                            </Badge>
                            <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm shadow-lg">
                              <span className="text-xs">{tool.duration.replace(/^Under\s+/i, "")}</span>
                            </Badge>
                          </div>

                          <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                            <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                              {tool.title}
                            </h3>
                          </div>
                        </CardContent>
                      </Card>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <CarouselPrevious className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
                  <CarouselNext className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
                </div>
              </Carousel>
            </div>
          </div>
        )}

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
            <div className="grid grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-56 md:h-64 rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <Carousel
                opts={{
                  align: "start",
                  loop: false,
                }}
                className="w-full"
              >
                <CarouselContent className="-ml-2 md:-ml-4">
                  {aiRecommendations.map((rec: any, index) => {
                    const title = rec.title || rec.content || rec.prompt || "Practice";
                    const Icon = rec.type === "Affirmation" ? Sparkles : rec.type === "Gratitude" ? Heart : Star;
                    
                    return (
                      <CarouselItem
                        key={rec.id || index}
                        className="pl-2 md:pl-4 basis-1/2"
                      >
                        <Card 
                          className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 h-56 md:h-64"
                          onClick={() => handleOpenPlayer(rec, rec.type?.toLowerCase() || "practice")}
                        >
                          <CardContent className="p-0 h-full relative">
                            <div className="absolute inset-0 overflow-hidden">
                              {rec.image_url ? (
                                <Image
                                  src={rec.image_url}
                                  alt={title}
                                  fill
                                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                                  className="object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 opacity-80">
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Icon className="w-16 h-16 text-white/30" />
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                            
                            <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                              <Badge 
                                variant="outline" 
                                className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg"
                              >
                                {rec.category || rec.type}
                              </Badge>
                              <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                <Icon className="w-3 h-3" />
                                <span className="text-xs">{rec.type}</span>
                              </Badge>
                            </div>

                            <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                              <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                                {title}
                              </h3>
                            </div>
                          </CardContent>
                        </Card>
                      </CarouselItem>
                    );
                  })}
                </CarouselContent>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <CarouselPrevious className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
                  <CarouselNext className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
                </div>
              </Carousel>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-brand-primary" />
              Daily Shorts
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Wisdom to inspire your day</p>
          </div>

          <div className="space-y-4">
            <Carousel
              opts={{
                align: "start",
                loop: false,
              }}
              className="w-full"
            >
              <CarouselContent className="-ml-2 md:-ml-4">
                {(dailyShorts.length > 0 ? dailyShorts : dailyShortsFallback).map((short: any, index: number) => {
                  const shortCoverImages = [
                    "photo-1519834785169-98be25ec3f84",
                    "photo-1506126613408-eca07ce68773",
                    "photo-1499209974431-9dddcece7f88"
                  ];
                  const fallbackUrl = `https://images.unsplash.com/${shortCoverImages[index % shortCoverImages.length]}?w=800&q=80&fit=crop`;
                  const rawUrl = typeof short.image_url === "string" ? short.image_url.trim() : "";
                  const hasUserImage = !!rawUrl;
                  const text = short.message || short.title || "";
                  const author = short.author || "";

                  const mappedShort = {
                    ...short,
                    type: "short",
                    title: text || "Short",
                    image_url: rawUrl || fallbackUrl,
                    video_url: short.video_url || short.video
                  };

                  return (
                    <CarouselItem
                      key={short.id || index}
                      className="pl-2 md:pl-4 basis-1/2"
                    >
                      <Card
                        className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 h-56 md:h-64"
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenPlayer(mappedShort, "short")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleOpenPlayer(mappedShort, "short");
                          }
                        }}
                      >
                        <div className="relative h-full w-full">
                          <div
                            className="absolute inset-0 bg-center bg-cover pointer-events-none"
                            style={{ backgroundImage: `url("${fallbackUrl}")` }}
                            aria-hidden
                          />
                          {hasUserImage && (
                            <div
                              className="absolute inset-0 bg-center bg-cover pointer-events-none"
                              style={{ backgroundImage: `url("${rawUrl}")` }}
                              aria-hidden
                            />
                          )}
                          <div className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-colors duration-300 pointer-events-none" />
                          <div className="absolute inset-0 p-4 md:p-6 flex flex-col items-center justify-center text-center pointer-events-none">
                            <p className="text-sm md:text-lg font-semibold text-white leading-relaxed drop-shadow-lg line-clamp-6">
                              {text ? `"${text}"` : ""}
                            </p>
                            {author && <p className="mt-2 text-xs md:text-sm text-white/80">— {author}</p>}
                          </div>
                        </div>
                      </Card>
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
              <div className="flex items-center justify-center gap-3 pt-2">
                <CarouselPrevious className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
                <CarouselNext className="static translate-x-0 translate-y-0 h-10 w-10 bg-background/95 backdrop-blur-sm border-2 shadow-lg hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all" />
              </div>
            </Carousel>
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

      {showPlayer && playerContent && playerContent.type && (
        <ImmersiveMediaPlayer
          title={playerContent.title || playerContent.message || playerContent.content || playerContent.prompt || "Practice"}
          subtitle={`PLAYING FROM ${playerContent.type?.toUpperCase() || "LIBRARY"}`}
          category={playerContent.category || "Wellness"}
          coverImage={playerContent.image_url}
          audioUrl={playerContent.audio_url || undefined}
          videoUrl={playerContent.video_url || undefined}
          isFavorited={supportsFavorite ? currentIsFavorited : false}
          onFavoriteToggle={supportsFavorite ? handlePlayerFavoriteToggle : undefined}
          onClose={handleClosePlayer}
          contentArray={playerContentArray}
          currentIndex={playerIndex}
          onNavigate={handleNavigate}
          canFavorite={supportsFavorite}
        />
      )}
    </AppLayout>
  );
}
