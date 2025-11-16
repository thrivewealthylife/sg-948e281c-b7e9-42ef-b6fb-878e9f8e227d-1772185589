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
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Infinity,
  Download,
  ArrowLeft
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
  const [isShuffleOn, setIsShuffleOn] = useState(false);
  const [isLoopOn, setIsLoopOn] = useState(false);

  const mediaType = videoUrl ? "video" : audioUrl ? "audio" : null;
  const hasMedia = !!mediaType;
  const hasCarousel = contentArray.length > 1;
  const canNavigatePrev = currentIndex > 0;
  const canNavigateNext = currentIndex < contentArray.length - 1;

  useEffect(() => {
    setLocalFavorited(isFavorited);
  }, [isFavorited]);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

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
      if (repeatMode === "one" || isLoopOn) {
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
  }, [mediaType, repeatMode, isLoopOn]);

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

  const handleDownload = async () => {
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
    toast({
      title: "Download feature",
      description: "Download functionality coming soon!",
    });
  };

  const toggleShuffle = () => {
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }
    setIsShuffleOn((prev) => !prev);
    toast({
      title: isShuffleOn ? "Shuffle Off" : "Shuffle On",
      description: isShuffleOn ? "Playing in order" : "Playing in random order",
    });
  };

  const toggleLoop = () => {
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }
    setIsLoopOn((prev) => !prev);
    toast({
      title: isLoopOn ? "Loop Off" : "Loop On",
      description: isLoopOn ? "Will stop after this track" : "Will loop current content",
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
        "fixed inset-0 z-50 bg-black flex items-center justify-center",
        className
      )}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={() => mediaType === "video" && setShowControls(true)}
    >
      <div className="relative w-full h-full">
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
              <div className="absolute inset-0 bg-black/40" />
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[length:24px_24px] opacity-20" />
            </div>
          )}
        </div>

        {mediaType === "audio" && audioUrl && (
          <audio ref={audioRef} src={audioUrl} preload="metadata" />
        )}

        <div className="relative z-10 h-full flex flex-col">
          <div 
            className={cn(
              "transition-all duration-500 ease-out px-4 pt-safe pb-6",
              mediaType === "video" && !showControls && "translate-y-[-100%] opacity-0"
            )}
          >
            <div className="flex items-start gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="text-white hover:bg-white/10 rounded-full transition-transform hover:scale-110 active:scale-95 mt-1 flex-shrink-0"
              >
                <ArrowLeft className="w-6 h-6" />
              </Button>
              
              <div className="flex-1 space-y-4">
                <p className="text-white/70 text-xs sm:text-sm uppercase tracking-[0.3em] font-medium">
                  PLAYING FROM THE
                </p>
                <h1 className="text-white text-3xl sm:text-4xl md:text-5xl font-bold leading-tight">
                  {title}
                </h1>
              </div>
            </div>
          </div>

          <div className="flex-1" />

          <div 
            className={cn(
              "transition-all duration-500 ease-out px-8 py-8",
              mediaType === "video" && !showControls && "translate-y-[100%] opacity-0"
            )}
          >
            <div className="flex items-center justify-center gap-6 sm:gap-12">
              <button
                onClick={() => hasMedia ? skip(-15) : handleNavigatePrev()}
                disabled={!hasMedia && (!hasCarousel || !canNavigatePrev)}
                className={cn(
                  "flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 transition-all",
                  (!hasMedia && (!hasCarousel || !canNavigatePrev))
                    ? "opacity-40 cursor-not-allowed"
                    : "hover:scale-110 active:scale-95"
                )}
              >
                <SkipBack className="w-8 h-8 sm:w-10 sm:h-10 text-white" fill="currentColor" />
              </button>

              {hasMedia && (
                <button
                  onClick={() => skip(-15)}
                  className="relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 hover:scale-110 active:scale-95 transition-all"
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-3 border-white" />
                  </div>
                  <span className="relative text-white text-xs sm:text-sm font-bold">15</span>
                </button>
              )}

              {hasMedia ? (
                <button
                  onClick={togglePlayPause}
                  disabled={isLoading}
                  className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full hover:scale-105 active:scale-95 transition-all disabled:opacity-70"
                >
                  {isLoading ? (
                    <div className="w-12 h-12 sm:w-14 sm:h-14 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-16 h-16 sm:w-20 sm:h-20 text-white" fill="currentColor" />
                  ) : (
                    <Play className="w-16 h-16 sm:w-20 sm:h-20 text-white ml-2" fill="currentColor" />
                  )}
                </button>
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/10 flex items-center justify-center">
                  <span className="text-4xl">📖</span>
                </div>
              )}

              {hasMedia && (
                <button
                  onClick={() => skip(15)}
                  className="relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 hover:scale-110 active:scale-95 transition-all"
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-3 border-white" />
                  </div>
                  <span className="relative text-white text-xs sm:text-sm font-bold">15</span>
                </button>
              )}

              <button
                onClick={() => hasMedia ? skip(15) : handleNavigateNext()}
                disabled={!hasMedia && (!hasCarousel || !canNavigateNext)}
                className={cn(
                  "flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 transition-all",
                  (!hasMedia && (!hasCarousel || !canNavigateNext))
                    ? "opacity-40 cursor-not-allowed"
                    : "hover:scale-110 active:scale-95"
                )}
              >
                <SkipForward className="w-8 h-8 sm:w-10 sm:h-10 text-white" fill="currentColor" />
              </button>
            </div>
          </div>

          <div 
            className={cn(
              "transition-all duration-500 ease-out px-6 pb-safe",
              mediaType === "video" && !showControls && "translate-y-[100%] opacity-0"
            )}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between max-w-md mx-auto px-4">
                <button
                  onClick={handleFavorite}
                  disabled={!canFavorite}
                  className={cn(
                    "flex items-center justify-center w-12 h-12 transition-all",
                    canFavorite ? "hover:scale-110 active:scale-90" : "opacity-40 cursor-not-allowed"
                  )}
                >
                  <Heart
                    className={cn(
                      "w-7 h-7 sm:w-8 sm:h-8",
                      localFavorited ? "text-white fill-white" : "text-white/60"
                    )}
                    strokeWidth={2}
                  />
                </button>

                <button
                  onClick={toggleShuffle}
                  className="flex items-center justify-center w-12 h-12 hover:scale-110 active:scale-90 transition-all"
                >
                  <Shuffle
                    className={cn(
                      "w-7 h-7 sm:w-8 sm:h-8",
                      isShuffleOn ? "text-white" : "text-white/60"
                    )}
                    strokeWidth={2}
                  />
                </button>

                <button
                  onClick={toggleLoop}
                  className="flex items-center justify-center w-12 h-12 hover:scale-110 active:scale-90 transition-all"
                >
                  <Infinity
                    className={cn(
                      "w-7 h-7 sm:w-8 sm:h-8",
                      isLoopOn ? "text-white" : "text-white/60"
                    )}
                    strokeWidth={2}
                  />
                </button>

                <button
                  onClick={handleDownload}
                  className="flex items-center justify-center w-12 h-12 hover:scale-110 active:scale-90 transition-all"
                >
                  <Download className="w-7 h-7 sm:w-8 sm:h-8 text-white/60" strokeWidth={2} />
                </button>
              </div>

              {hasMedia && (
                <div className="space-y-3 px-2">
                  <Slider
                    value={[currentTime]}
                    max={totalDuration}
                    step={0.1}
                    onValueChange={handleSeek}
                    className="cursor-pointer [&_[role=slider]]:w-4 [&_[role=slider]]:h-4 [&_[role=slider]]:bg-white [&_[role=slider]]:border-0 [&_[role=slider]]:shadow-lg"
                  />
                  <div className="flex items-center justify-between text-sm font-medium text-white/80 px-1">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(totalDuration)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}