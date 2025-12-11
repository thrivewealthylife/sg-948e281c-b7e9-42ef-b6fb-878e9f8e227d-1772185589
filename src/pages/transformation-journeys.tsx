import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Sunrise, 
  Heart, 
  Brain, 
  DollarSign, 
  Moon, 
  Sparkles,
  Clock,
  Target,
  Zap,
  Play,
  Compass
} from "lucide-react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import { journeySessionService } from "@/services/journeySessionService";
import { MoodSelector, type Mood } from "@/components/MoodSelector";
import { transformationJourneysService } from "@/services/transformationJourneysService";
import { contentTranslationService } from "@/services/contentTranslationService";
import { useI18n } from "@/contexts/I18nContext";
import type { Database } from "@/integrations/supabase/types";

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

export default function TransformationJourneysPage() {
  const { user } = useUniversalAuth();
  const router = useRouter();
  const { language } = useI18n();
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [startingJourney, setStartingJourney] = useState<string | null>(null);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);

  // Load journeys from database
  useEffect(() => {
    const loadJourneys = async () => {
      try {
        const data = await transformationJourneysService.getActive();
        // Translate journeys based on current language
        const translatedJourneys = contentTranslationService.translateJourneys(data, language);
        setJourneys(translatedJourneys);
      } catch (error) {
        console.error("Failed to load transformation journeys:", error);
      } finally {
        setLoading(false);
      }
    };

    loadJourneys();
  }, [language]);

  const getJourneyTitle = (journeyName: string): string => {
    switch (journeyName) {
      case "DailyAlignment":
        return "Daily Alignment";
      case "EmotionalReset":
        return "Emotional Reset";
      case "MentalClarity":
        return "Mental Clarity";
      case "WealthAlignment":
        return "Wealth Alignment";
      case "NightReset":
        return "Night Reset";
      case "QuantumAlignment":
        return "Quantum Alignment";
      default:
        return journeyName;
    }
  };

  const startJourney = async (journey: Journey) => {
    if (!user?.id) {
      alert("Please sign in to start a journey");
      router.push("/login");
      return;
    }

    try {
      setStartingJourney(journey.id);
      
      console.log(`[Journey Start] Starting journey: ${journey.name}`);
      const result = await pipelineFlowService.runPipeline(journey.name, user.id);

      if (!result.success || !result.sessionId) {
        throw new Error(result.error || "Failed to start pipeline - no session ID returned");
      }

      const journeyTitle = getJourneyTitle(journey.name);

      try {
        await journeySessionService.startJourneySession(
          user.id,
          journey.name,
          journeyTitle,
          selectedMood || undefined
        );
        console.log("[Journey Start] Logged journey in user_journey_sessions");
      } catch (logError) {
        console.warn("[Journey Start] Failed to log journey:", logError);
      }

      router.push(`/daily-program/session/${result.sessionId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      console.error("[Journey Start] Error:", errorMessage);
      alert(`Failed to start journey: ${errorMessage}`);
    } finally {
      setStartingJourney(null);
    }
  };

  // Loading skeleton
  if (loading) {
    return (
      <AppLayout>
        <div className="container max-w-7xl mx-auto px-4 py-8 space-y-8">
          <div className="relative overflow-hidden rounded-2xl border border-border">
            <div className="relative px-6 py-12 md:px-12 space-y-6">
              <Skeleton className="h-12 w-96" />
              <Skeleton className="h-6 w-[600px]" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-[400px] rounded-xl" />
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  // Empty state
  if (journeys.length === 0) {
    return (
      <AppLayout>
        <div className="container max-w-7xl mx-auto px-4 py-8">
          <div className="text-center py-12 space-y-4">
            <Sparkles className="h-16 w-16 mx-auto text-muted-foreground" />
            <h2 className="text-2xl font-bold">No Journeys Available</h2>
            <p className="text-muted-foreground">Please add transformation journeys in the admin panel</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 border border-border shadow-lg">
          <div className="relative px-6 py-12 md:px-12 space-y-6">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-4xl md:text-5xl font-black text-brand-gradient">
                Transformation Journeys
              </h1>
              <MoodSelector 
                selectedMood={selectedMood} 
                onMoodChange={setSelectedMood} 
              />
            </div>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-3xl">
              Guided experiences that shift your state and transform your life. Each journey is designed to address specific challenges and unlock your potential.
            </p>

            {selectedMood && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">
                  Feeling {selectedMood}? We recommend starting with a journey that matches your current state.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Journeys Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {journeys.map((journey) => {
            const Icon = ICON_MAP[journey.icon || "Compass"] || Compass;
            return (
              <Card 
                key={journey.id}
                className="group relative overflow-hidden border-2 hover:border-primary/50 hover:shadow-xl transition-all duration-300 hover:scale-[1.02] flex flex-col"
              >
                {/* Gradient Background or Cover Image */}
                {journey.cover_image_url ? (
                  <div className="absolute inset-0 opacity-5 group-hover:opacity-10 transition-opacity">
                    <img 
                      src={journey.cover_image_url} 
                      alt={journey.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-br ${journey.gradient || "from-primary to-secondary"} opacity-5 group-hover:opacity-10 transition-opacity`} />
                )}
                
                <CardHeader className="relative space-y-4 flex-grow">
                  <div className="flex items-start justify-between gap-3">
                    <div className={`p-4 rounded-xl shadow-lg transform group-hover:scale-110 transition-transform relative overflow-hidden`}>
                      {journey.cover_image_url && (
                        <div className="absolute inset-0">
                          <img src={journey.cover_image_url} className="w-full h-full object-cover opacity-50" alt="" />
                          <div className="absolute inset-0 bg-black/20" />
                        </div>
                      )}
                      {!journey.cover_image_url && (
                        <div className={`absolute inset-0 bg-gradient-to-br ${journey.gradient || "from-primary to-secondary"}`} />
                      )}
                      <Icon className="h-7 w-7 text-white relative z-10" />
                    </div>
                    <Badge className="bg-foreground/90 text-background backdrop-blur font-semibold">
                      <Clock className="h-3 w-3 mr-1" />
                      {journey.duration} min
                    </Badge>
                  </div>
                  
                  <div className="space-y-3">
                    <CardTitle className="text-2xl font-bold">
                      {journey.title}
                    </CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {journey.description}
                    </CardDescription>
                  </div>

                  {/* Tags */}
                  {journey.tags && journey.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {journey.tags.map((tag) => (
                        <Badge 
                          key={tag} 
                          variant="outline"
                          className="text-xs px-2 py-0.5 font-medium"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Recommended */}
                  {journey.recommended && (
                    <div className="flex items-center gap-2 text-sm">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{journey.recommended}</span>
                    </div>
                  )}

                  {/* What It Solves */}
                  {journey.solves && journey.solves.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        Helps With
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {journey.solves.slice(0, 3).map((item) => (
                          <Badge key={item} variant="secondary" className="text-xs">
                            {item}
                          </Badge>
                        ))}
                        {journey.solves.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{journey.solves.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="relative pt-0 mt-auto">
                  <Button 
                    onClick={(e) => {
                      e.stopPropagation();
                      startJourney(journey);
                    }}
                    disabled={startingJourney === journey.id}
                    className={`w-full hover:opacity-90 text-white font-bold shadow-md py-6 relative overflow-hidden`}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-r ${journey.gradient || "from-primary to-secondary"}`} />
                    <span className="relative z-10 flex items-center justify-center">
                      {startingJourney === journey.id ? (
                        <>
                          <Sparkles className="h-5 w-5 mr-2 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <Play className="h-5 w-5 mr-2" />
                          Start Journey
                        </>
                      )}
                    </span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Info Section */}
        <Card className="border-2 bg-gradient-to-br from-primary/5 to-secondary/5">
          <CardContent className="p-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-primary">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold">How Transformation Journeys Work</h3>
              </div>
              
              <div className="grid md:grid-cols-3 gap-6 mt-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                      1
                    </div>
                    <h4 className="font-semibold">Choose Your Journey</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Select a journey that resonates with where you are right now or what you want to transform.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                      2
                    </div>
                    <h4 className="font-semibold">Follow the Steps</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Each journey guides you through proven techniques including meditation, innercises, and reflection.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                      3
                    </div>
                    <h4 className="font-semibold">Experience Transformation</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Feel the shift in your energy, mindset, and emotional state as you complete each journey.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}