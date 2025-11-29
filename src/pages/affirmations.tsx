import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/star-rating";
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
  Zap,
  Heart,
  Play,
  Volume2,
  BookOpen,
  ChevronRight
} from "lucide-react";
import {
  affirmationLibraryService,
  AffirmationItem
} from "@/services/contentLibraryService";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { DEFAULT_CARD_GRID } from "@/lib/utils";
import { hybridTtsService, type TTSPreferences } from "@/services/hybridTtsService";

export default function AffirmationsPage() {
  const router = useRouter();
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerContent, setPlayerContent] = useState<AffirmationItem | null>(null);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [ttsPrefs, setTtsPrefs] = useState<TTSPreferences | null>(null);
  
  // NEW: Track favorite status for the currently playing content
  const [currentIsFavorited, setCurrentIsFavorited] = useState(false);

  useEffect(() => {
    loadAffirmations();
  }, []);
  // Load TTS preferences once user is available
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
      
      // DEBUG: Log loaded data to track image_url presence
      console.log("=== AFFIRMATIONS LOADED ===");
      console.log("Total affirmations:", data.length);
      console.log("Affirmations with images:", data.filter(a => a.image_url).length);
      console.log("Affirmations without images:", data.filter(a => !a.image_url).length);
      
      // Log any items missing image_url
      const missingImages = data.filter(a => !a.image_url);
      if (missingImages.length > 0) {
        console.warn("⚠️ WARNING: Some affirmations are missing image_url:");
        missingImages.forEach(item => {
          console.log(`- ${item.title || item.content} (ID: ${item.id})`);
        });
      }
      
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
      // Ensure no TTS overlaps when real audio is present
      hybridTtsService.stop();
    }
  };

  // Group affirmations by category
  const categorizedAffirmations = affirmations.reduce((acc, affirmation) => {
    const category = affirmation.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(affirmation);
    return acc;
  }, {} as Record<string, AffirmationItem[]>);

  // Read category from query string for deep-link view
  const categoryParamRaw = typeof router.query.category === "string" ? router.query.category : undefined;
  const selectedCategoryItems = categoryParamRaw
    ? affirmations.filter(
        (a) => (a.category || "").toLowerCase() === categoryParamRaw.toLowerCase()
      )
    : [];

  const handleOpenPlayer = (affirmation: AffirmationItem) => {
    // Find the index of this affirmation in the full list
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
        title: "Sign in required",
        description: "Please sign in to save favorites",
        variant: "destructive"
      });
      return;
    }
    
    try {
      const newFavStatus = await affirmationFavoritesService.toggleFavorite(user.id, playerContent.id);
      setCurrentIsFavorited(newFavStatus);
      
      toast({
        title: newFavStatus ? "Added to favorites" : "Removed from favorites",
        description: newFavStatus 
          ? "This affirmation has been added to your favorites" 
          : "This affirmation has been removed from your favorites"
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: "Error",
        description: "Failed to update favorite status",
        variant: "destructive"
      });
    }
  };

  const handleViewAll = (category: string) => {
    router.push(`/affirmations?category=${category.toLowerCase()}`);
  };

  return (
    <AppLayout>
      <div className="min-h-screen">
        {/* Hero Section */}
        <div className="relative h-[40vh] md:h-[45vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500 via-orange-500 to-pink-500"></div>
          <div className="absolute inset-0 opacity-[0.07]">
            <div className="absolute inset-0" style={{
              backgroundImage: `linear-gradient(30deg, transparent 48%, rgba(255,255,255,0.3) 49%, rgba(255,255,255,0.3) 51%, transparent 52%)`,
              backgroundSize: '80px 80px'
            }}></div>
          </div>
          <div className="absolute top-1/4 left-1/4 w-40 h-40 bg-yellow-200/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-1/3 right-1/4 w-48 h-48 bg-pink-300/20 rounded-full blur-3xl animate-float-delayed"></div>
          <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-orange-200/30 rounded-full blur-2xl animate-pulse"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20"></div>
          
          <div className="relative h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-4 sm:space-y-6 max-w-4xl mx-auto z-10">
              <Badge className="bg-white/25 text-white border-0 backdrop-blur-md hover:bg-white/35 transition-all text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 shadow-lg">
                <Zap className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5" />
                Affirmation Library
              </Badge>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight px-4 drop-shadow-lg">
                Daily Affirmations
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-white/95 max-w-2xl mx-auto leading-relaxed px-4 drop-shadow">
                Reprogram your subconscious mind with powerful positive statements
              </p>
              <div className="flex flex-wrap justify-center gap-4 sm:gap-6 pt-4 px-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">{affirmations.length}+</p>
                  <p className="text-xs sm:text-sm text-white/90">Affirmations</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">{Object.keys(categorizedAffirmations).length}</p>
                  <p className="text-xs sm:text-sm text-white/90">Categories</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">5k+</p>
                  <p className="text-xs sm:text-sm text-white/90">Active Users</p>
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

        {/* Categories or Single Category View */}
        {categoryParamRaw ? (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground lowercase">
                {categoryParamRaw}
              </h2>
              <Button
                variant="ghost"
                onClick={() => router.push("/affirmations")}
                className="text-muted-foreground hover:text-foreground uppercase text-sm font-medium"
              >
                ALL CATEGORIES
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
                No affirmations found in this category.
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
                        <Badge 
                          variant="outline" 
                          className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg"
                        >
                          {affirmation.category}
                        </Badge>
                        {affirmation.has_audio ? (
                          <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                            <Volume2 className="w-3 h-3" />
                            <span className="hidden sm:inline">Audio</span>
                          </Badge>
                        ) : (
                          <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                            <BookOpen className="w-3 h-3" />
                            <span className="hidden sm:inline">Text</span>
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
              Object.entries(categorizedAffirmations).map(([category, items]) => (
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
                      VIEW ALL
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
                                    <span className="hidden sm:inline">Audio</span>
                                  </Badge>
                                ) : (
                                  <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                    <BookOpen className="w-3 h-3" />
                                    <span className="hidden sm:inline">Text</span>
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
                    <CarouselPrevious className="hidden md:flex -left-12" />
                    <CarouselNext className="hidden md:flex -right-12" />
                  </Carousel>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Immersive Media Player with carousel navigation */}
      {showPlayer && playerContent && (
        <ImmersiveMediaPlayer
          title={playerContent.content}
          subtitle="PLAYING FROM THE"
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
