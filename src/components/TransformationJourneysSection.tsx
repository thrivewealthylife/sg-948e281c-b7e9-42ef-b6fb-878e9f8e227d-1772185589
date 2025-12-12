import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Sunrise, 
  Heart, 
  Brain, 
  DollarSign, 
  Moon, 
  Sparkles,
  Clock,
  ChevronLeft,
  ChevronRight,
  Target,
  Zap,
  Compass
} from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { journeySessionService } from "@/services/journeySessionService";
import { moodService } from "@/services/moodService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";
import { transformationJourneysService } from "@/services/transformationJourneysService";
import type { Database } from "@/integrations/supabase/types";
import { useI18n } from "@/contexts/I18nContext";
import { contentTranslationService } from "@/services/contentTranslationService";
import Image from "next/image";

// Use Database type for Journey
type Journey = Database["public"]["Tables"]["transformation_journeys"]["Row"];

// Map icon names to Lucide components
const ICON_MAP: Record<string, React.ElementType> = {
  "Sunrise": Sunrise,
  "Heart": Heart,
  "Brain": Brain,
  "DollarSign": DollarSign,
  "Moon": Moon,
  "Sparkles": Sparkles,
  "Zap": Zap,
  "Target": Target,
  "Compass": Compass
};

interface TransformationJourneysSectionProps {
  onStartJourney: (journeyName: string) => void;
}

export function TransformationJourneysSection({ onStartJourney }: TransformationJourneysSectionProps) {
  const { user } = useUniversalAuth();
  const router = useRouter();
  const { t, formatNumber, language } = useI18n();
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJourney, setSelectedJourney] = useState<Journey | null>(null);
  const [showAllJourneys, setShowAllJourneys] = useState(false);
  const [startingJourney, setStartingJourney] = useState<string | null>(null);
  const [api, setApi] = useState<CarouselApi>();

  // Fetch journeys from database on mount
  useEffect(() => {
    const loadJourneys = async () => {
      try {
        // Only fetch active journeys for display
        const activeJourneys = await transformationJourneysService.getActive();
        // Translate journeys based on current language
        const translatedJourneys = contentTranslationService.translateJourneys(activeJourneys, language);
        setJourneys(translatedJourneys);
      } catch (error) {
        console.error("Failed to load transformation journeys:", error);
      } finally {
        setLoading(false);
      }
    };

    loadJourneys();
  }, [language]);

  // Start journey with proper error handling and feedback
  const handleStartJourney = async (journey: Journey) => {
    if (!user?.id) {
      alert("Please sign in to start a journey");
      router.push("/login");
      return;
    }

    try {
      setStartingJourney(journey.id);
      // Call the parent's onStartJourney which handles the pipeline creation
      await onStartJourney(journey.name);
    } catch (error) {
      console.error("Error starting journey:", error);
      alert(`Failed to start journey: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setStartingJourney(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-muted/30 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[320px] bg-muted/20 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // Fallback if no journeys found (e.g. db empty)
  if (journeys.length === 0) {
    return null; 
  }

  return (
    <>
      <div className="space-y-6">
        {/* Section Header */}
        <div className="space-y-3">
          <div className="flex-1">
            <h2 className="text-3xl md:text-4xl font-black text-brand-gradient">
              {t('journeys.sectionTitle')}
            </h2>
            <p className="text-sm md:text-base text-muted-foreground mt-1">
              {t('journeys.sectionSubtitle')}
            </p>
          </div>
        </div>

        {/* Carousel of Journeys */}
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
              {journeys.map((journey, index) => {
                // Get icon component dynamically, default to Compass
                const Icon = ICON_MAP[journey.icon || "Compass"] || Compass;
                // First image should be eager loaded for LCP optimization
                const isFirstImage = index === 0;
                
                return (
                  <CarouselItem key={journey.id} className="pl-2 md:pl-4 basis-full md:basis-1/2 lg:basis-1/3">
                    <Card 
                      className="h-full flex flex-col border-0 shadow-lg hover:shadow-xl transition-all group hover:scale-[1.02] relative overflow-hidden text-white h-[320px] cursor-pointer"
                      onClick={() => setSelectedJourney(journey)}
                    >
                      {/* Background Image or Gradient Fallback */}
                      <div className="absolute inset-0 z-0">
                        {journey.cover_image_url ? (
                          <div className="relative w-full h-full">
                            <Image 
                              src={journey.cover_image_url} 
                              alt={journey.title}
                              fill
                              className="object-cover transition-transform duration-700 group-hover:scale-110"
                              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              priority={isFirstImage}
                              loading={isFirstImage ? "eager" : "lazy"}
                            />
                          </div>
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${journey.gradient || "from-primary to-secondary"}`} />
                        )}
                        {/* Overlay Gradient for Text Readability */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                      </div>
                      
                      <CardHeader className="relative z-10 space-y-3 pb-3 flex-grow flex flex-col justify-end">
                        <div className="flex items-start justify-between gap-3">
                          <div className="p-2 rounded-lg bg-white/10 backdrop-blur-md border border-white/20">
                            <Icon className="h-5 w-5 text-white" />
                          </div>
                          <Badge className="bg-black/60 backdrop-blur text-white border-white/20 text-xs font-medium hover:bg-black/70">
                            {journey.duration} min
                          </Badge>
                        </div>
                        
                        <div className="space-y-1">
                          <CardTitle className="text-2xl font-bold text-white leading-tight drop-shadow-md">
                            {journey.title}
                          </CardTitle>
                          <CardDescription className="text-white/80 text-sm leading-snug line-clamp-2 font-medium">
                            {journey.description}
                          </CardDescription>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(journey.tags || []).slice(0, 2).map((tag) => (
                            <Badge 
                              key={tag} 
                              variant="outline"
                              className="text-[10px] px-2 py-0.5 border-white/30 text-white/90"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </CardHeader>

                      <CardContent className="relative z-10 pt-0 mt-auto pb-4 px-6">
                        <Button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartJourney(journey);
                          }}
                          disabled={startingJourney === journey.id}
                          className="w-full bg-white text-black hover:bg-white/90 font-bold shadow-lg border-0"
                        >
                          {startingJourney === journey.id ? t('journeys.starting') : t('journeys.startJourney')}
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
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-full"
              onClick={() => api?.scrollNext()}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* View All Button */}
        <div className="flex justify-center pt-2">
          <Button
            onClick={() => setShowAllJourneys(true)}
            variant="outline"
            size="lg"
            className="font-bold border-2 hover:bg-gradient-to-r hover:from-primary/5 hover:to-secondary/5 dark:hover:from-primary/10 dark:hover:to-secondary/10 hover:border-primary/50 dark:hover:border-primary"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            {t('journeys.viewAll')}
          </Button>
        </div>
      </div>

      {/* Journey Details Modal */}
      <Dialog open={!!selectedJourney} onOpenChange={(open) => !open && setSelectedJourney(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedJourney && (
            <>
              <DialogHeader className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className={`p-4 rounded-2xl shadow-xl relative overflow-hidden ${!selectedJourney.cover_image_url ? `bg-gradient-to-br ${selectedJourney.gradient || "from-primary to-secondary"}` : ""}`}>
                    {selectedJourney.cover_image_url && (
                       <div className="absolute inset-0">
                         <Image 
                           src={selectedJourney.cover_image_url} 
                           alt={selectedJourney.title}
                           fill
                           className="object-cover opacity-50" 
                           sizes="100vw"
                         />
                         <div className="absolute inset-0 bg-black/30" />
                       </div>
                    )}
                    <div className="relative z-10">
                      {(() => {
                        const Icon = ICON_MAP[selectedJourney.icon || "Compass"] || Compass;
                        return <Icon className="h-8 w-8 text-white" />;
                      })()}
                    </div>
                  </div>
                  <div className="flex-1 space-y-2">
                    <DialogTitle className="text-3xl font-black">
                      {selectedJourney.title}
                    </DialogTitle>
                    <DialogDescription className="text-base">
                      {selectedJourney.description}
                    </DialogDescription>
                    <div className="flex items-center gap-4 pt-2">
                      <Badge className="text-sm px-3 py-1">
                        <Clock className="h-3.5 w-3.5 mr-1.5" />
                        {formatNumber(selectedJourney.duration)} {t('journeys.minutes')}
                      </Badge>
                      {selectedJourney.recommended && (
                        <Badge variant="secondary" className="text-sm px-3 py-1">
                          <Target className="h-3.5 w-3.5 mr-1.5" />
                          {selectedJourney.recommended}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-6 pt-4">
                {/* What It Solves */}
                {selectedJourney.solves && selectedJourney.solves.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                      <Zap className="h-5 w-5 text-secondary" />
                      {t('journeys.whatItSolves')}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedJourney.solves.map((item) => (
                        <div key={item} className="flex items-center gap-2 text-sm">
                          <div className="h-1.5 w-1.5 rounded-full bg-secondary" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Journey Steps */}
                {selectedJourney.steps && selectedJourney.steps.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                      <Target className="h-5 w-5 text-accent" />
                      {t('journeys.journeySteps')}
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {selectedJourney.steps.map((step, index) => (
                        <div key={step} className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs font-mono">
                            {index + 1}
                          </Badge>
                          <span className="text-sm font-medium">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Start Button */}
                <Button
                  onClick={() => {
                    handleStartJourney(selectedJourney);
                    setSelectedJourney(null);
                  }}
                  disabled={startingJourney === selectedJourney.id}
                  size="lg"
                  className={`w-full hover:opacity-90 text-white font-bold py-6 text-lg shadow-xl relative overflow-hidden`}
                >
                  {/* Button Background */}
                  <div className={`absolute inset-0 bg-gradient-to-r ${selectedJourney.gradient || "from-primary to-secondary"}`} />
                  
                  <div className="relative z-10 flex items-center justify-center">
                    <Sparkles className="h-5 w-5 mr-2" />
                    {startingJourney === selectedJourney.id ? t('journeys.starting') : `${t('journeys.start')} ${selectedJourney.title}`}
                  </div>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* All Journeys Modal */}
      <Dialog open={showAllJourneys} onOpenChange={setShowAllJourneys}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-3xl font-black text-brand-gradient">
              {t('journeys.allJourneys')}
            </DialogTitle>
            <DialogDescription>
              {t('journeys.chooseJourney')}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            {journeys.map((journey) => {
              const Icon = ICON_MAP[journey.icon || "Compass"] || Compass;
              return (
                <Card 
                  key={journey.id}
                  className="hover:shadow-lg transition-all group cursor-pointer"
                  onClick={() => setSelectedJourney(journey)}
                >
                  <CardHeader className="space-y-3 pb-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-3 rounded-xl shadow-lg relative overflow-hidden ${!journey.cover_image_url ? `bg-gradient-to-br ${journey.gradient || "from-primary to-secondary"}` : ""}`}>
                        {journey.cover_image_url && (
                          <div className="absolute inset-0">
                            <Image 
                              src={journey.cover_image_url} 
                              alt={journey.title}
                              fill
                              className="object-cover opacity-60"
                              sizes="(max-width: 768px) 100vw, 50vw"
                            />
                            <div className="absolute inset-0 bg-black/20" />
                          </div>
                        )}
                        <div className="relative z-10">
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                      </div>
                      <div className="flex-1 space-y-1">
                        <CardTitle className="text-lg">{journey.title}</CardTitle>
                        <CardDescription className="text-xs line-clamp-2">
                          {journey.description}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">
                        {journey.recommended || "Recommended"}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatNumber(journey.duration)} min
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartJourney(journey);
                        setShowAllJourneys(false);
                      }}
                      disabled={startingJourney === journey.id}
                      className={`w-full hover:opacity-90 text-white font-semibold relative overflow-hidden`}
                    >
                      <div className={`absolute inset-0 bg-gradient-to-r ${journey.gradient || "from-primary to-secondary"}`} />
                      <span className="relative z-10">{startingJourney === journey.id ? t('journeys.starting') : t('journeys.startJourney')}</span>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
