import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { 
  Brain, 
  Target, 
  Heart, 
  RefreshCw, 
  Zap, 
  Sparkles,
  ChevronRight,
  ChevronLeft,
  TrendingUp
} from "lucide-react";
import { pillarsService, type Pillar, type PillarProgress } from "@/services/pillarsService";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useI18n } from "@/contexts/I18nContext";
import { contentTranslationService } from "@/services/contentTranslationService";
import Image from "next/image";

const PILLAR_ICONS: Record<string, React.ElementType> = {
  "master-your-mind": Brain,
  "align-with-opportunity": Target,
  "emotional-liberation": Heart,
  "belief-system-reprogramming": RefreshCw,
  "vibrational-alignment": Zap,
  "quantum-manifestation": Sparkles
};

const PILLAR_GRADIENTS: Record<string, string> = {
  "master-your-mind": "from-primary via-accent to-secondary",
  "align-with-opportunity": "from-accent via-secondary to-primary",
  "emotional-liberation": "from-secondary via-primary to-accent",
  "belief-system-reprogramming": "from-primary via-secondary to-accent",
  "vibrational-alignment": "from-accent via-primary to-secondary",
  "quantum-manifestation": "from-secondary via-accent to-primary"
};

export function SixPillarsSection() {
  const router = useRouter();
  const { user } = useUniversalAuth();
  const { t, formatNumber, language } = useI18n();
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [progress, setProgress] = useState<PillarProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [api, setApi] = useState<CarouselApi>();

  useEffect(() => {
    loadPillarsData();
  }, [user?.id, language]);

  const loadPillarsData = async () => {
    try {
      setLoading(true);
      const [pillarsData, progressData] = await Promise.all([
        pillarsService.getAllPillars(),
        user?.id ? pillarsService.getPillarProgress(user.id) : Promise.resolve([])
      ]);
      
      // Translate pillars based on current language
      const translatedPillars = contentTranslationService.translatePillars(pillarsData, language);
      setPillars(translatedPillars);
      setProgress(progressData);
    } catch (error) {
      console.error("Error loading pillars data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getPillarProgress = (pillarId: string): number => {
    const pillarProgress = progress.find(p => p.pillar_id === pillarId);
    return pillarProgress?.progress_percentage || 0;
  };

  const getOverallProgress = (): number => {
    if (progress.length === 0) return 0;
    const total = progress.reduce((sum, p) => sum + p.progress_percentage, 0);
    return Math.round(total / progress.length);
  };

  const handlePillarClick = (slug: string) => {
    router.push(`/pillars/${slug}`);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 dark:from-primary/30 dark:to-secondary/30 animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-8 w-64 bg-gradient-to-r from-primary/20 to-secondary/20 dark:from-primary/30 dark:to-secondary/30 rounded-lg animate-pulse" />
              <div className="h-4 w-96 bg-muted/50 rounded animate-pulse" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 bg-muted/30 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h2 className="text-3xl md:text-4xl font-black text-brand-gradient">
              {t('pillars.sectionTitle')}
            </h2>
            <p className="text-sm md:text-base text-muted-foreground mt-1">
              {t('pillars.sectionSubtitle')}
            </p>
          </div>
          {user && progress.length > 0 && (
            <div className="hidden md:flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-primary/5 via-accent/5 to-secondary/5 dark:from-primary/10 dark:via-accent/10 dark:to-secondary/10 border border-primary/20 dark:border-primary/30">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{t('pillars.overallProgress')}</p>
                <p className="text-2xl font-black text-brand-gradient">
                  {formatNumber(getOverallProgress())}%
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
          )}
        </div>
      </div>

      {/* Pillars Carousel */}
      <div className="relative">
        <Carousel
          setApi={setApi}
          opts={{
            align: "start",
            loop: true,
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-2 md:-ml-4">
            {pillars.map((pillar, index) => {
              const Icon = PILLAR_ICONS[pillar.slug] || Target;
              const gradient = PILLAR_GRADIENTS[pillar.slug] || "from-primary via-accent to-secondary";
              const pillarProgress = getPillarProgress(pillar.id);
              const hasProgress = pillarProgress > 0;

              return (
                <CarouselItem key={pillar.id} className="pl-2 md:pl-4 basis-full md:basis-1/2 lg:basis-1/3">
                  <Card
                    className="h-full flex flex-col group relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-[1.02] h-[320px]"
                    onClick={() => handlePillarClick(pillar.slug)}
                  >
                    {/* Background Image or Gradient Fallback */}
                    <div className="absolute inset-0 z-0">
                      {pillar.cover_image_url ? (
                        <div className="relative w-full h-full">
                          <Image 
                            src={pillar.cover_image_url} 
                            alt={pillar.name}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-110"
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            priority={index < 3}
                          />
                        </div>
                      ) : (
                        <div className={`w-full h-full bg-gradient-to-br ${gradient}`} />
                      )}
                      {/* Overlay Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
                    </div>
                    
                    {/* Progress Bar at Top */}
                    {hasProgress && (
                      <div className="absolute top-0 left-0 right-0 h-1 z-20 bg-white/20">
                        <div 
                          className="h-full bg-brand-primary shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                          style={{ width: `${pillarProgress}%` }}
                        />
                      </div>
                    )}

                    <CardHeader className="relative z-10 space-y-3 pb-3 flex-grow flex flex-col justify-end">
                      <div className="flex items-start justify-between gap-3">
                        <div className="p-2 rounded-lg bg-white/10 backdrop-blur-md border border-white/20">
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                        {hasProgress && (
                          <Badge className="bg-brand-primary text-white border-0 text-xs font-bold">
                            {formatNumber(pillarProgress)}%
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-1">
                        <CardTitle className="text-2xl font-bold leading-tight text-white drop-shadow-md">
                          {pillar.name}
                        </CardTitle>
                        <CardDescription className="text-white/80 text-sm leading-snug line-clamp-2 font-medium">
                          {pillar.description}
                        </CardDescription>
                      </div>
                    </CardHeader>

                    <CardContent className="relative z-10 pt-0 mt-auto pb-4 px-6">
                      <Button
                        className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white border border-white/40 font-bold shadow-lg group-hover:bg-white group-hover:text-black transition-all duration-300"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePillarClick(pillar.slug);
                        }}
                      >
                        {hasProgress ? t('pillars.continue') : t('pillars.explore')} {t('pillars.pillar')}
                        <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </CardContent>
                  </Card>
                </CarouselItem>
              );
            })}
          </CarouselContent>
        </Carousel>
        
        {/* Custom navigation arrows below */}
        <div className="flex justify-center gap-2 mt-6">
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={() => api?.scrollPrev()}
            disabled={!api?.canScrollPrev() && !api?.scrollSnapList().length}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={() => api?.scrollNext()}
            disabled={!api?.canScrollNext() && !api?.scrollSnapList().length}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Overall Progress Card (Mobile) */}
      {user && progress.length > 0 && (
        <Card className="md:hidden border-2 border-primary/30 dark:border-primary/40 bg-gradient-to-r from-primary/5 via-accent/5 to-secondary/5 dark:from-primary/10 dark:via-accent/10 dark:to-secondary/10">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg">{t('pillars.yourProgress')}</CardTitle>
                <CardDescription className="text-xs">
                  {t('pillars.overallCompletion')}
                </CardDescription>
              </div>
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-brand-gradient">
                  {formatNumber(getOverallProgress())}%
                </span>
              </div>
              <Progress value={getOverallProgress()} className="h-3" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Footer */}
      <div className="p-6 bg-gradient-to-r from-primary/5 via-accent/5 to-secondary/5 dark:from-primary/10 dark:via-accent/10 dark:to-secondary/10 rounded-xl border border-primary/20 dark:border-primary/30">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-white dark:bg-gray-900 rounded-xl shadow-sm">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 space-y-2">
            <h3 className="font-bold text-lg">{t('pillars.frameworkTitle')}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('pillars.frameworkDescription')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
