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
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import { AnimatedBackground } from "@/components/AnimatedBackground";

export interface MediaPlayerProps {
  title: string;
  subtitle?: string;
  category?: string;
  coverImage?: string;
  animationType?: "lottie" | "webp" | "gif" | "css" | "video" | null;
  animationUrl?: string;
  backgroundVideoUrl?: string;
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
  backgroundVideoUrl,
  animationType,
  animationUrl,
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
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false); // Visual mode: false = cover, true = animation
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<"off" | "one" | "all">("off");
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localFavorited, setLocalFavorited] = useState<boolean>(isFavorited);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [isShuffleOn, setIsShuffleOn] = useState(false);
  const [isLoopOn, setIsLoopOn] = useState(false);

  const mediaType = videoUrl ? "video" : audioUrl ? "audio" : null;
  const hasMedia = !!mediaType;
  const hasCarousel = contentArray.length > 1;
  const canNavigatePrev = currentIndex > 0;
  const canNavigateNext = currentIndex < contentArray.length - 1;
  const hasAnimation = !!(backgroundVideoUrl || (animationType && animationUrl));

  // DEBUG: Log what we have
  useEffect(() => {
    console.log('🎬 ImmersiveMediaPlayer Debug:', {
      hasAnimation,
      backgroundVideoUrl,
      animationType,
      animationUrl,
      coverImage,
      isPlaying,
      showAnimation
    });
  }, [hasAnimation, backgroundVideoUrl, animationType, animationUrl, coverImage, isPlaying, showAnimation]);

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
        setShowAnimation(false);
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

  const toggleVisualMode = () => {
    if (!hasAnimation) return;
    if (!isPlaying) return;
    
    setShowAnimation(prev => {
      const newValue = !prev;
      console.log('Toggling visual mode:', prev, '→', newValue);
      return newValue;
    });
    
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }
    
    toast({
      title: !showAnimation ? "Animation Mode" : "Cover Mode",
      description: !showAnimation ? "Showing animation" : "Showing cover image",
    });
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

    if (!onFavoriteToggle) {
      if (navigator.vibrate) {
        navigator.vibrate(30);
      }
      toast({
        title: "Favorites not available",
        description: "This content type doesn't support favorites yet."
      });
      return;
    }

    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    const previousState = localFavorited;
    setLocalFavorited(!localFavorited);

    try {
      await onFavoriteToggle();
      toast({
        title: localFavorited ? "Removed from favorites" : "Added to favorites",
        description: localFavorited ? "Content removed from your favorites" : "Content saved to your favorites"
      });
    } catch (err) {
      setLocalFavorited(previousState);
      const message = (err as Error)?.message || "";
      toast({
        title: "Error",
        description: message || "Failed to update favorite status",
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
          text: `Check out this ${category || "content"} on Thrive Wealthy Life: ${title}`,
          url: window.location.href
        });
        toast({
          title: "Shared successfully!",
          description: "Thanks for sharing this content"
        });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          console.error("Share error:", error);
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

    const downloadUrl = videoUrl || audioUrl;
    if (!downloadUrl) {
      toast({
        title: "Download unavailable",
        description: "No media file available for download",
        variant: "destructive"
      });
      return;
    }

    try {
      toast({
        title: "Downloading...",
        description: "Your download will start shortly"
      });

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `${title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_${Date.now()}.${videoUrl ? "mp4" : "mp3"}`;
      link.target = "_blank";
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => {
        toast({
          title: "Download started",
          description: "Check your downloads folder"
        });
      }, 1000);
    } catch (error) {
      console.error("Download error:", error);
      toast({
        title: "Download failed",
        description: "Unable to download the file. Please try again.",
        variant: "destructive"
      });
    }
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
        "fixed inset-0 z-50 flex flex-col overflow-hidden",
        className
      )}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background Layer - NOW CLICKABLE */}
      <div 
        className="absolute inset-0 z-0"
        onClick={toggleVisualMode}
        style={{ cursor: hasAnimation && isPlaying ? 'pointer' : 'default' }}
      >
        {showAnimation && hasAnimation ? (
          /* ANIMATION MODE: Show animation when user taps screen while playing */
          mediaType === "video" && videoUrl ? (
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-full object-cover"
              loop
              playsInline
              preload="metadata"
            />
          ) : (
            <AnimatedBackground
              animationType={backgroundVideoUrl ? "video" : animationType}
              animationUrl={animationUrl}
              videoUrl={backgroundVideoUrl}
              imageUrl={coverImage}
              alt={title}
              gradientTheme={
                category?.toLowerCase().includes("meditation") ? "meditation" :
                category?.toLowerCase().includes("affirmation") ? "affirmation" :
                category?.toLowerCase().includes("gratitude") ? "gratitude" :
                "visualization"
              }
            />
          )
        ) : (
          /* COVER MODE: Show cover image by default - FULL 9:16 IMAGE WITH BLURRED BACKGROUND */
          <>
            {coverImage ? (
              <>
                {/* Blurred background layer (fills screen, heavily blurred) */}
                <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                  <img
                    src={coverImage}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover blur-3xl scale-110 opacity-50"
                    aria-hidden="true"
                  />
                </div>
                
                {/* Main image layer (9:16 format, centered, not cropped) */}
                <div className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none">
                  <img
                    src={coverImage}
                    alt={title}
                    className="max-w-full max-h-full object-contain"
                    style={{ objectFit: 'contain' }}
                  />
                </div>
              </>
            ) : (
              <div className={cn(
                "absolute inset-0 w-full h-full",
                category?.toLowerCase().includes("meditation") 
                  ? "bg-gradient-to-br from-indigo-900 via-purple-900 to-blue-900"
                  : category?.toLowerCase().includes("affirmation")
                  ? "bg-gradient-to-br from-rose-900 via-pink-900 to-orange-900"
                  : category?.toLowerCase().includes("gratitude")
                  ? "bg-gradient-to-br from-amber-900 via-orange-900 to-red-900"
                  : "bg-gradient-to-br from-violet-900 via-purple-900 to-fuchsia-900"
              )} />
            )}
          </>
        )}
        
        {/* Audio element (hidden, for audio-only content) */}
        {mediaType === "audio" && audioUrl && (
          <audio ref={audioRef} src={audioUrl} preload="metadata" />
        )}
      </div>

      {/* Dark overlays for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80 z-[1] pointer-events-none" />

      {/* Floating Content Layer - NOW WITH pointer-events-auto ON INTERACTIVE SECTIONS */}
      <div className="relative z-10 flex flex-col h-full">
        {/* TOP: Title and Back Button */}
        <div className="flex-shrink-0 px-6 pt-safe pt-8 pb-4 pointer-events-auto">
          <div className="w-full flex items-start gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onClose?.();
              }}
              className="text-white hover:bg-white/20 backdrop-blur-sm rounded-full transition-all hover:scale-110 active:scale-95 flex-shrink-0 shadow-lg"
            >
              <ArrowLeft className="w-6 h-6" />
            </Button>

            <div className="flex-1 space-y-2">
              <p className="text-white/80 text-xs sm:text-sm uppercase tracking-[0.3em] font-medium drop-shadow-lg">
                {showAnimation ? "ANIMATION MODE" : "COVER MODE"}
              </p>
              <h1 className="text-white text-2xl sm:text-3xl md:text-4xl font-bold leading-tight drop-shadow-2xl">
                {title}
              </h1>
              {subtitle && (
                <p className="text-white/70 text-sm sm:text-base drop-shadow-lg">
                  {subtitle}
                </p>
              )}
              {hasAnimation && isPlaying && (
                <div className="mt-2 p-2 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                  <p className="text-white/90 text-xs drop-shadow-lg flex items-center gap-2">
                    <span className="text-lg">💡</span>
                    <span>Tap anywhere on screen to toggle animation mode</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MIDDLE: Flexible spacer - clicks pass through to background */}
        <div className="flex-1 pointer-events-none" />

        {/* BOTTOM: Player Controls */}
        <div className="flex-shrink-0 px-6 pb-safe pb-8 pointer-events-auto">
          <div className="max-w-2xl mx-auto w-full space-y-6">
            <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border border-white/10">
              {/* Main Controls */}
              <div className="flex items-center justify-center gap-6 sm:gap-10 mb-6">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNavigatePrev();
                  }}
                  disabled={!hasMedia && (!hasCarousel || !canNavigatePrev)}
                  className={cn(
                    "flex items-center justify-center w-12 h-12 transition-all",
                    (!hasMedia && (!hasCarousel || !canNavigatePrev))
                      ? "opacity-40 cursor-not-allowed"
                      : "hover:scale-110 active:scale-95"
                  )}
                >
                  <SkipBack className="w-7 h-7 text-white drop-shadow-lg" fill="currentColor" />
                </button>

                {hasMedia && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      skip(-15);
                    }}
                    className="relative flex items-center justify-center w-12 h-12 hover:scale-110 active:scale-95 transition-all"
                  >
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full border-2 border-white drop-shadow-lg" />
                    </div>
                    <span className="relative text-white text-xs font-bold drop-shadow-lg">15</span>
                  </button>
                )}

                {hasMedia ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePlayPause();
                    }}
                    disabled={isLoading}
                    className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 hover:scale-105 active:scale-95 transition-all disabled:opacity-70 shadow-2xl"
                  >
                    {isLoading ? (
                      <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-12 h-12 sm:w-14 sm:h-14 text-white drop-shadow-lg" fill="currentColor" />
                    ) : (
                      <Play className="w-12 h-12 sm:w-14 sm:h-14 text-white ml-1 drop-shadow-lg" fill="currentColor" />
                    )}
                  </button>
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-2xl">
                    <span className="text-4xl drop-shadow-lg">📖</span>
                  </div>
                )}

                {hasMedia && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      skip(15);
                    }}
                    className="relative flex items-center justify-center w-12 h-12 hover:scale-110 active:scale-95 transition-all"
                  >
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full border-2 border-white drop-shadow-lg" />
                    </div>
                    <span className="relative text-white text-xs font-bold drop-shadow-lg">15</span>
                  </button>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    hasMedia ? skip(15) : handleNavigateNext();
                  }}
                  disabled={!hasMedia && (!hasCarousel || !canNavigateNext)}
                  className={cn(
                    "flex items-center justify-center w-12 h-12 transition-all",
                    (!hasMedia && (!hasCarousel || !canNavigateNext))
                      ? "opacity-40 cursor-not-allowed"
                      : "hover:scale-110 active:scale-95"
                  )}
                >
                  <SkipForward className="w-7 h-7 text-white drop-shadow-lg" fill="currentColor" />
                </button>
              </div>

              {/* Secondary Controls */}
              <div className="flex items-center justify-between max-w-md mx-auto px-2 mb-4">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFavorite();
                  }}
                  className="flex items-center justify-center w-11 h-11 hover:scale-110 active:scale-90 transition-all"
                >
                  <Heart
                    className={cn(
                      "w-6 h-6 transition-all drop-shadow-lg",
                      localFavorited ? "text-white fill-white scale-110" : "text-white/70"
                    )}
                    strokeWidth={2}
                  />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleShuffle();
                  }}
                  className="flex items-center justify-center w-11 h-11 hover:scale-110 active:scale-90 transition-all"
                >
                  <Shuffle
                    className={cn(
                      "w-6 h-6 drop-shadow-lg",
                      isShuffleOn ? "text-white" : "text-white/70"
                    )}
                    strokeWidth={2}
                  />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLoop();
                  }}
                  className="flex items-center justify-center w-11 h-11 hover:scale-110 active:scale-90 transition-all"
                >
                  <Infinity
                    className={cn(
                      "w-6 h-6 drop-shadow-lg",
                      isLoopOn ? "text-white" : "text-white/70"
                    )}
                    strokeWidth={2}
                  />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload();
                  }}
                  className="flex items-center justify-center w-11 h-11 hover:scale-110 active:scale-90 transition-all"
                >
                  <Download className="w-6 h-6 text-white/70 drop-shadow-lg" strokeWidth={2} />
                </button>
              </div>

              {/* Progress Bar */}
              {hasMedia && (
                <div className="space-y-2 px-2" onClick={(e) => e.stopPropagation()}>
                  <Slider
                    value={[currentTime]}
                    max={totalDuration}
                    step={0.1}
                    onValueChange={handleSeek}
                    className="cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-xs text-white/80 font-medium drop-shadow">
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