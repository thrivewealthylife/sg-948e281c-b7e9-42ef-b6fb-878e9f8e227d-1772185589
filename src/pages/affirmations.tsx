
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { ContentCollection, Collection } from "@/components/ContentCollection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/star-rating";
import { ReviewsList } from "@/components/ReviewsList";
import { ReviewForm } from "@/components/ReviewForm";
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
  ArrowLeft,
  Zap,
  Heart,
  Play,
  Volume2,
  BookOpen
} from "lucide-react";
import {
  affirmationLibraryService,
  AffirmationItem
} from "@/services/contentLibraryService";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { 
  affirmationReviewsService,
  ReviewStats 
} from "@/services/affirmationReviewsService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function AffirmationsPage() {
  const router = useRouter();
  const { collection } = router.query;
  const { user } = useAuth();
  const { toast } = useToast();
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [refreshReviews, setRefreshReviews] = useState(0);
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerAffirmation, setPlayerAffirmation] = useState<AffirmationItem | null>(null);

  useEffect(() => {
    loadAffirmations();
  }, []);

  useEffect(() => {
    if (collection && typeof collection === "string") {
      loadReviewStats(collection);
    }
  }, [collection, user, refreshReviews]);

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

  const loadReviewStats = async (category: string) => {
    try {
      const stats = await affirmationReviewsService.getReviewStats(category);
      setReviewStats(stats);
    } catch (error) {
      console.error("Error loading review stats:", error);
    }
  };

  const affirmationCollections: Collection[] = Array.from(
    new Set(affirmations.map(a => a.category))
  ).map(category => {
    const categoryItems = affirmations.filter(a => a.category === category);
    const icons: Record<string, string> = {
      love: "💕",
      success: "🏆",
      happiness: "😊",
      abundance: "💰",
      confidence: "⚡",
      health: "🌿"
    };
    const colors: Record<string, string> = {
      love: "from-rose-400 to-pink-500",
      success: "from-amber-400 to-orange-500",
      happiness: "from-yellow-400 to-amber-500",
      abundance: "from-green-400 to-emerald-500",
      confidence: "from-orange-400 to-red-500",
      health: "from-teal-400 to-cyan-500"
    };
    
    return {
      id: category.toLowerCase(),
      title: category.charAt(0).toUpperCase() + category.slice(1),
      description: categoryItems[0]?.content?.substring(0, 100) || "Powerful affirmations",
      icon: icons[category.toLowerCase()] || "✨",
      itemCount: categoryItems.length,
      duration: "3-5 min",
      category: "Affirmations",
      color: colors[category.toLowerCase()] || "from-amber-400 to-orange-500",
      href: `/affirmations?collection=${category.toLowerCase()}`
    };
  });

  const selectedCollection = collection 
    ? affirmationCollections.find(c => c.id === collection)
    : null;

  const handleOpenPlayer = (affirmation: AffirmationItem) => {
    setPlayerAffirmation(affirmation);
    setShowPlayer(true);
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerAffirmation(null);
  };

  const handlePlayerFavoriteToggle = async () => {
    if (!user || !playerAffirmation?.id) return;
    try {
      await affirmationFavoritesService.toggleFavorite(user.id, playerAffirmation.id);
      loadAffirmations();
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  if (selectedCollection) {
    const collectionAffirmations = affirmations.filter(a => a.category.toLowerCase() === selectedCollection.id);

    return (
      <AppLayout>
        <div className="min-h-screen">
          <div 
            className={`h-[35vh] bg-gradient-to-br ${selectedCollection.color} relative flex items-center justify-center`}
          >
            <div className="absolute inset-0 bg-black/20"></div>
            <div className="relative text-center text-white z-10 space-y-4 px-6">
              <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm">
                {selectedCollection.category}
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold">{selectedCollection.title}</h1>
              
              {reviewStats && reviewStats.totalReviews > 0 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <StarRating rating={reviewStats.averageRating} size="md" />
                  <span className="text-white/90 font-medium">
                    {reviewStats.averageRating.toFixed(1)} ({reviewStats.totalReviews} {reviewStats.totalReviews === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-6 left-6 text-white hover:bg-white/20"
              onClick={() => router.push("/affirmations")}
            >
              <ArrowLeft className="w-6 h-6" />
            </Button>
          </div>

          <div className="container mx-auto max-w-7xl p-4 sm:p-6 space-y-8 -mt-24 relative z-20">
            {isLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-4 space-y-3">
                      <Skeleton className="h-40 w-full rounded-lg" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Carousel
                opts={{
                  align: "start",
                  loop: true,
                }}
                className="w-full"
              >
                <CarouselContent className="-ml-2 md:-ml-4">
                  {collectionAffirmations.map((affirmation) => (
                    <CarouselItem
                      key={affirmation.id}
                      className="pl-2 md:pl-4 basis-1/2 lg:basis-1/4"
                    >
                      <Card
                        className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-105 overflow-hidden border-2 hover:border-brand-primary/50"
                        onClick={() => handleOpenPlayer(affirmation)}
                      >
                        <CardContent className="p-0 space-y-3">
                          {/* Cover Image */}
                          <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900">
                            {affirmation.image_url ? (
                              <img
                                src={affirmation.image_url}
                                alt={affirmation.title || affirmation.content}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Sparkles className="w-12 h-12 text-muted-foreground/30" />
                              </div>
                            )}
                            
                            {/* Gradient Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                            
                            {/* Play Button Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                              <div className="w-16 h-16 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-2xl">
                                <Play className="w-8 h-8 text-brand-primary ml-1" />
                              </div>
                            </div>

                            {/* Audio Badge */}
                            {affirmation.has_audio && (
                              <Badge className="absolute top-3 right-3 bg-white/90 text-gray-900 border-0 backdrop-blur-sm gap-1.5">
                                <Volume2 className="w-3 h-3" />
                                Audio
                              </Badge>
                            )}

                            {!affirmation.has_audio && (
                              <Badge className="absolute top-3 right-3 bg-white/90 text-gray-900 border-0 backdrop-blur-sm gap-1.5">
                                <BookOpen className="w-3 h-3" />
                                Text
                              </Badge>
                            )}
                          </div>

                          {/* Card Content */}
                          <div className="p-4 space-y-2">
                            <h3 className="font-semibold text-sm line-clamp-2 leading-tight">
                              {affirmation.title || affirmation.content}
                            </h3>
                            <Badge variant="outline" className="text-xs">
                              {affirmation.category}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="hidden md:flex -left-12" />
                <CarouselNext className="hidden md:flex -right-12" />
              </Carousel>
            )}

            <div className="space-y-4 pt-8">
              <h3 className="text-2xl font-bold text-foreground">Share Your Experience</h3>
              <ReviewForm 
                category={selectedCollection.id}
                onReviewSubmitted={() => setRefreshReviews(prev => prev + 1)}
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-foreground">Community Reviews</h3>
                {reviewStats && reviewStats.totalReviews > 0 && (
                  <Badge variant="secondary">
                    {reviewStats.totalReviews} {reviewStats.totalReviews === 1 ? 'review' : 'reviews'}
                  </Badge>
                )}
              </div>
              <ReviewsList category={selectedCollection.id} key={refreshReviews} />
            </div>
          </div>
        </div>

        {/* Immersive Media Player */}
        {showPlayer && playerAffirmation && (
          <ImmersiveMediaPlayer
            title={playerAffirmation.content}
            subtitle="PLAYING FROM THE"
            category={playerAffirmation.category}
            coverImage={playerAffirmation.image_url || undefined}
            audioUrl={playerAffirmation.audio_url || undefined}
            isFavorited={false}
            onFavoriteToggle={handlePlayerFavoriteToggle}
            onClose={handleClosePlayer}
          />
        )}
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen">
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
                  <p className="text-xl sm:text-2xl font-bold text-white">{affirmationCollections.length}</p>
                  <p className="text-xs sm:text-sm text-white/90">Categories</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">5k+</p>
                  <p className="text-xs sm:text-sm text-white/90">Active Users</p>
                </div>
              </div>
              <div className="pt-4 sm:pt-6 px-4">
                <Button 
                  size="lg" 
                  className="bg-white text-orange-600 hover:bg-white/90 font-semibold shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 w-full sm:w-auto"
                  onClick={() => document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Begin Your Practice
                  <Heart className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 100L60 90C120 80 240 60 360 50C480 40 600 40 720 45C840 50 960 60 1080 65C1200 70 1320 70 1380 70L1440 70V100H1380C1320 100 1200 100 1080 100C960 100 840 100 720 100C600 100 480 100 360 100C240 100 120 100 60 100H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div id="collections" className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <ContentCollection
            collections={affirmationCollections}
            title="Choose Your Focus"
            description="Select an affirmation collection that aligns with your current intentions"
          />
        </div>
      </div>
    </AppLayout>
  );
}
