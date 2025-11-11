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
import { 
  Sparkles, 
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  Star,
  Heart,
  Zap
} from "lucide-react";
import {
  affirmationLibraryService,
  AffirmationItem
} from "@/services/contentLibraryService";
import { 
  affirmationReviewsService,
  ReviewStats 
} from "@/services/affirmationReviewsService";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export default function AffirmationsPage() {
  const router = useRouter();
  const { collection } = router.query;
  const { user } = useAuth();
  const { toast } = useToast();
  const [isPlaying, setIsPlaying] = useState(false);
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [refreshReviews, setRefreshReviews] = useState(0);

  useEffect(() => {
    loadAffirmations();
  }, []);

  useEffect(() => {
    if (collection && typeof collection === "string") {
      loadReviewStats(collection);
      if (user) {
        checkFavoriteStatus(collection);
      }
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

  const checkFavoriteStatus = async (category: string) => {
    if (!user) return;
    try {
      const favorited = await affirmationFavoritesService.isFavorited(user.id, category);
      setIsFavorited(favorited);
    } catch (error) {
      console.error("Error checking favorite status:", error);
    }
  };

  const handleToggleFavorite = async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to save favorites",
        variant: "destructive"
      });
      return;
    }

    if (typeof collection !== "string") return;

    try {
      const newStatus = await affirmationFavoritesService.toggleFavorite(user.id, collection);
      setIsFavorited(newStatus);
      toast({
        title: newStatus ? "Added to favorites" : "Removed from favorites",
        description: newStatus 
          ? "You can find this in your favorites" 
          : "Removed from your favorites"
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: "Error",
        description: "Failed to update favorites. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Group affirmations by category for collections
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

  if (selectedCollection) {
    const sampleAffirmations = [
      "I am worthy of all the abundance life has to offer",
      "Every day, in every way, I am becoming better and better",
      "I attract success and prosperity with ease and grace",
      "My potential is limitless, and I choose to expand it daily",
      "I am the creator of my reality and I choose to create magnificently"
    ];

    return (
      <AppLayout>
        <div className="min-h-screen">
          <div 
            className={`h-[40vh] bg-gradient-to-br ${selectedCollection.color} relative flex items-center justify-center`}
          >
            <div className="absolute inset-0 bg-black/20"></div>
            <div className="relative text-center text-white z-10 space-y-4 px-6">
              <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm">
                {selectedCollection.category}
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold">{selectedCollection.title}</h1>
              <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
                {selectedCollection.description}
              </p>
              
              {/* Rating Display */}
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
            
            {/* Favorite Button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-6 right-6 text-white hover:bg-white/20"
              onClick={handleToggleFavorite}
            >
              <Heart 
                className={`w-6 h-6 transition-all ${isFavorited ? 'fill-white' : ''}`}
              />
            </Button>
          </div>

          <div className="container mx-auto max-w-4xl p-6 space-y-8">
            <Card className="border-2 shadow-xl">
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">
                      Affirmation Practice
                    </h2>
                    <p className="text-muted-foreground">
                      {selectedCollection.itemCount} powerful affirmations to transform your beliefs
                    </p>
                  </div>
                  <Badge variant="outline" className="gap-2">
                    <Volume2 className="w-4 h-4" />
                    Audio & Visual
                  </Badge>
                </div>

                <div className="bg-muted/50 rounded-2xl p-8 space-y-6">
                  <div className="flex items-center justify-center">
                    <div className={`w-40 md:w-56 h-2 rounded-full bg-gradient-to-r ${selectedCollection.color} shadow`}></div>
                  </div>

                  <div className="space-y-4">
                    <div className="p-6 bg-background rounded-xl border-2 border-border">
                      <p className="text-lg font-medium text-foreground text-center leading-relaxed">
                        "I am worthy of all the abundance life has to offer"
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-4">
                      <Button
                        size="lg"
                        className="w-20 h-20 rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-2xl"
                        onClick={() => setIsPlaying(!isPlaying)}
                      >
                        {isPlaying ? (
                          <Pause className="w-8 h-8" />
                        ) : (
                          <Play className="w-8 h-8" />
                        )}
                      </Button>
                    </div>

                    <div className="flex items-center justify-center gap-3">
                      <Button variant="outline" size="sm">
                        Previous
                      </Button>
                      <span className="text-sm text-muted-foreground">1 / {selectedCollection.itemCount}</span>
                      <Button variant="outline" size="sm">
                        Next
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <h3 className="font-bold text-foreground">Sample Affirmations in this Collection</h3>
                  <ul className="space-y-3">
                    {sampleAffirmations.map((affirmation, index) => (
                      <li key={index} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                        <Star className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-foreground">{affirmation}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Review Form */}
            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-foreground">Share Your Experience</h3>
              <ReviewForm 
                category={selectedCollection.id}
                onReviewSubmitted={() => setRefreshReviews(prev => prev + 1)}
              />
            </div>

            {/* Reviews List */}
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
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen">
        {/* Enhanced Hero Section with Mobile-First Design */}
        <div className="relative h-[40vh] md:h-[45vh] overflow-hidden">
          {/* Warm Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500 via-orange-500 to-pink-500"></div>
          
          {/* Geometric Pattern Overlay */}
          <div className="absolute inset-0 opacity-[0.07]">
            <div className="absolute inset-0" style={{
              backgroundImage: `linear-gradient(30deg, transparent 48%, rgba(255,255,255,0.3) 49%, rgba(255,255,255,0.3) 51%, transparent 52%)`,
              backgroundSize: '80px 80px'
            }}></div>
          </div>
          
          {/* Floating Light Elements */}
          <div className="absolute top-1/4 left-1/4 w-40 h-40 bg-yellow-200/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-1/3 right-1/4 w-48 h-48 bg-pink-300/20 rounded-full blur-3xl animate-float-delayed"></div>
          <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-orange-200/30 rounded-full blur-2xl animate-pulse"></div>
          
          {/* Gradient Overlay for Depth */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20"></div>
          
          {/* Content Container */}
          <div className="relative h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-4 sm:space-y-6 max-w-4xl mx-auto z-10">
              {/* Badge */}
              <Badge className="bg-white/25 text-white border-0 backdrop-blur-md hover:bg-white/35 transition-all text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 shadow-lg">
                <Zap className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5" />
                Affirmation Library
              </Badge>
              
              {/* Main Heading - Mobile Responsive */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight px-4 drop-shadow-lg">
                Daily Affirmations
              </h1>
              
              {/* Subtitle - Mobile Responsive */}
              <p className="text-base sm:text-lg md:text-xl text-white/95 max-w-2xl mx-auto leading-relaxed px-4 drop-shadow">
                Reprogram your subconscious mind with powerful positive statements
              </p>
              
              {/* Stats Row */}
              <div className="flex flex-wrap justify-center gap-4 sm:gap-6 pt-4 px-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">500+</p>
                  <p className="text-xs sm:text-sm text-white/90">Affirmations</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">12</p>
                  <p className="text-xs sm:text-sm text-white/90">Categories</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 sm:px-6 sm:py-3 border border-white/30">
                  <p className="text-xl sm:text-2xl font-bold text-white">5k+</p>
                  <p className="text-xs sm:text-sm text-white/90">Active Users</p>
                </div>
              </div>
              
              {/* CTA Button */}
              <div className="pt-4 sm:pt-6 px-4">
                <Button 
                  size="lg" 
                  className="bg-white text-orange-600 hover:bg-white/90 font-semibold shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 w-full sm:w-auto"
                >
                  Begin Your Practice
                  <Heart className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          </div>
          
          {/* Bottom Curve Divider */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 100L60 90C120 80 240 60 360 50C480 40 600 40 720 45C840 50 960 60 1080 65C1200 70 1320 70 1380 70L1440 70V100H1380C1320 100 1200 100 1080 100C960 100 840 100 720 100C600 100 480 100 360 100C240 100 120 100 60 100H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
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
