import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Download,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  ChevronDown,
  Share2,
  MoreVertical,
  X,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface MediaPlayerProps {
  title: string;
  subtitle?: string;
  category?: string;
  coverImage?: string;
  videoUrl?: string;
  audioUrl?: string;
  duration?: number; // in seconds
  isFavorited?: boolean;
  onFavoriteToggle?: () => Promise<void> | void;
  onClose?: () => void;
  className?: string;
  // NEW: Carousel navigation for text-only content
  contentArray?: any[]; // Array of all content items
  currentIndex?: number; // Current item index
  onNavigate?: (newIndex: number) => void; // Callback to navigate to new item
  canFavorite?: boolean;
}

export function ImmersiveMediaPlayer({
  title,
  subtitle,
  category,
  coverImage,
  videoUrl,
  audioUrl,
  duration = 300,
  isFavorited = false,
  onFavoriteToggle,
  onClose,
  className,
  contentArray = [],
  currentIndex = 0,
  onNavigate,
  canFavorite = true
}: MediaPlayerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<"off" | "one" | "all">("off");
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // NEW: Optimistic local favorite state synced from prop
  const [localFavorited, setLocalFavorited] = useState<boolean>(isFavorited);

  useEffect(() => {
    setLocalFavorited(isFavorited);
  }, [isFavorited]);

  // NEW: Swipe gesture state
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const mediaType = videoUrl ? "video" : audioUrl ? "audio" : null;
  const hasMedia = !!mediaType; // Whether this is audio/video or text-only
  const hasCarousel = contentArray.length > 1; // Whether carousel navigation is available
  const canNavigatePrev = currentIndex > 0;
  const canNavigateNext = currentIndex < contentArray.length - 1;

  // Hide mobile navigation when player opens
  useEffect(() => {
    // Add class to body to hide mobile nav
    document.body.classList.add("player-open");
    
    // Add custom style to hide mobile nav
    const style = document.createElement("style");
    style.id = "player-nav-hide";
    style.textContent = `
      .player-open nav[class*="fixed bottom-"] {
        display: none !important;
      }
      .player-open nav[class*="lg:hidden"] {
        display: none !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      // Clean up on unmount
      document.body.classList.remove("player-open");
      const existingStyle = document.getElementById("player-nav-hide");
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  useEffect(() => {
    const media = mediaType === "video" ? videoRef.current : audioRef.current;
    if (!media) return;

    const handleLoadedMetadata = () => {
      setTotalDuration(media.duration);
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(media.currentTime);
    };

    const handleEnded = () => {
      if (repeatMode === "one") {
        media.currentTime = 0;
        media.play();
      } else {
        setIsPlaying(false);
        setCurrentTime(0);
      }
    };

    media.addEventListener("loadedmetadata", handleLoadedMetadata);
    media.addEventListener("timeupdate", handleTimeUpdate);
    media.addEventListener("ended", handleEnded);

    return () => {
      media.removeEventListener("loadedmetadata", handleLoadedMetadata);
      media.removeEventListener("timeupdate", handleTimeUpdate);
      media.removeEventListener("ended", handleEnded);
    };
  }, [mediaType, repeatMode]);

  // NEW: Swipe gesture handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!hasMedia && hasCarousel && onNavigate) {
      // Swipe left (next)
      if (touchStart - touchEnd > 75 && canNavigateNext) {
        onNavigate(currentIndex + 1);
      }
      // Swipe right (previous)
      if (touchStart - touchEnd < -75 && canNavigatePrev) {
        onNavigate(currentIndex - 1);
      }
    }
  };

  // NEW: Carousel navigation handlers
  const handleNavigatePrev = () => {
    if (!hasMedia && hasCarousel && canNavigatePrev && onNavigate) {
      onNavigate(currentIndex - 1);
    } else if (hasMedia) {
      skip(-15); // Original behavior for media
    }
  };

  const handleNavigateNext = () => {
    if (!hasMedia && hasCarousel && canNavigateNext && onNavigate) {
      onNavigate(currentIndex + 1);
    } else if (hasMedia) {
      skip(15); // Original behavior for media
    }
  };

  const togglePlayPause = async () => {
    const media = mediaType === "video" ? videoRef.current : audioRef.current;
    if (!media) return;

    try {
      if (isPlaying) {
        media.pause();
        setIsPlaying(false);
      } else {
        setIsLoading(true);
        await media.play();
        setIsPlaying(true);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Playback error:", error);
      setIsLoading(false);
      toast({
        title: "Playback Error",
        description: "Unable to play media. Please try again.",
        variant: "destructive"
      });
    }
  };

  const skip = (seconds: number) => {
    const media = mediaType === "video" ? videoRef.current : audioRef.current;
    if (!media) return;
    
    media.currentTime = Math.max(0, Math.min(media.duration, media.currentTime + seconds));
  };

  const handleSeek = (value: number[]) => {
    const media = mediaType === "video" ? videoRef.current : audioRef.current;
    if (!media) return;
    
    const newTime = value[0];
    media.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    const media = mediaType === "video" ? videoRef.current : audioRef.current;
    if (!media) return;
    
    media.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const media = mediaType === "video" ? videoRef.current : audioRef.current;
    if (!media) return;
    
    if (isMuted) {
      media.volume = volume;
      setIsMuted(false);
    } else {
      media.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleRepeat = () => {
    setRepeatMode((prev) => {
      if (prev === "off") return "one";
      if (prev === "one") return "all";
      return "off";
    });
  };

  const handleFavorite = async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to save favorites",
        variant: "destructive"
      });
      return;
    }

    if (!onFavoriteToggle || !canFavorite) {
      if (navigator.vibrate) {
        navigator.vibrate(30);
      }
      toast({
        title: "Favorites not available",
        description: "You can favorite meditations, affirmations, and gratitude prompts."
      });
      return;
    }

    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    setLocalFavorited((prev) => !prev);

    try {
      const result = onFavoriteToggle();
      if (result && typeof (result as any).then === "function") {
        await (result as Promise<void>);
      }
    } catch (err) {
      // Revert optimistic update
      setLocalFavorited((prev) => !prev);

      const message = (err as Error)?.message || "";
      if (message === "Favorites unsupported for this content type") {
        toast({
          title: "Favorites not available",
          description: "You can favorite meditations, affirmations, and gratitude prompts."
        });
        return;
      }

      toast({
        title: "Error",
        description: "Failed to update favorite status",
        variant: "destructive"
      });
    }
  };

  const handleShare = async () => {
    // Add haptic feedback for mobile
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
    // Use native Web Share API if available (mobile devices)
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          text: `Check out this ${category || 'content'} on Thrive Wealthy Life: ${title}`,
          url: window.location.href
        });
        
        toast({
          title: "Shared successfully!",
          description: "Thanks for sharing this content"
        });
      } catch (error) {
        // User cancelled or share failed
        if ((error as Error).name !== 'AbortError') {
          console.error('Share error:', error);
          fallbackShare();
        }
      }
    } else {
      // Fallback for desktop or browsers without Web Share API
      fallbackShare();
    }
  };

  const fallbackShare = () => {
    // Copy link to clipboard
    const shareUrl = window.location.href;
    
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        toast({
          title: "Link copied!",
          description: "Share link has been copied to your clipboard"
        });
      }).catch(() => {
        toast({
          title: "Share feature",
          description: "Unable to copy link. Try sharing manually.",
          variant: "destructive"
        });
      });
    } else {
      toast({
        title: "Share this content",
        description: "Copy the page URL to share this content with others"
      });
    }
  };

  const handleDownload = () => {
    // Add haptic feedback for mobile
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
    toast({
      title: "Download feature coming soon!",
      description: "You'll be able to download content for offline use"
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div 
      className={cn(
        "fixed inset-0 z-50 bg-black flex flex-col",
        className
      )}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background - Video or Image */}
      <div className="absolute inset-0">
        {mediaType === "video" && videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            className="w-full h-full object-cover"
            playsInline
          />
        ) : coverImage ? (
          <>
            <img
              src={coverImage}
              alt={title}
              className="w-full h-full object-cover"
              onError={(e) => {
                const el = e.currentTarget as HTMLImageElement;
                el.onerror = null;
                el.src = "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=1200&q=80&fit=crop";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900" />
        )}
      </div>

      {/* Hidden audio element for audio-only content */}
      {mediaType === "audio" && audioUrl && (
        <audio ref={audioRef} src={audioUrl} preload="metadata" />
      )}

      {/* Header */}
      <div className="relative z-10 p-4 sm:p-6 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-white hover:bg-white/10 backdrop-blur-sm"
          >
            <ChevronDown className="w-6 h-6" />
          </Button>
          {category && (
            <Badge className="bg-white/20 text-white border-0 backdrop-blur-md">
              {category}
            </Badge>
          )}
          {/* NEW: Show position indicator for carousel */}
          {!hasMedia && hasCarousel && (
            <Badge className="bg-white/20 text-white border-0 backdrop-blur-md">
              {currentIndex + 1} of {contentArray.length}
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/10 backdrop-blur-sm"
        >
          <MoreVertical className="w-5 h-5" />
        </Button>
      </div>

      {/* Content - Centered */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-8">
        <div className="text-center space-y-4 max-w-2xl">
          {subtitle && (
            <p className="text-white/70 text-sm sm:text-base uppercase tracking-wider font-medium">
              {subtitle}
            </p>
          )}
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight px-4">
            {title}
          </h1>
          
          {/* NEW: Swipe hint for text-only content */}
          {!hasMedia && hasCarousel && (
            <p className="text-white/50 text-sm mt-6 animate-pulse">
              ← Swipe or tap arrows to navigate →
            </p>
          )}
        </div>
      </div>

      {/* Controls - Bottom */}
      <div className="relative z-10 p-4 sm:p-6 lg:p-8 pb-8 space-y-6">
        {/* Progress Bar - ONLY for media content */}
        {hasMedia && (
          <div className="space-y-2">
            <Slider
              value={[currentTime]}
              max={totalDuration}
              step={0.1}
              onValueChange={handleSeek}
              className="cursor-pointer"
            />
            <div className="flex items-center justify-between text-xs sm:text-sm text-white/70">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(totalDuration)}</span>
            </div>
          </div>
        )}

        {/* Row 1: Main Playback Controls */}
        <div className="flex items-center justify-center gap-6 sm:gap-10 lg:gap-16 mb-2">
          {/* Skip Backward / Previous Card Button */}
          <button
            onClick={handleNavigatePrev}
            disabled={!hasMedia && (!hasCarousel || !canNavigatePrev)}
            className={cn(
              "group flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full backdrop-blur-md border transition-all",
              (!hasMedia && (!hasCarousel || !canNavigatePrev))
                ? "bg-white/5 border-white/10 opacity-50 cursor-not-allowed"
                : "bg-white/10 hover:bg-white/20 border-white/20 hover:border-white/40 hover:scale-110 active:scale-95"
            )}
          >
            {!hasMedia && hasCarousel ? (
              <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            ) : (
              <SkipBack className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="currentColor" />
            )}
          </button>

          {/* Play/Pause Button - ONLY for media content */}
          {hasMedia && (
            <Button
              size="icon"
              onClick={togglePlayPause}
              disabled={isLoading}
              className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full bg-white text-black hover:bg-white/90 shadow-2xl transition-all hover:scale-105 active:scale-95"
            >
              {isLoading ? (
                <div className="w-8 h-8 sm:w-10 sm:h-10 border-4 border-black/20 border-t-black rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12" />
              ) : (
                <Play className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 ml-1" />
              )}
            </Button>
          )}

          {/* For text-only, show a read indicator or nothing in center */}
          {!hasMedia && (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center">
              <span className="text-white text-2xl">📖</span>
            </div>
          )}

          {/* Skip Forward / Next Card Button */}
          <button
            onClick={handleNavigateNext}
            disabled={!hasMedia && (!hasCarousel || !canNavigateNext)}
            className={cn(
              "group flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full backdrop-blur-md border transition-all",
              (!hasMedia && (!hasCarousel || !canNavigateNext))
                ? "bg-white/5 border-white/10 opacity-50 cursor-not-allowed"
                : "bg-white/10 hover:bg-white/20 border-white/20 hover:border-white/40 hover:scale-110 active:scale-95"
            )}
          >
            {!hasMedia && hasCarousel ? (
              <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            ) : (
              <SkipForward className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="currentColor" />
            )}
          </button>
        </div>

        {/* Row 2: 15s Indicators and Loop Button - ONLY for media */}
        {hasMedia && (
          <div className="flex items-center justify-center gap-8 sm:gap-12 lg:gap-20">
            {/* 15s Back Indicator */}
            <div className="flex items-center gap-2 text-white/70">
              <span className="text-sm sm:text-base font-medium">15</span>
            </div>

            {/* Loop/Repeat Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleRepeat}
              className={cn(
                "text-white hover:bg-white/10 backdrop-blur-sm rounded-full w-10 h-10 sm:w-12 sm:h-12",
                repeatMode !== "off" && "text-purple-400 bg-white/10"
              )}
              title={repeatMode === "off" ? "Loop off" : repeatMode === "one" ? "Loop one" : "Loop all"}
            >
              {repeatMode === "one" ? (
                <Repeat1 className="w-5 h-5 sm:w-6 sm:h-6" />
              ) : (
                <Repeat className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </Button>

            {/* 15s Forward Indicator */}
            <div className="flex items-center gap-2 text-white/70">
              <span className="text-sm sm:text-base font-medium">15</span>
            </div>
          </div>
        )}

        {/* Secondary Controls - Favorites, Volume, Share (properly spaced) */}
        <div className="w-full pt-4 border-t border-white/10">
          <div className="w-full grid grid-cols-3 items-center px-0 sm:px-0">

            {/* Favorite Button - Enhanced with better touch targets and RED when favorited */}
            <button
              onClick={handleFavorite}
              disabled={!canFavorite}
              className={cn(
                "justify-self-end",
                "flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full backdrop-blur-md border-2 transition-all",
                canFavorite ? "active:scale-90 touch-manipulation cursor-pointer" : "opacity-50 cursor-not-allowed",
                localFavorited 
                  ? "bg-white/10 hover:bg-white/20 border-red-500/60 hover:border-red-500/70 shadow-lg shadow-red-500/20" 
                  : "bg-white/10 hover:bg-white/20 border-white/30 hover:border-white/50"
              )}
              aria-label={localFavorited ? "Remove from favorites" : "Add to favorites"}
              aria-pressed={localFavorited}
              aria-disabled={!canFavorite}
              title={canFavorite ? (localFavorited ? "Remove from favorites" : "Add to favorites") : "Favorites unavailable for this content"}
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              <Heart
                fill={localFavorited ? "currentColor" : "none"}
                className={cn(
                  "w-7 h-7 sm:w-8 sm:h-8 transition-all pointer-events-none",
                  localFavorited ? "text-red-500 scale-110" : "text-white"
                )}
              />
            </button>

            {/* Center: Volume control if media; otherwise a spacer to keep Heart/Share apart */}
            {hasMedia ? (
              <div className="relative justify-self-center">
                <button
                  onClick={() => setShowVolumeSlider(!showVolumeSlider)}
                  onMouseEnter={() => setShowVolumeSlider(true)}
                  className={cn(
                    "flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full backdrop-blur-md border-2 transition-all active:scale-90",
                    "touch-manipulation cursor-pointer",
                    "bg-white/10 hover:bg-white/20 border-white/30 hover:border-white/50"
                  )}
                  aria-label="Volume control"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  {isMuted ? (
                    <VolumeX className="w-7 h-7 sm:w-8 sm:h-8 text-white pointer-events-none" />
                  ) : (
                    <Volume2 className="w-7 h-7 sm:w-8 sm:h-8 text-white pointer-events-none" />
                  )}
                </button>
                
                {showVolumeSlider && (
                  <div
                    className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-black/90 backdrop-blur-md rounded-lg p-3 w-32 shadow-xl"
                    onMouseLeave={() => setShowVolumeSlider(false)}
                  >
                    <Slider
                      value={[isMuted ? 0 : volume]}
                      max={1}
                      step={0.01}
                      onValueChange={handleVolumeChange}
                      className="cursor-pointer"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="w-14 h-14 sm:w-16 sm:h-16 justify-self-center" aria-hidden />
            )}

            {/* Share Button - Enhanced with native share support */}
            <button
              onClick={handleShare}
              className={cn(
                "justify-self-start",
                "flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full backdrop-blur-md border-2 transition-all active:scale-90",
                "touch-manipulation cursor-pointer",
                "bg-white/10 hover:bg-white/20 border-white/30 hover:border-white/50"
              )}
              aria-label="Share content"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              <Share2 className="w-7 h-7 sm:w-8 sm:h-8 text-white pointer-events-none" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
