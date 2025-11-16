import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  ChevronDown,
  Share2,
  MoreVertical,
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
  duration?: number;
  isFavorited?: boolean;
  onFavoriteToggle?: () => Promise<void> | void;
  onClose?: () => void;
  className?: string;
  contentArray?: any[];
  currentIndex?: number;
  onNavigate?: (newIndex: number) => void;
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
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<"off" | "one" | "all">("off");
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localFavorited, setLocalFavorited] = useState<boolean>(isFavorited);
  const [showControls, setShowControls] = useState(true);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const mediaType = videoUrl ? "video" : audioUrl ? "audio" : null;
  const hasMedia = !!mediaType;
  const hasCarousel = contentArray.length > 1;
  const canNavigatePrev = currentIndex > 0;
  const canNavigateNext = currentIndex < contentArray.length - 1;

  useEffect(() => {
    setLocalFavorited(isFavorited);
  }, [isFavorited]);

  // Hide mobile navigation
  useEffect(() => {
    document.body.classList.add("player-open");
    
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
      document.body.classList.remove("player-open");
      const existingStyle = document.getElementById("player-nav-hide");
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  // Add Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Auto-hide controls for video
  useEffect(() => {
    if (mediaType !== "video" || !isPlaying) return;

    const resetTimeout = () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      setShowControls(true);
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    };

    resetTimeout();

    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [isPlaying, mediaType]);

  // Media event listeners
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

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!hasMedia && hasCarousel && onNavigate) {
      if (touchStart - touchEnd > 75 && canNavigateNext) {
        onNavigate(currentIndex + 1);
      }
      if (touchStart - touchEnd < -75 && canNavigatePrev) {
        onNavigate(currentIndex - 1);
      }
    }
  };

  const handleNavigatePrev = () => {
    if (!hasMedia && hasCarousel && canNavigatePrev && onNavigate) {
      onNavigate(currentIndex - 1);
    } else if (hasMedia) {
      skip(-15);
    }
  };

  const handleNavigateNext = () => {
    if (!hasMedia && hasCarousel && canNavigateNext && onNavigate) {
      onNavigate(currentIndex + 1);
    } else if (hasMedia) {
      skip(15);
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
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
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
        if ((error as Error).name !== 'AbortError') {
          console.error('Share error:', error);
          fallbackShare();
        }
      }
    } else {
      fallbackShare();
    }
  };

  const fallbackShare = () => {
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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div 
      className={cn(
        "fixed inset-0 z-50 bg-black/85 flex items-center justify-center",
        "p-4 sm:p-6 lg:p-8",
        className
      )}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={() => mediaType === "video" && setShowControls(true)}
    >
      {/* Background Layer - Now constrained with horizontal margins */}
      <div className="relative w-full max-w-5xl h-full max-h-[88vh] rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/10">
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
                className="w-full h-full object-cover scale-110 blur-sm"
                onError={(e) => {
                  const el = e.currentTarget as HTMLImageElement;
                  el.onerror = null;
                  el.src = "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=1200&q=80&fit=crop";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/90" />
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[length:24px_24px] opacity-20" />
            </div>
          )}
        </div>

        {/* Hidden audio element */}
        {mediaType === "audio" && audioUrl && (
          <audio ref={audioRef} src={audioUrl} preload="metadata" />
        )}

        {/* Header - Enhanced with glass morphism */}
        <div 
          className={cn(
            "relative z-10 transition-all duration-500 ease-out",
            mediaType === "video" && !showControls && "translate-y-[-100%] opacity-0"
          )}
          style={{
            paddingTop: "max(env(safe-area-inset-top), 1rem)",
            paddingLeft: "max(env(safe-area-inset-left), 1rem)",
            paddingRight: "max(env(safe-area-inset-right), 1rem)"
          }}
        >
          <div className="backdrop-blur-xl bg-black/20 rounded-b-3xl border-b border-white/10 shadow-2xl px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="text-white hover:bg-white/10 rounded-full backdrop-blur-sm transition-transform hover:scale-110 active:scale-95"
                >
                  <ChevronDown className="w-6 h-6" />
                </Button>
                {category && (
                  <Badge className="bg-white/20 text-white border-0 backdrop-blur-md px-3 py-1 font-medium">
                    {category}
                  </Badge>
                )}
                {!hasMedia && hasCarousel && (
                  <Badge className="bg-gradient-to-r from-purple-500/30 to-blue-500/30 text-white border border-white/20 backdrop-blur-md px-3 py-1 font-medium">
                    {currentIndex + 1} of {contentArray.length}
                  </Badge>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/10 rounded-full backdrop-blur-sm transition-transform hover:scale-110 active:scale-95"
              >
                <MoreVertical className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Content - Enhanced typography and spacing */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 sm:px-12 lg:px-16 py-12">
          <div className="text-center space-y-6 max-w-3xl">
            {subtitle && (
              <p className="text-white/80 text-sm sm:text-base lg:text-lg uppercase tracking-[0.2em] font-semibold animate-fade-in">
                {subtitle}
              </p>
            )}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-white leading-[1.1] px-4 drop-shadow-2xl animate-fade-in-up">
              {title}
            </h1>
            
            {!hasMedia && hasCarousel && (
              <div className="mt-8 flex items-center justify-center gap-2 animate-pulse">
                <ChevronLeft className="w-5 h-5 text-white/50" />
                <p className="text-white/60 text-sm font-medium">
                  Swipe or tap arrows to navigate
                </p>
                <ChevronRight className="w-5 h-5 text-white/50" />
              </div>
            )}
          </div>
        </div>

        {/* Controls - Enhanced glass morphism and spacing */}
        <div 
          className={cn(
            "relative z-10 transition-all duration-500 ease-out",
            mediaType === "video" && !showControls && "translate-y-[100%] opacity-0"
          )}
          style={{
            paddingBottom: "max(env(safe-area-inset-bottom), 2rem)",
            paddingLeft: "max(env(safe-area-inset-left), 1.5rem)",
            paddingRight: "max(env(safe-area-inset-right), 1.5rem)"
          }}
        >
          <div className="backdrop-blur-2xl bg-gradient-to-t from-black/80 via-black/60 to-transparent rounded-t-3xl border-t border-white/10 shadow-2xl px-6 py-8 space-y-8">
            {/* Progress Bar */}
            {hasMedia && (
              <div className="space-y-3">
                <Slider
                  value={[currentTime]}
                  max={totalDuration}
                  step={0.1}
                  onValueChange={handleSeek}
                  className="cursor-pointer [&_[role=slider]]:w-5 [&_[role=slider]]:h-5 [&_[role=slider]]:border-4 [&_[role=slider]]:border-white [&_[role=slider]]:shadow-xl [&_[role=slider]]:transition-transform [&_[role=slider]]:hover:scale-125"
                />
                <div className="flex items-center justify-between text-sm font-medium text-white/80">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(totalDuration)}</span>
                </div>
              </div>
            )}

            {/* Main Controls */}
            <div className="flex items-center justify-center gap-8 sm:gap-12 lg:gap-20">
              <button
                onClick={handleNavigatePrev}
                disabled={!hasMedia && (!hasCarousel || !canNavigatePrev)}
                className={cn(
                  "group flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 lg:w-18 lg:h-18 rounded-full backdrop-blur-lg border-2 transition-all duration-300 shadow-xl",
                  (!hasMedia && (!hasCarousel || !canNavigatePrev))
                    ? "bg-white/5 border-white/10 opacity-40 cursor-not-allowed"
                    : "bg-white/15 hover:bg-white/25 border-white/30 hover:border-white/50 hover:scale-110 active:scale-95 hover:shadow-2xl"
                )}
              >
                {!hasMedia && hasCarousel ? (
                  <ChevronLeft className="w-7 h-7 sm:w-8 sm:h-8 text-white transition-transform group-hover:scale-110" />
                ) : (
                  <SkipBack className="w-6 h-6 sm:w-7 sm:h-7 text-white transition-transform group-hover:scale-110" fill="currentColor" />
                )}
              </button>

              {hasMedia && (
                <Button
                  size="icon"
                  onClick={togglePlayPause}
                  disabled={isLoading}
                  className="relative w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 rounded-full bg-white text-black hover:bg-white shadow-2xl transition-all hover:scale-105 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed border-4 border-white/20 backdrop-blur-sm"
                >
                  {isLoading ? (
                    <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-black/20 border-t-black rounded-full animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14" />
                  ) : (
                    <Play className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 ml-1" />
                  )}
                </Button>
              )}

              {!hasMedia && (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 backdrop-blur-lg border-2 border-white/30 flex items-center justify-center shadow-2xl">
                  <span className="text-4xl sm:text-5xl">📖</span>
                </div>
              )}

              <button
                onClick={handleNavigateNext}
                disabled={!hasMedia && (!hasCarousel || !canNavigateNext)}
                className={cn(
                  "group flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 lg:w-18 lg:h-18 rounded-full backdrop-blur-lg border-2 transition-all duration-300 shadow-xl",
                  (!hasMedia && (!hasCarousel || !canNavigateNext))
                    ? "bg-white/5 border-white/10 opacity-40 cursor-not-allowed"
                    : "bg-white/15 hover:bg-white/25 border-white/30 hover:border-white/50 hover:scale-110 active:scale-95 hover:shadow-2xl"
                )}
              >
                {!hasMedia && hasCarousel ? (
                  <ChevronRight className="w-7 h-7 sm:w-8 sm:h-8 text-white transition-transform group-hover:scale-110" />
                ) : (
                  <SkipForward className="w-6 h-6 sm:w-7 sm:h-7 text-white transition-transform group-hover:scale-110" fill="currentColor" />
                )}
              </button>
            </div>

            {/* Skip Indicators and Loop */}
            {hasMedia && (
              <div className="flex items-center justify-center gap-16 sm:gap-24">
                <div className="flex items-center gap-2 text-white/70 font-semibold">
                  <span className="text-base sm:text-lg">15s</span>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleRepeat}
                  className={cn(
                    "text-white hover:bg-white/10 backdrop-blur-sm rounded-full w-12 h-12 sm:w-14 sm:h-14 transition-all hover:scale-110 active:scale-95 border-2",
                    repeatMode !== "off" ? "text-purple-400 bg-white/15 border-purple-400/50" : "border-white/20"
                  )}
                >
                  {repeatMode === "one" ? (
                    <Repeat1 className="w-6 h-6" />
                  ) : (
                    <Repeat className="w-6 h-6" />
                  )}
                </Button>

                <div className="flex items-center gap-2 text-white/70 font-semibold">
                  <span className="text-base sm:text-lg">15s</span>
                </div>
              </div>
            )}

            {/* Secondary Controls */}
            <div className="pt-6 border-t border-white/10">
              <div className="grid grid-cols-3 items-center gap-4 max-w-md mx-auto">
                <button
                  onClick={handleFavorite}
                  disabled={!canFavorite}
                  className={cn(
                    "justify-self-end flex items-center justify-center w-16 h-16 sm:w-18 sm:h-18 rounded-full backdrop-blur-lg border-2 transition-all duration-300 shadow-xl",
                    canFavorite ? "active:scale-90 cursor-pointer" : "opacity-40 cursor-not-allowed",
                    localFavorited 
                      ? "bg-red-500/20 hover:bg-red-500/30 border-red-500/60 hover:border-red-500 shadow-red-500/20 hover:shadow-red-500/40" 
                      : "bg-white/15 hover:bg-white/25 border-white/30 hover:border-white/50"
                  )}
                >
                  <Heart
                    fill={localFavorited ? "currentColor" : "none"}
                    className={cn(
                      "w-8 h-8 transition-all duration-300",
                      localFavorited ? "text-red-500 scale-110" : "text-white group-hover:scale-110"
                    )}
                  />
                </button>

                {hasMedia ? (
                  <div className="relative justify-self-center">
                    <button
                      onClick={() => setShowVolumeSlider(!showVolumeSlider)}
                      onMouseEnter={() => setShowVolumeSlider(true)}
                      className="flex items-center justify-center w-16 h-16 sm:w-18 sm:h-18 rounded-full backdrop-blur-lg border-2 transition-all duration-300 shadow-xl bg-white/15 hover:bg-white/25 border-white/30 hover:border-white/50 hover:scale-110 active:scale-95"
                    >
                      {isMuted ? (
                        <VolumeX className="w-8 h-8 text-white" />
                      ) : (
                        <Volume2 className="w-8 h-8 text-white" />
                      )}
                    </button>
                    
                    {showVolumeSlider && (
                      <div
                        className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 bg-black/95 backdrop-blur-2xl rounded-2xl p-4 w-36 shadow-2xl border border-white/20"
                        onMouseLeave={() => setShowVolumeSlider(false)}
                      >
                        <Slider
                          value={[isMuted ? 0 : volume]}
                          max={1}
                          step={0.01}
                          onValueChange={handleVolumeChange}
                          className="cursor-pointer [&_[role=slider]]:w-4 [&_[role=slider]]:h-4"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-16 h-16 justify-self-center" />
                )}

                <button
                  onClick={handleShare}
                  className="justify-self-start flex items-center justify-center w-16 h-16 sm:w-18 sm:h-18 rounded-full backdrop-blur-lg border-2 transition-all duration-300 shadow-xl bg-white/15 hover:bg-white/25 border-white/30 hover:border-white/50 hover:scale-110 active:scale-95"
                >
                  <Share2 className="w-8 h-8 text-white" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
