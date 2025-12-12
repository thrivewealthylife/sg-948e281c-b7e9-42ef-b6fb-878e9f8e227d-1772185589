import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, Volume2, VolumeX, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import type { MeditationItem } from '@/services/contentLibraryService';

interface MeditationMiniPlayerProps {
  meditation: MeditationItem;
  onClose: () => void;
}

export function MeditationMiniPlayer({ meditation, onClose }: MeditationMiniPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize audio element
  useEffect(() => {
    if (!meditation.audio_url) {
      setError('No audio available for this meditation');
      setIsLoading(false);
      return;
    }

    console.log('[MiniPlayer] Initializing audio:', meditation.audio_url);
    
    const audio = new Audio(meditation.audio_url);
    audioRef.current = audio;

    // Audio event handlers
    const handleLoadedMetadata = () => {
      console.log('[MiniPlayer] Audio loaded, duration:', audio.duration);
      setDuration(audio.duration);
      setIsLoading(false);
      setError(null);
    };

    const handleError = (e: ErrorEvent) => {
      console.error('[MiniPlayer] Audio error:', e);
      setError('Failed to load meditation audio');
      setIsLoading(false);
    };

    const handleEnded = () => {
      console.log('[MiniPlayer] Meditation completed');
      setIsPlaying(false);
      setCurrentTime(0);
      audio.currentTime = 0;
    };

    const handleCanPlay = () => {
      setIsLoading(false);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('error', handleError as any);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('canplay', handleCanPlay);

    // Auto-play on mount
    audio.play()
      .then(() => {
        console.log('[MiniPlayer] Auto-play started');
        setIsPlaying(true);
      })
      .catch(err => {
        console.warn('[MiniPlayer] Auto-play blocked:', err);
        setIsPlaying(false);
      });

    return () => {
      console.log('[MiniPlayer] Cleaning up audio');
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('error', handleError as any);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.src = '';
      
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [meditation.audio_url]);

  // Update progress while playing
  useEffect(() => {
    if (isPlaying && audioRef.current) {
      progressIntervalRef.current = setInterval(() => {
        if (audioRef.current) {
          setCurrentTime(audioRef.current.currentTime);
        }
      }, 100);
    } else {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    }

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [isPlaying]);

  const togglePlayPause = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(err => {
          console.error('[MiniPlayer] Play error:', err);
          setError('Failed to play audio');
        });
    }
  };

  const handleProgressChange = (value: number[]) => {
    if (!audioRef.current) return;
    
    const newTime = value[0];
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (value: number[]) => {
    if (!audioRef.current) return;
    
    const newVolume = value[0];
    audioRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (!audioRef.current) return;

    if (isMuted) {
      audioRef.current.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      audioRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const handleClose = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    onClose();
  };

  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds)) return '0:00';
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-20 left-0 right-0 z-40 px-4 pb-4"
      >
        <Card className="max-w-4xl mx-auto bg-background/95 backdrop-blur-lg border-2 shadow-2xl">
          <div className="flex items-center gap-3 p-4">
            {/* Meditation Image */}
            <div className="relative w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-gradient-to-br from-purple-500 to-indigo-500">
              {meditation.image_url ? (
                <Image
                  src={meditation.image_url}
                  alt={meditation.title}
                  fill
                  className="object-cover"
                  sizes="56px"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl">
                  🧘
                </div>
              )}
            </div>

            {/* Meditation Info & Controls */}
            <div className="flex-1 min-w-0">
              {/* Title & Category */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="min-w-0 flex-1">
                  <h4 className="font-semibold text-sm truncate">
                    {meditation.title}
                  </h4>
                  <p className="text-xs text-muted-foreground truncate">
                    {meditation.category}
                  </p>
                </div>
                
                {/* Close Button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 flex-shrink-0"
                  onClick={handleClose}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Error State */}
              {error && (
                <div className="text-xs text-red-500 mb-2">
                  {error}
                </div>
              )}

              {/* Progress Bar */}
              <div className="space-y-1">
                <Slider
                  value={[currentTime]}
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  onValueChange={handleProgressChange}
                  disabled={isLoading || !!error}
                  className={cn(
                    "cursor-pointer",
                    isLoading && "opacity-50"
                  )}
                />
                
                {/* Time Display */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Play/Pause Button */}
              <Button
                variant="default"
                size="icon"
                className="h-10 w-10 rounded-full"
                onClick={togglePlayPause}
                disabled={isLoading || !!error}
              >
                {isLoading ? (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5 ml-0.5" />
                )}
              </Button>

              {/* Volume Control */}
              <div className="hidden sm:flex items-center gap-2 w-24">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={toggleMute}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </Button>
                
                <Slider
                  value={[isMuted ? 0 : volume]}
                  min={0}
                  max={1}
                  step={0.01}
                  onValueChange={handleVolumeChange}
                  className="cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Progress Indicator (visual feedback) */}
          <div 
            className="h-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}