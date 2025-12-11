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
  Moon
} from "lucide-react";
import {
  meditationLibraryService,
  MeditationItem
} from "@/services/contentLibraryService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { meditationFavoritesService } from "@/services/meditationFavoritesService";
import { useMemo } from "react";
import { DEFAULT_CARD_GRID } from "@/lib/utils";
import { hybridTtsService, type TTSPreferences } from "@/services/hybridTtsService";
import { useI18n } from "@/contexts/I18nContext";
import { smartContentSelector } from '@/services/smartContentSelector';

export default function MeditationPage() {
  const router = useRouter();
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerMeditation, setPlayerMeditation] = useState<MeditationItem | null>(null);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [ttsPrefs, setTtsPrefs] = useState<TTSPreferences | null>(null);

  // NEW: Track favorite status for the currently playing meditation
  const [currentIsFavorited, setCurrentIsFavorited] = useState(false);

  useEffect(() => {
    loadMeditations();
  }, []);
  // Load TTS preferences once user is available
  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
        if (prefs) setTtsPrefs(prefs);
      } catch (e) {
        console.warn("[Meditation] Failed to load TTS preferences", e);
      }
    })();
  }, [user]);

  // NEW: Load favorite status when player meditation changes
  useEffect(() => {
    if (user && playerMeditation) {
      loadFavoriteStatus();
    }
  }, [user, playerMeditation]);

  useEffect(() => {
    if (!router.isReady || isLoading) return;
    const { contentId } = router.query as { contentId?: string };
    if (!contentId) return;

    const openById = async (id: string) => {
      // Try local list first
      const existing = meditations.find(m => m.id === id);
      if (existing) {
        handleOpenPlayer(existing);
        return;
      }
      try {
        const fetched = await meditationLibraryService.getById(id);
        handleOpenPlayer(fetched);
      } catch (err) {
        console.error("Failed to load meditation by contentId:", err);
      }
    };

    openById(contentId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query, isLoading, meditations.length]);

  const loadFavoriteStatus = async () => {
    if (!user || !playerMeditation?.id) return;
    
    try {
      const isFav = await meditationFavoritesService.isFavorited(user.id, playerMeditation.id);
      setCurrentIsFavorited(isFav);
    } catch (error) {
      console.error("Error loading favorite status:", error);
    }
  };

  const loadMeditations = async () => {
    try {
      setIsLoading(true);
      const data = await meditationLibraryService.getAll();
      
      // DEBUG: Log loaded data
      console.log("=== MEDITATIONS LOADED ===");
      console.log("Total meditations:", data.length);
      console.log("Meditations with images:", data.filter(m => m.image_url).length);
      console.log("Meditations without images:", data.filter(m => !m.image_url).length);
      
      const missingImages = data.filter(m => !m.image_url);
      if (missingImages.length > 0) {
        console.warn("⚠️ WARNING: Some meditations are missing image_url:");
        missingImages.forEach(item => {
          console.log(`- ${item.title} (ID: ${item.id})`);
        });
      }
      
      setMeditations(data);
    } catch (error) {
      console.error("Error loading meditations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const speakMeditationIfNeeded = async (item: MeditationItem) => {
    try {
      // Use smart content selector to determine best source
      const result = await smartContentSelector.getAudioForMeditation(item, {
        preferredLanguage: ttsPrefs?.language || 'en',
        ttsPreferences: ttsPrefs || undefined
      });
      
      console.log('[Meditation] Smart content selection:', result.source);
      
      if (result.needsTTS && result.ttsText) {
        // Stop any existing TTS
        hybridTtsService.stop();
        
        // Speak with optimal settings
        const preferences = ttsPrefs || {
          provider: 'browser' as const,
          voiceGender: 'female' as const,
          speed: 1.0,
          language: result.source.language
        };
        
        // Update language preference
        preferences.language = result.source.language;
        
        hybridTtsService.speak(result.ttsText, preferences, 'meditation');
      } else {
        // Has audio_url, will be handled by ImmersiveMediaPlayer
        hybridTtsService.stop();
      }
    } catch (error) {
      console.error('[Meditation] Smart content selection error:', error);
      // Fallback to old behavior
      const text = item?.description || item?.title || "";
      if (!item?.audio_url && text) {
        hybridTtsService.speak(text, ttsPrefs, "meditation");
      } else {
        hybridTtsService.stop();
      }
    }
  };

  const categorizedMeditations = meditations.reduce((acc, meditation) => {
    const category = meditation.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(meditation);
    return acc;
  }, {} as Record<string, MeditationItem[]>);

  const handleOpenPlayer = (meditation: MeditationItem) => {
    // Find the index of this meditation in the full list
    const index = meditations.findIndex(m => m.id === meditation.id);
    setPlayerIndex(index >= 0 ? index : 0);
    setPlayerMeditation(meditation);
    setShowPlayer(true);
    speakMeditationIfNeeded(meditation);
  };

  const handleNavigate = (newIndex: number) => {
    if (newIndex >= 0 && newIndex < meditations.length) {
      setPlayerIndex(newIndex);
      setPlayerMeditation(meditations[newIndex]);
      speakMeditationIfNeeded(meditations[newIndex]);
    }
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerMeditation(null);
    setCurrentIsFavorited(false);
    hybridTtsService.stop();
  };

  const handlePlayerFavoriteToggle = async () => {
    if (!user || !playerMeditation?.id) {
      toast({
        title: t('auth.signInRequired', "Sign in required"),
        description: t('auth.signInToSave', "Please sign in to save favorites"),
        variant: "destructive"
      });
      return;
    }
    
    try {
      const newFavStatus = await meditationFavoritesService.toggleFavorite(user.id, playerMeditation.id);
      setCurrentIsFavorited(newFavStatus);
      
      toast({
        title: newFavStatus ? t('meditation.addedToFavorites', "Added to favorites") : t('meditation.removedFromFavorites', "Removed from favorites"),
        description: newFavStatus 
          ? t('meditation.addedDescription', "This meditation has been added to your favorites")
          : t('meditation.removedDescription', "This meditation has been removed from your favorites")
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: t('common.error', "Error"),
        description: t('meditation.favoriteError', "Failed to update favorite status"),
        variant: "destructive"
      });
    }
  };

  const handleViewAll = (category: string) => {
    router.push(`/meditation?category=${category.toLowerCase()}`);
  };

  // Read category from query string for deep-link view
  const categoryParamRaw = typeof router.query.category === "string" ? router.query.category : undefined;
  const selectedCategoryItems = categoryParamRaw
    ? meditations.filter(
        (m) => (m.category || "").toLowerCase() === categoryParamRaw.toLowerCase()
      )
    : [];

  return (
    <AppLayout>
      <div className="min-h-screen">
        <div className="relative h-[40vh] md:h-[45vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600"></div>
          <div className="absolute inset-0 opacity-[0.07]">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.2) 1px, transparent 1px)`,
              backgroundSize: '50px 50px'
            }}></div>
          </div>
          <div className="absolute top-1/4 left-1/4 w-40 h-40 bg-indigo-300/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-1/3 right-1/4 w-48 h-48 bg-purple-300/20 rounded-full blur-3xl animate-float-delayed"></div>
          <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-pink-300/30 rounded-full blur-2xl animate-pulse"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20"></div>
          
          <div className="relative h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-4 sm:space-y-6 max-w-4xl mx-auto z-10">
              <Badge className="bg-white/25 text-white border-0 backdrop-blur-md hover:bg-white/35 transition-all text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 shadow-lg">
                <Moon className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5" />
                {t('meditation.library', "Meditation Library")}
              </Badge>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight px-4 drop-shadow-lg">
                {t('meditation.title', "Guided Meditations")}
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-white/95 max-w-2xl mx-auto leading-relaxed px-4 drop-shadow">
                {t('meditation.subtitle', "Transform your mind and connect with your inner wisdom")}
              </p>
              <div className="flex flex-wrap justify-center gap-4 sm:gap-6 pt-4 px-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">{meditations.length}+</p>
                  <p className="text-xs sm:text-sm text-white/90">{t('meditation.stats.sessions', "Sessions")}</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">{Object.keys(categorizedMeditations).length}</p>
                  <p className="text-xs sm:text-sm text-white/90">{t('meditation.stats.categories', "Categories")}</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">3k+</p>
                  <p className="text-xs sm:text-sm text-white/90">{t('meditation.stats.practitioners', "Practitioners")}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 100L60 90C120 80 240 60 360 50C480 40 600 40 720 45C840 50 960 60 1080 65C1200 70 1320 70 1380 70L1440 70V100H1380C1320 100 1200 100 1080 100C960 100 840 100 720 100C600 100 480 100 360 100C240 100 120 100 60 100H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        {categoryParamRaw ? (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground lowercase">
                {categoryParamRaw}
              </h2>
              <Button
                variant="ghost"
                onClick={() => router.push("/meditation")}
                className="text-muted-foreground hover:text-foreground uppercase text-sm font-medium"
              >
                {t('meditation.allCategories', "ALL CATEGORIES")}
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
                {t('meditation.noMeditations', "No meditations found in this category.")}
              </div>
            ) : (
              <div className={DEFAULT_CARD_GRID}>
                {selectedCategoryItems.map((meditation) => (
                  <Card
                    key={meditation.id}
                    className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 aspect-square"
                    onClick={() => handleOpenPlayer(meditation)}
                  >
                    <CardContent className="p-0 h-full relative">
                      <div className="absolute inset-0 overflow-hidden">
                        {meditation.image_url ? (
                          <img
                            src={meditation.image_url}
                            alt={meditation.title || meditation.description}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 opacity-80">
                            <div className="w-full h-full flex items-center justify-center">
                              <Moon className="w-16 h-16 text-white/30" />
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
                        {meditation.has_audio ? (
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
                          {meditation.title || meditation.description}
                        </h3>
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-white/90 font-medium">
                            {meditation.duration || t('meditation.defaultDuration', "10 Min")}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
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
            Object.entries(categorizedMeditations).map(([category, items]) => (
              <div key={category} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl sm:text-3xl font-bold text-foreground lowercase">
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
                  opts={{
                    align: "start",
                    loop: false,
                  }}
                  className="w-full"
                >
                  <CarouselContent className="-ml-2 md:-ml-4">
                    {items.map((meditation) => (
                      <CarouselItem
                        key={meditation.id}
                        className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/4"
                      >
                        <Card
                          className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 aspect-square"
                          onClick={() => handleOpenPlayer(meditation)}
                        >
                          <CardContent className="p-0 h-full relative">
                            <div className="absolute inset-0 overflow-hidden">
                              {meditation.image_url ? (
                                <img
                                  src={meditation.image_url}
                                  alt={meditation.title || meditation.description}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 opacity-80">
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Moon className="w-16 h-16 text-white/30" />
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
                              <Badge 
                                variant="outline" 
                                className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg"
                              >
                                {category}
                              </Badge>

                              {meditation.has_audio ? (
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
                                {meditation.title || meditation.description}
                              </h3>
                              <div className="flex items-center justify-between">
                                <p className="text-xs text-white/90 font-medium">
                                  {meditation.duration || t('meditation.defaultDuration', "10 Min")}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious className="hidden md:flex -left-12" />
                  <CarouselNext className="hidden md:flex -right-12" />
                </Carousel>
              </div>
            ))
          )}
        </div>
        )}
      </div>

      {showPlayer && playerMeditation && (
        <ImmersiveMediaPlayer
          title={playerMeditation.title || playerMeditation.description}
          subtitle={t('meditation.playingFrom', "PLAYING FROM THE")}
          category={playerMeditation.category}
          coverImage={playerMeditation.image_url || undefined}
          audioUrl={playerMeditation.audio_url || undefined}
          isFavorited={currentIsFavorited}
          onFavoriteToggle={handlePlayerFavoriteToggle}
          onClose={handleClosePlayer}
          contentArray={meditations}
          currentIndex={playerIndex}
          onNavigate={handleNavigate}
        />
      )}
    </AppLayout>
  );
}