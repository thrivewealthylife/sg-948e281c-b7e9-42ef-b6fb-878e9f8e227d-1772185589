import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ImmersiveMediaPlayer } from "@/components/ImmersiveMediaPlayer";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { 
  Sparkles, 
  Play,
  Volume2,
  BookOpen,
  ChevronRight,
  ArrowLeft,
  TrendingUp,
  Star
} from "lucide-react";
import {
  affirmationLibraryService,
  AffirmationItem
} from "@/services/contentLibraryService";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { DEFAULT_CARD_GRID } from "@/lib/utils";
import { hybridTtsService, type TTSPreferences } from "@/services/hybridTtsService";
import { useI18n } from "@/contexts/I18nContext";

export default function AffirmationsPage() {
  const router = useRouter();
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerContent, setPlayerContent] = useState<AffirmationItem | null>(null);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [ttsPrefs, setTtsPrefs] = useState<TTSPreferences | null>(null);
  const [currentIsFavorited, setCurrentIsFavorited] = useState(false);

  useEffect(() => {
    loadAffirmations();
  }, []);

  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
        if (prefs) setTtsPrefs(prefs);
      } catch (e) {
        console.warn("[Affirmations] Failed to load TTS preferences", e);
      }
    })();
  }, [user]);

  useEffect(() => {
    if (user && playerContent) {
      loadFavoriteStatus();
    }
  }, [user, playerContent]);

  const loadFavoriteStatus = async () => {
    if (!user || !playerContent?.id) return;
    
    try {
      const isFav = await affirmationFavoritesService.isFavorited(user.id, playerContent.id);
      setCurrentIsFavorited(isFav);
    } catch (error) {
      console.error("Error loading favorite status:", error);
    }
  };

  const loadAffirmations = async () => {
    try {
      setIsLoading(true);
      const data = await affirmationLibraryService.getAll();
      setAffirmations(data);
    } catch (error) {
      console.error("Error loading affirmations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const speakAffirmationIfNeeded = (item: AffirmationItem) => {
    if (!item?.audio_url && item?.content) {
      try {
        hybridTtsService.stop();
        hybridTtsService.speak(item.content, ttsPrefs, "affirmation");
      } catch (e) {
        console.warn("[Affirmations] TTS speak failed", e);
      }
    } else {
      hybridTtsService.stop();
    }
  };

  const playAffirmation = async (text: string) => {
    if (!user) return;
    
    setPlayingId(text);
    try {
      const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
      await hybridTtsService.speak(text, prefs, "general");
    } catch (error) {
      console.error("Playback failed:", error);
    } finally {
      setPlayingId(null);
    }
  };

  const categorizedAffirmations = affirmations.reduce((acc, affirmation) => {
    const category = affirmation.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(affirmation);
    return acc;
  }, {} as Record<string, AffirmationItem[]>);

  const categoryParamRaw = typeof router.query.category === "string" ? router.query.category : undefined;
  const selectedCategoryItems = categoryParamRaw
    ? affirmations.filter(
        (a) => (a.category || "").toLowerCase() === categoryParamRaw.toLowerCase()
      )
    : [];

  const handleOpenPlayer = (affirmation: AffirmationItem) => {
    const index = affirmations.findIndex(a => a.id === affirmation.id);
    setPlayerIndex(index >= 0 ? index : 0);
    setPlayerContent(affirmation);
    setShowPlayer(true);
    speakAffirmationIfNeeded(affirmation);
  };

  const handleNavigate = (newIndex: number) => {
    if (newIndex >= 0 && newIndex < affirmations.length) {
      setPlayerIndex(newIndex);
      setPlayerContent(affirmations[newIndex]);
      speakAffirmationIfNeeded(affirmations[newIndex]);
    }
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerContent(null);
    setCurrentIsFavorited(false);
    hybridTtsService.stop();
  };

  const handlePlayerFavoriteToggle = async () => {
    if (!user || !playerContent?.id) {
      toast({
        title: t('auth.signInRequired', "Sign in required"),
        description: t('auth.signInToSave', "Please sign in to save favorites"),
        variant: "destructive"
      });
      return;
    }
    
    try {
      const newFavStatus = await affirmationFavoritesService.toggleFavorite(user.id, playerContent.id);
      setCurrentIsFavorited(newFavStatus);
      
      toast({
        title: newFavStatus ? t('exercises.affirmations.addedToFavorites', "Added to favorites") : t('exercises.affirmations.removedFromFavorites', "Removed from favorites"),
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: t('common.error', "Error"),
        description: t('exercises.affirmations.favoriteError', "Failed to update favorite status"),
        variant: "destructive"
      });
    }
  };

  const handleViewAll = (category: string) => {
    router.push(`/affirmations?category=${category.toLowerCase()}`);
  };

  return (
    <AppLayout hideTopMenu>
      <div className="min-h-screen pb-32 lg:pb-6">
        {/* Streamlined Hero Header - Reduced height */}
        <div className="relative h-[25vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500 via-orange-500 to-pink-500"></div>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-96 h-96 bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
          </div>
          
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/10"></div>
          
          <div className="relative h-full flex flex-col justify-center px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto w-full">
              <div className="flex items-center gap-3 mb-3">
                <button
                  onClick={() => router.back()}
                  className="hover:bg-white/10 rounded-lg p-2 transition-colors inline-flex items-center text-white flex-shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight drop-shadow-lg">
                  {t('exercises.affirmations.dailyTitle', "Daily Affirmations")}
                </h1>
              </div>
              
              <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed drop-shadow ml-14">
                {t('exercises.affirmations.subtitle', "Rewire your mindset with powerful positive affirmations")}
              </p>
            </div>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 60L48 55C96 50 192 40 288 37.5C384 35 480 40 576 42.5C672 45 768 45 864 42.5C960 40 1056 35 1152 32.5C1248 30 1344 30 1392 30L1440 30V60H1392C1344 60 1248 60 1152 60C1056 60 960 60 864 60C768 60 672 60 576 60C480 60 384 60 288 60C192 60 96 60 48 60H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10 mb-8">
          {/* Compact Stats Dashboard - Single elegant card */}
          <Card className="shadow-lg border-2 border-brand-primary/10 hover:border-brand-primary/20 transition-colors mb-6">
            <CardContent className="p-6">
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center shadow-md">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground whitespace-nowrap">{affirmations.length}</p>
                    <p className="text-xs text-muted-foreground whitespace-nowrap">{t('exercises.affirmations.title', "Affirmations")}</p>
                  </div>
                </div>
                
                <div className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center shadow-md">
                    <TrendingUp className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground whitespace-nowrap">{Object.keys(categorizedAffirmations).length}</p>
                    <p className="text-xs text-muted-foreground whitespace-nowrap">{t('exercises.affirmations.stats.categories', "Categories")}</p>
                  </div>
                </div>
                
                <div className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-md">
                    <Star className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground whitespace-nowrap">5k+</p>
                    <p className="text-xs text-muted-foreground whitespace-nowrap">{t('exercises.affirmations.stats.activeUsers', "Active Users")}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Categories or Single Category View */}
          {categoryParamRaw ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                  {categoryParamRaw}
                </h2>
                <Button
                  variant="ghost"
                  onClick={() => router.push("/affirmations")}
                  className="text-muted-foreground hover:text-foreground uppercase text-sm font-medium"
                >
                  {t('exercises.affirmations.allCategories', "ALL CATEGORIES")}
                </Button>
              </div>
              {isLoading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((j) => (
                    <Skeleton key={j} className="aspect-square rounded-lg" />
                  ))}
                </div>
              ) : selectedCategoryItems.length === 0 ? (
                <div className="text-sm text-muted-foreground py-8">
                  {t('exercises.affirmations.noAffirmations', "No affirmations found in this category.")}
                </div>
              ) : (
                <div className={DEFAULT_CARD_GRID}>
                  {selectedCategoryItems.map((affirmation) => (
                    <Card
                      key={affirmation.id}
                      className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 aspect-square"
                      onClick={() => handleOpenPlayer(affirmation)}
                    >
                      <CardContent className="p-0 h-full relative">
                        <div className="absolute inset-0 overflow-hidden">
                          {affirmation.image_url ? (
                            <img
                              src={affirmation.image_url}
                              alt={affirmation.title || affirmation.content}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 opacity-80">
                              <div className="w-full h-full flex items-center justify-center">
                                <Sparkles className="w-16 h-16 text-white/30" />
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-transform">
                            <Play className="w-8 h-8 md:w-10 md:h-10 text-brand-primary ml-1" fill="currentColor" />
                          </div>
                        </div>
                        <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                          <Badge variant="outline" className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg">
                            {affirmation.category}
                          </Badge>
                          {affirmation.has_audio ? (
                            <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                              <Volume2 className="w-3 h-3" />
                              <span className="hidden sm:inline">{t('common.audio', "Audio")}</span>
                            </Badge>
                          ) : (
                            <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                              <BookOpen className="w-3 h-3" />
                              <span className="hidden sm:inline">{t('common.text', "Text")}</span>
                            </Badge>
                          )}
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                          <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                            {affirmation.title || affirmation.content}
                          </h3>
                          <div className="flex items-center justify-between">
                            <p className="text-xs text-white/90 font-medium">5 Min</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-12">
              {isLoading ? (
                <div className="space-y-12">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="space-y-4">
                      <Skeleton className="h-8 w-48" />
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[1, 2, 3, 4].map((j) => (
                          <Skeleton key={j} className="aspect-square rounded-lg" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                Object.entries(categorizedAffirmations).map(([category, items]) => (
                  <div key={category} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                        {category}
                      </h2>
                      <Button
                        variant="ghost"
                        onClick={() => handleViewAll(category)}
                        className="text-muted-foreground hover:text-foreground uppercase text-sm font-medium"
                      >
                        {t('common.viewAll', "VIEW ALL")}
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                    <Carousel
                      opts={{ align: "start", loop: false }}
                      className="w-full"
                    >
                      <CarouselContent className="-ml-2 md:-ml-4">
                        {items.map((affirmation) => (
                          <CarouselItem
                            key={affirmation.id}
                            className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/4"
                          >
                            <Card
                              className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 aspect-square"
                              onClick={() => handleOpenPlayer(affirmation)}
                            >
                              <CardContent className="p-0 h-full relative">
                                <div className="absolute inset-0 overflow-hidden">
                                  {affirmation.image_url ? (
                                    <img
                                      src={affirmation.image_url}
                                      alt={affirmation.title || affirmation.content}
                                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 opacity-80">
                                      <div className="w-full h-full flex items-center justify-center">
                                        <Sparkles className="w-16 h-16 text-white/30" />
                                      </div>
                                    </div>
                                  )}
                                </div>
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-transform">
                                    <Play className="w-8 h-8 md:w-10 md:h-10 text-brand-primary ml-1" fill="currentColor" />
                                  </div>
                                </div>
                                <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                                  <Badge variant="outline" className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg">
                                    {affirmation.category}
                                  </Badge>
                                  {affirmation.has_audio ? (
                                    <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                      <Volume2 className="w-3 h-3" />
                                      <span className="hidden sm:inline">{t('common.audio', "Audio")}</span>
                                    </Badge>
                                  ) : (
                                    <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                      <BookOpen className="w-3 h-3" />
                                      <span className="hidden sm:inline">{t('common.text', "Text")}</span>
                                    </Badge>
                                  )}
                                </div>
                                <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                                  <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                                    {affirmation.title || affirmation.content}
                                  </h3>
                                  <div className="flex items-center justify-between">
                                    <p className="text-xs text-white/90 font-medium">5 Min</p>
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
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {showPlayer && playerContent && (
        <ImmersiveMediaPlayer
          title={playerContent.content}
          subtitle={t('exercises.affirmations.playingFrom', "PLAYING FROM THE")}
          category={playerContent.category}
          coverImage={playerContent.image_url || undefined}
          audioUrl={playerContent.audio_url || undefined}
          isFavorited={currentIsFavorited}
          onFavoriteToggle={handlePlayerFavoriteToggle}
          onClose={handleClosePlayer}
          contentArray={affirmations}
          currentIndex={playerIndex}
          onNavigate={handleNavigate}
        />
      )}
    </AppLayout>
  );
}