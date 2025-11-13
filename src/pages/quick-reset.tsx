import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  RotateCcw, 
  Brain, 
  Wind,
  Heart,
  Zap,
  Play,
  Pause,
  SkipForward,
  Volume2,
  Sparkles,
  Sun,
  Moon,
  ArrowLeft
} from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import {
  quickFixLibraryService,
  QuickFixItem
} from "@/services/contentLibraryService";
import { Skeleton } from "@/components/ui/skeleton";

// Icon mapping utility
const iconMap: Record<string, any> = {
  Brain,
  Wind,
  Heart,
  Zap,
  Sparkles,
  Sun,
  Moon,
  RotateCcw
};

const getIconComponent = (iconName?: string) => {
  if (!iconName) return Wind;
  return iconMap[iconName] || Wind;
};

// Helper function to get cover images for quick reset tools
function getQuickResetCoverImage(title: string): string {
  const lowerTitle = title.toLowerCase();
  
  // Breathing exercises
  if (lowerTitle.includes('breath')) {
    return '1506126613408-eca07ce68773'; // Zen/peaceful
  }
  // Mental clarity/focus
  if (lowerTitle.includes('focus') || lowerTitle.includes('clarity') || lowerTitle.includes('mental')) {
    return '1499209974431-9dddcece7f88'; // Clear mind
  }
  // Stress relief
  if (lowerTitle.includes('stress') || lowerTitle.includes('calm') || lowerTitle.includes('relax')) {
    return '1508672019048-805c876b67e2'; // Tranquil water
  }
  // Energy boost
  if (lowerTitle.includes('energy') || lowerTitle.includes('boost') || lowerTitle.includes('revitalize')) {
    return '1518531933037-91b2f5f229cc'; // Energizing sunrise
  }
  // Emotional balance
  if (lowerTitle.includes('emotion') || lowerTitle.includes('balance') || lowerTitle.includes('heart')) {
    return '1545389336-cf090694435e'; // Balanced/centered
  }
  // Quick meditation
  if (lowerTitle.includes('meditat') || lowerTitle.includes('mindful')) {
    return '1506905925346-21bda4d32df4'; // Meditation/peace
  }
  
  // Default calming image
  return '1506126613408-eca07ce68773';
}

export default function QuickResetPage() {
  const router = useRouter();
  const [selectedReset, setSelectedReset] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [quickResets, setQuickResets] = useState<QuickFixItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [imageLoadErrors, setImageLoadErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadQuickResets();
  }, []);

  const loadQuickResets = async () => {
    try {
      setIsLoading(true);
      // Add a small delay to ensure smooth loading experience
      const data = await quickFixLibraryService.getAll();
      setQuickResets(data);
    } catch (error) {
      console.error("Error loading quick resets:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageError = (resetId: string) => {
    setImageLoadErrors(prev => ({ ...prev, [resetId]: true }));
  };

  const reset = selectedReset !== null ? quickResets[selectedReset] : null;

  const handleStart = () => {
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleNext = () => {
    const steps = reset?.content_data?.steps || [];
    if (reset && currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setProgress(((currentStep + 2) / steps.length) * 100);
    }
  };

  const handleReset = () => {
    setSelectedReset(null);
    setIsPlaying(false);
    setCurrentStep(0);
    setProgress(0);
  };

  if (selectedReset !== null && reset) {
    const Icon = getIconComponent(reset.icon_name);
    const colorGradient = reset.color_gradient || "from-blue-400 to-cyan-500";
    
    return (
      <AppLayout hideTopMenu>
        <div className="min-h-[calc(100vh-8rem)] lg:min-h-[calc(100vh-4rem)] p-6 flex items-center justify-center">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorGradient} flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle>{reset.title}</CardTitle>
                    <p className="text-sm text-muted-foreground">{reset.duration}</p>
                  </div>
                </div>
                <Button variant="outline" onClick={handleReset}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Change
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Step {currentStep + 1} of {(reset.content_data?.steps || []).length || 4}</span>
                  <span className="font-semibold">{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              <div className="min-h-[200px] flex items-center justify-center p-8 rounded-2xl bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5 border border-brand-primary/10">
                <p className="text-2xl font-semibold text-center text-foreground">
                  {(reset.content_data?.steps || ["Breathe in", "Hold", "Breathe out", "Relax"])[currentStep]}
                </p>
              </div>

              <div className="flex items-center justify-center gap-4">
                {!isPlaying ? (
                  <Button
                    size="lg"
                    onClick={handleStart}
                    className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white w-32"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start
                  </Button>
                ) : (
                  <>
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={handlePause}
                      className="w-32"
                    >
                      <Pause className="w-5 h-5 mr-2" />
                      Pause
                    </Button>
                    <Button
                      size="lg"
                      onClick={handleNext}
                      disabled={currentStep >= ((reset.content_data?.steps || []).length || 4) - 1}
                      className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white w-32"
                    >
                      Next
                      <SkipForward className="w-5 h-5 ml-2" />
                    </Button>
                  </>
                )}
              </div>

              <div className="flex items-center justify-center gap-6 pt-4 border-t">
                <Button variant="ghost" size="sm">
                  <Volume2 className="w-4 h-4 mr-2" />
                  Audio Guide
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Quick Reset</h1>
            <p className="text-muted-foreground text-sm mt-1">Take a moment to reset and recharge</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="overflow-hidden">
                <div className="h-48 bg-muted animate-pulse"></div>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-3">
                    <div className="h-6 bg-muted animate-pulse rounded w-3/4"></div>
                    <div className="h-4 bg-muted animate-pulse rounded w-full"></div>
                    <div className="h-4 bg-muted animate-pulse rounded w-1/3"></div>
                  </div>
                  <div className="h-10 bg-muted animate-pulse rounded"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : quickResets.length === 0 ? (
          <Card className="border-2 border-dashed border-border">
            <CardContent className="p-12 text-center space-y-4">
              <Wind className="w-16 h-16 text-muted-foreground/30 mx-auto" />
              <div className="space-y-2">
                <h4 className="text-lg font-semibold text-foreground">No quick reset tools yet</h4>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Quick reset tools will appear here once added by the admin
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quickResets.map((reset, index) => {
              const Icon = getIconComponent(reset.icon_name);
              const colorGradient = reset.color_gradient || "from-blue-400 to-cyan-500";
              const hasImageError = imageLoadErrors[reset.id];
              
              return (
                <Card
                  key={reset.id}
                  className="cursor-pointer hover:shadow-lg transition-all hover:border-brand-primary/50 overflow-hidden group"
                  onClick={() => setSelectedReset(index)}
                >
                  {/* Optimized cover image with lazy loading */}
                  <div className="relative h-48 overflow-hidden bg-muted">
                    {!hasImageError ? (
                      <img
                        src={reset.image_url && reset.image_url.trim().length > 0
                          ? reset.image_url
                          : `https://images.unsplash.com/photo-${getQuickResetCoverImage(reset.title)}?w=600&h=400&q=80&fit=crop`}
                        alt={reset.title}
                        loading="lazy"
                        onError={() => handleImageError(reset.id)}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${colorGradient} flex items-center justify-center`}>
                        <Icon className="w-16 h-16 text-white opacity-50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                    <div className={`absolute bottom-4 left-4 w-16 h-16 rounded-xl bg-gradient-to-br ${colorGradient} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                  </div>
                  <CardContent className="p-6 space-y-4">
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <h3 className="text-lg font-semibold text-foreground group-hover:text-brand-primary transition-colors">
                          {reset.title}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2">{reset.description}</p>
                      </div>
                      <Badge variant="outline" className="gap-1">
                        <RotateCcw className="w-3 h-3" />
                        {reset.duration}
                      </Badge>
                    </div>
                    <Button className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                      <Play className="w-4 h-4 mr-2" />
                      Start Reset
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
