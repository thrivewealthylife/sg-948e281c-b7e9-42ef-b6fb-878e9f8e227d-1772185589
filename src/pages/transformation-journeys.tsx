import { useState } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Play
} from "lucide-react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import { journeySessionService } from "@/services/journeySessionService";
import { MoodSelector, type Mood } from "@/components/MoodSelector";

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

export default function TransformationJourneysPage() {
  const { user } = useUniversalAuth();
  const router = useRouter();
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [startingJourney, setStartingJourney] = useState<string | null>(null);
  const [selectedJourney, setSelectedJourney] = useState<Journey | null>(null);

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
          {TRANSFORMATION_JOURNEYS.map((journey) => {
            const Icon = journey.icon;
            return (
              <Card 
                key={journey.id}
                className="group relative overflow-hidden border-2 hover:border-primary/50 hover:shadow-xl transition-all duration-300 hover:scale-[1.02] flex flex-col"
              >
                {/* Gradient Background */}
                <div className={`absolute inset-0 bg-gradient-to-br ${journey.gradient} opacity-5 group-hover:opacity-10 transition-opacity`} />
                
                <CardHeader className="relative space-y-4 flex-grow">
                  <div className="flex items-start justify-between gap-3">
                    <div className={`p-4 rounded-xl bg-gradient-to-br ${journey.gradient} shadow-lg transform group-hover:scale-110 transition-transform`}>
                      <Icon className="h-7 w-7 text-white" />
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

                  {/* Recommended */}
                  <div className="flex items-center gap-2 text-sm">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{journey.recommended}</span>
                  </div>

                  {/* What It Solves */}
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
                </CardHeader>

                <CardContent className="relative pt-0 mt-auto">
                  <Button 
                    onClick={(e) => {
                      e.stopPropagation();
                      startJourney(journey);
                    }}
                    disabled={startingJourney === journey.id}
                    className={`w-full bg-gradient-to-r ${journey.gradient} hover:opacity-90 text-white font-bold shadow-md py-6`}
                  >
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