import { useState } from "react";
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
  Zap
} from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { journeySessionService } from "@/services/journeySessionService";
import { moodService } from "@/services/moodService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";

interface Journey {
  id: string;
  name: string;
  title: string;
  description: string;
  duration: number;
  icon: React.ElementType;
  gradient: string;
  tags: string[];
  recommended: string;
  solves: string[];
  steps: string[];
  cover_image_url?: string | null; // Added optional property
}

const TRANSFORMATION_JOURNEYS: Journey[] = [
  {
    id: "DailyAlignment",
    name: "DailyAlignment",
    title: "Daily Alignment",
    description: "Start your day with clarity, calm, intention, and inner strength",
    duration: 15,
    icon: Sunrise,
    gradient: "from-secondary via-accent to-primary",
    tags: ["Morning", "Daily"],
    recommended: "Every Morning",
    solves: ["Stress", "Confusion", "Lack of clarity", "Low motivation", "Emotional heaviness", "Lack of focus"],
    steps: ["Meditation", "Affirmation", "Innercise", "Journal", "Insight", "Action"]
  },
  {
    id: "EmotionalReset",
    name: "EmotionalReset",
    title: "Emotional Reset",
    description: "Shift negative emotions instantly - creates massive retention!",
    duration: 8,
    icon: Heart,
    gradient: "from-primary via-accent to-secondary",
    tags: ["Quick", "High Impact"],
    recommended: "Anytime You Feel Stuck",
    solves: ["Anxiety", "Anger", "Sadness", "Overwhelm", "Overthinking", "Emotional blocks"],
    steps: ["Check Emotion", "Calming Breath", "Innercise", "Reframe", "Insight", "Anchor"]
  },
  {
    id: "MentalClarity",
    name: "MentalClarity",
    title: "Mental Clarity",
    description: "Remove mental fog and make confident decisions",
    duration: 10,
    icon: Brain,
    gradient: "from-accent via-primary to-secondary",
    tags: ["Decision-Making", "Focus"],
    recommended: "When Feeling Stuck",
    solves: ["Indecision", "Procrastination", "Confusion", "Stuckness", "Overthinking", "Fear of action"],
    steps: ["Scan", "Thought Reframe", "Clarity Innercise", "Micro-Visualization", "Action Step"]
  },
  {
    id: "WealthAlignment",
    name: "WealthAlignment",
    title: "Wealth Alignment",
    description: "Transform your money mindset and attract abundance",
    duration: 12,
    icon: DollarSign,
    gradient: "from-secondary via-primary to-accent",
    tags: ["Money", "Abundance"],
    recommended: "Daily or Weekly",
    solves: ["Scarcity thinking", "Fear of money", "Money blocks", "Lack of opportunity mindset", "Lack of direction"],
    steps: ["Belief Scan", "Reframe", "Daily Money Action", "Opportunity Lens", "Anchor"]
  },
  {
    id: "NightReset",
    name: "NightReset",
    title: "Night Reset",
    description: "Release the day and sleep with deep peace",
    duration: 10,
    icon: Moon,
    gradient: "from-primary via-secondary to-accent",
    tags: ["Evening", "Sleep"],
    recommended: "Every Night",
    solves: ["Stress", "Overthinking at night", "Heaviness", "Insomnia", "Unresolved thoughts"],
    steps: ["Breathing", "Letting Go Innercise", "Reflection", "Gratitude", "Sleep Affirmation"]
  },
  {
    id: "QuantumAlignment",
    name: "QuantumAlignment",
    title: "Quantum Alignment",
    description: "Advanced manifestation - align with your highest vibration",
    duration: 15,
    icon: Sparkles,
    gradient: "from-accent via-secondary to-primary",
    tags: ["Advanced", "Manifestation"],
    recommended: "For Advanced Users",
    solves: ["Limiting identity", "Weak manifestation", "Misalignment", "Low vibrational states", "Lack of belief"],
    steps: ["State Shift", "Visualization", "Identity Innercise", "Emotion Elevation", "Gratitude", "Anchor"]
  }
];

interface TransformationJourneysSectionProps {
  onStartJourney: (journeyName: string) => void;
}

export function TransformationJourneysSection({ onStartJourney }: TransformationJourneysSectionProps) {
  const { user } = useUniversalAuth();
  const router = useRouter();
  const [selectedJourney, setSelectedJourney] = useState<Journey | null>(null);
  const [showAllJourneys, setShowAllJourneys] = useState(false);
  const [startingJourney, setStartingJourney] = useState<string | null>(null);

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

  return (
    <>
      <div className="space-y-6">
        {/* Section Header */}
        <div className="space-y-3">
          <div className="flex-1">
            <h2 className="text-3xl md:text-4xl font-black text-brand-gradient">
              Transformation Journeys
            </h2>
            <p className="text-sm md:text-base text-muted-foreground mt-1">
              Guided experiences that shift your state and transform your life
            </p>
          </div>
        </div>

        {/* Carousel of Journeys */}
        <div className="relative">
          <Carousel
            opts={{
              align: "start",
              loop: true,
            }}
            className="w-full"
          >
            <CarouselContent className="-ml-2 md:-ml-4">
              {TRANSFORMATION_JOURNEYS.map((journey) => {
                const Icon = journey.icon;
                return (
                  <CarouselItem key={journey.id} className="pl-2 md:pl-4 basis-full md:basis-1/2 lg:basis-1/3">
                    <Card 
                      className="h-full flex flex-col border-0 shadow-lg hover:shadow-xl transition-all group hover:scale-[1.02] relative overflow-hidden text-white h-[320px]"
                    >
                      {/* Background Image or Gradient Fallback */}
                      <div className="absolute inset-0 z-0">
                        {journey.cover_image_url ? (
                          <img 
                            src={journey.cover_image_url} 
                            alt={journey.title}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${journey.gradient}`} />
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
                          {journey.tags.slice(0, 2).map((tag) => (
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
                          {startingJourney === journey.id ? "Starting..." : "Start Journey"}
                        </Button>
                      </CardContent>
                    </Card>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
            <CarouselPrevious className="-left-4 h-10 w-10" />
            <CarouselNext className="-right-4 h-10 w-10" />
          </Carousel>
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
            View All Journeys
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
                  <div className={`p-4 rounded-2xl bg-gradient-to-br ${selectedJourney.gradient} shadow-xl`}>
                    {(() => {
                      const Icon = selectedJourney.icon;
                      return <Icon className="h-8 w-8 text-white" />;
                    })()}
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
                        {selectedJourney.duration} minutes
                      </Badge>
                      <Badge variant="secondary" className="text-sm px-3 py-1">
                        <Target className="h-3.5 w-3.5 mr-1.5" />
                        {selectedJourney.recommended}
                      </Badge>
                    </div>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-6 pt-4">
                {/* What It Solves */}
                <div className="space-y-3">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Zap className="h-5 w-5 text-secondary" />
                    What This Journey Solves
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

                {/* Journey Steps */}
                <div className="space-y-3">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Target className="h-5 w-5 text-accent" />
                    Journey Steps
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

                {/* Start Button */}
                <Button
                  onClick={() => {
                    handleStartJourney(selectedJourney);
                    setSelectedJourney(null);
                  }}
                  disabled={startingJourney === selectedJourney.id}
                  size="lg"
                  className={`w-full bg-gradient-to-r ${selectedJourney.gradient} hover:opacity-90 text-white font-bold py-6 text-lg shadow-xl`}
                >
                  <Sparkles className="h-5 w-5 mr-2" />
                  {startingJourney === selectedJourney.id ? "Starting..." : `Start ${selectedJourney.title}`}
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
              All Transformation Journeys
            </DialogTitle>
            <DialogDescription>
              Choose the journey that resonates with where you are right now
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            {TRANSFORMATION_JOURNEYS.map((journey) => {
              const Icon = journey.icon;
              return (
                <Card 
                  key={journey.id}
                  className="hover:shadow-lg transition-all group"
                >
                  <CardHeader className="space-y-3 pb-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-3 rounded-xl bg-gradient-to-br ${journey.gradient} shadow-lg`}>
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <CardTitle className="text-lg">{journey.title}</CardTitle>
                        <CardDescription className="text-xs">
                          {journey.description}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">
                        {journey.recommended}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {journey.duration} min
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
                      className={`w-full bg-gradient-to-r ${journey.gradient} hover:opacity-90 text-white font-semibold`}
                    >
                      {startingJourney === journey.id ? "Starting..." : "Start Journey"}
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
