import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Loader2,
  AlertCircle
} from "lucide-react";
import { hybridTtsService, type TTSProvider, type VoiceGender } from "@/services/hybridTtsService";
import { useToast } from "@/hooks/use-toast";

interface AudioPreviewProps {
  text: string;
  language: 'en' | 'fr' | 'es' | 'ar';
  contentType?: "meditation" | "affirmation" | "visualization" | "general";
  className?: string;
}

export function AudioPreview({
  text,
  language,
  contentType = "meditation",
  className
}: AudioPreviewProps) {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Preview settings
  const [provider, setProvider] = useState<TTSProvider>("openai");
  const [voiceGender, setVoiceGender] = useState<VoiceGender>("female");
  const [speed, setSpeed] = useState(1.0);

  useEffect(() => {
    // Cleanup audio on unmount
    return () => {
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.src = "";
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [currentAudio, audioUrl]);

  useEffect(() => {
    // Update playing state when audio ends
    const handleAudioEnd = () => {
      setIsPlaying(false);
    };

    if (currentAudio) {
      currentAudio.addEventListener("ended", handleAudioEnd);
      return () => {
        currentAudio.removeEventListener("ended", handleAudioEnd);
      };
    }
  }, [currentAudio]);

  const handleGeneratePreview = async () => {
    if (!text.trim()) {
      toast({
        title: "No content",
        description: "Please enter some text to preview",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsGenerating(true);
      setError(null);

      // Clean up previous audio
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.src = "";
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }

      // Generate audio using hybrid TTS service
      const preferences = {
        provider,
        voiceGender,
        speed,
        language,
        volume: 1.0
      };

      const blob = await hybridTtsService.generateAudio(
        text,
        preferences,
        contentType
      );

      setAudioBlob(blob);
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);

      toast({
        title: "Preview generated",
        description: "Audio preview is ready to play"
      });
    } catch (error) {
      console.error("Preview generation error:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to generate audio preview";
      setError(errorMessage);
      toast({
        title: "Preview failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePlayPause = () => {
    if (!audioUrl) return;

    if (!currentAudio) {
      const audio = new Audio(audioUrl);
      audio.volume = 1.0;
      setCurrentAudio(audio);
      audio.play();
      setIsPlaying(true);
    } else {
      if (isPlaying) {
        currentAudio.pause();
        setIsPlaying(false);
      } else {
        currentAudio.play();
        setIsPlaying(true);
      }
    }
  };

  const handleStop = () => {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      setIsPlaying(false);
    }
  };

  const handlePreview = async () => {
    if (!text) return;
    
    setIsPlaying(true);
    try {
      await hybridTtsService.speak(text, {
        provider: "openai",
        voiceGender: voiceGender, // Fixed variable name
        speed: 1.0,
        volume: 1.0
      }, "general");
    } catch (error) {
      console.error("Preview error:", error);
      toast({
        title: "Error",
        description: "Failed to play preview",
        variant: "destructive"
      });
    } finally {
      setIsPlaying(false);
    }
  };

  const canGenerate = text.trim().length > 0 && !isGenerating;
  const hasAudio = !!audioUrl && !error;

  return (
    <Card className={className}>
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2 text-base font-semibold">
            <Volume2 className="w-5 h-5" />
            Audio Preview
          </Label>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="text-xl">
              {language === 'en' && '🇺🇸'}
              {language === 'fr' && '🇫🇷'}
              {language === 'es' && '🇪🇸'}
              {language === 'ar' && '🇸🇦'}
            </span>
            <span className="capitalize">{language}</span>
          </div>
        </div>

        {/* Preview Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-2">
            <Label className="text-xs">Voice Provider</Label>
            <Select value={provider} onValueChange={(v) => setProvider(v as TTSProvider)}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai">OpenAI (Standard)</SelectItem>
                <SelectItem value="openai-hd">OpenAI HD (Premium)</SelectItem>
                <SelectItem value="elevenlabs">ElevenLabs (Premium)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Voice Gender</Label>
            <Select value={voiceGender} onValueChange={(v) => setVoiceGender(v as VoiceGender)}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="neutral">Neutral</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Speed: {speed.toFixed(1)}x</Label>
            <Select value={speed.toString()} onValueChange={(v) => setSpeed(parseFloat(v))}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0.75">0.75x (Slower)</SelectItem>
                <SelectItem value="1.0">1.0x (Normal)</SelectItem>
                <SelectItem value="1.25">1.25x (Faster)</SelectItem>
                <SelectItem value="1.5">1.5x (Fast)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Generate Button */}
        <Button
          onClick={handleGeneratePreview}
          disabled={!canGenerate}
          className="w-full gap-2"
          variant={hasAudio ? "outline" : "default"}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating Preview...
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" />
              {hasAudio ? "Regenerate Preview" : "Generate Audio Preview"}
            </>
          )}
        </Button>

        {/* Error State */}
        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
            <div className="text-sm text-destructive">
              <p className="font-medium">Preview failed</p>
              <p className="text-xs mt-1 opacity-90">{error}</p>
            </div>
          </div>
        )}

        {/* Audio Player */}
        {hasAudio && (
          <div className="space-y-3 p-4 rounded-lg bg-muted/50 border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant={isPlaying ? "default" : "outline"}
                    onClick={handlePlayPause}
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleStop}
                    disabled={!currentAudio}
                  >
                    <Square className="w-4 h-4" />
                  </Button>
                </div>
                <div className="text-sm">
                  {isPlaying ? (
                    <span className="text-green-600 dark:text-green-400 font-medium">Playing...</span>
                  ) : (
                    <span className="text-muted-foreground">Ready to play</span>
                  )}
                </div>
              </div>

              {audioBlob && (
                <div className="text-xs text-muted-foreground">
                  {(audioBlob.size / 1024).toFixed(0)} KB
                </div>
              )}
            </div>

            {/* Visual Audio Indicator */}
            {isPlaying && (
              <div className="flex items-center gap-1 h-8">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="flex-1 bg-primary rounded-full animate-pulse"
                    style={{
                      height: `${Math.random() * 100}%`,
                      animationDelay: `${i * 0.1}s`,
                      animationDuration: `${0.5 + Math.random()}s`
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Help Text */}
        <p className="text-xs text-muted-foreground">
          💡 Preview how this content will sound with text-to-speech before saving. 
          {contentType === "meditation" && " Meditation audio includes natural pauses and calming tone."}
        </p>
      </CardContent>
    </Card>
  );
}