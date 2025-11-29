import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  Pause, 
  Heart,
  Volume2,
  ChevronLeft,
  ChevronRight,
  Book
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { useToast } from "@/hooks/use-toast";
import type { AffirmationItem } from "@/services/contentLibraryService";

interface AffirmationCardProps {
  affirmation: AffirmationItem;
  currentIndex: number;
  totalCount: number;
  onPrevious: () => void;
  onNext: () => void;
  accentColor: string;
}

export function AffirmationCard({
  affirmation,
  currentIndex,
  totalCount,
  onPrevious,
  onNext,
  accentColor
}: AffirmationCardProps) {
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    checkFavoriteStatus();
    setIsPlaying(false); // Reset play state when affirmation changes
  }, [affirmation.id, user]);

  const checkFavoriteStatus = async () => {
    if (!user || !affirmation.id) return;
    try {
      const favorited = await affirmationFavoritesService.isFavorited(
        user.id,
        affirmation.id
      );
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

    if (!affirmation.id) return;

    try {
      setIsLoading(true);
      const newStatus = await affirmationFavoritesService.toggleFavorite(
        user.id,
        affirmation.id
      );
      setIsFavorited(newStatus);
      toast({
        title: newStatus ? "Added to favorites ❤️" : "Removed from favorites",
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
    } finally {
      setIsLoading(false);
    }
  };

  const hasAudio = affirmation.has_audio && affirmation.audio_url;
  const showNavigation = totalCount > 1;

  return (
    <Card className="border-2 shadow-2xl overflow-hidden transition-all duration-300 hover:shadow-3xl">
      <CardContent className="p-6 sm:p-8 space-y-6">
        {/* Header with badges and favorite */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            {hasAudio && (
              <Badge variant="secondary" className="gap-1.5">
                <Volume2 className="w-3 h-3" />
                Audio Guided
              </Badge>
            )}
            {!hasAudio && (
              <Badge variant="outline" className="gap-1.5">
                <Book className="w-3 h-3" />
                Read & Repeat
              </Badge>
            )}
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={handleToggleFavorite}
            disabled={isLoading}
            className="shrink-0 hover:scale-110 transition-transform"
          >
            <Heart 
              className={cn(
                "w-5 h-5 transition-all",
                isFavorited && "fill-red-500 text-red-500",
                !isFavorited && "text-muted-foreground"
              )}
            />
          </Button>
        </div>

        {/* Visual Progress Bar */}
        <div className="flex items-center justify-center py-4">
          <div className={cn(
            "w-full max-w-md h-2 rounded-full bg-gradient-to-r shadow-lg",
            accentColor
          )}></div>
        </div>

        {/* Affirmation Content */}
        <div className="min-h-[200px] flex items-center justify-center py-8">
          <div className="p-6 sm:p-8 bg-muted/30 rounded-2xl border-2 border-border backdrop-blur-sm">
            <p className="text-lg sm:text-xl md:text-2xl font-medium text-foreground text-center leading-relaxed">
              "{affirmation.content}"
            </p>
          </div>
        </div>

        {/* Audio Controls */}
        {hasAudio ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center">
              <Button
                size="lg"
                className={cn(
                  "w-16 h-16 sm:w-20 sm:h-20 rounded-full shadow-2xl transition-all hover:scale-105",
                  "bg-gradient-to-r text-white",
                  accentColor
                )}
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 sm:w-8 sm:h-8" />
                ) : (
                  <Play className="w-7 h-7 sm:w-8 sm:h-8" />
                )}
              </Button>
            </div>
            <p className="text-sm text-center text-muted-foreground">
              {isPlaying ? "Playing guided affirmation..." : "Tap to play guided affirmation"}
            </p>
          </div>
        ) : (
          <div className="text-center space-y-2 py-4">
            <p className="text-sm font-medium text-foreground">
              Read and repeat this affirmation
            </p>
            <p className="text-xs text-muted-foreground">
              Say it aloud or silently, feeling the words resonate within you
            </p>
          </div>
        )}

        {/* Navigation */}
        {showNavigation && (
          <div className="flex items-center justify-center gap-4 pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={onPrevious}
              disabled={currentIndex === 0}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            
            <span className="text-sm font-medium text-muted-foreground min-w-[60px] text-center">
              {currentIndex + 1} of {totalCount}
            </span>
            
            <Button
              variant="outline"
              size="sm"
              onClick={onNext}
              disabled={currentIndex === totalCount - 1}
              className="gap-2"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
