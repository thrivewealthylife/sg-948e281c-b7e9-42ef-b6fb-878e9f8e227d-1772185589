import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sunrise, 
  Heart, 
  Brain, 
  DollarSign, 
  Moon, 
  Sparkles,
  Clock,
  ArrowRight
} from "lucide-react";

interface Pipeline {
  id: string;
  name: string;
  title: string;
  description: string;
  duration: number;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  tags: string[];
  recommended?: string;
}

const PIPELINES: Pipeline[] = [
  {
    id: "DailyAlignment",
    name: "DailyAlignment",
    title: "Daily Alignment",
    description: "Start your day with clarity, calm, intention, and inner strength",
    duration: 15,
    icon: Sunrise,
    color: "text-amber-600",
    bgColor: "bg-amber-50 dark:bg-amber-950/30",
    tags: ["Morning", "Clarity", "Focus"],
    recommended: "Morning"
  },
  {
    id: "EmotionalReset",
    name: "EmotionalReset",
    title: "Emotional Reset",
    description: "Shift negative emotions instantly - anxiety, overwhelm, stress",
    duration: 8,
    icon: Heart,
    color: "text-rose-600",
    bgColor: "bg-rose-50 dark:bg-rose-950/30",
    tags: ["Quick", "High Impact", "Instant Relief"],
    recommended: "Anytime"
  },
  {
    id: "MentalClarity",
    name: "MentalClarity",
    title: "Mental Clarity",
    description: "Remove mental fog, make decisions, take clear action",
    duration: 10,
    icon: Brain,
    color: "text-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-950/30",
    tags: ["Decision-Making", "Focus", "Action"],
    recommended: "When Stuck"
  },
  {
    id: "WealthAlignment",
    name: "WealthAlignment",
    title: "Wealth Alignment",
    description: "Transform money mindset and align with financial abundance",
    duration: 12,
    icon: DollarSign,
    color: "text-emerald-600",
    bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
    tags: ["Money", "Abundance", "Prosperity"],
    recommended: "Daily/Weekly"
  },
  {
    id: "NightReset",
    name: "NightReset",
    title: "Night Reset",
    description: "Release the day, quiet your mind, sleep with peace",
    duration: 10,
    icon: Moon,
    color: "text-indigo-600",
    bgColor: "bg-indigo-50 dark:bg-indigo-950/30",
    tags: ["Evening", "Sleep", "Peace"],
    recommended: "Evening"
  },
  {
    id: "QuantumAlignment",
    name: "QuantumAlignment",
    title: "Quantum Alignment",
    description: "Advanced manifestation - align with your highest vibration",
    duration: 15,
    icon: Sparkles,
    color: "text-violet-600",
    bgColor: "bg-violet-50 dark:bg-violet-950/30",
    tags: ["Advanced", "Manifestation", "High Vibe"],
    recommended: "Advanced Users"
  }
];

interface PipelineSelectorProps {
  onSelectPipeline: (pipelineName: string) => void;
  loading?: boolean;
}

export function PipelineSelector({ onSelectPipeline, loading = false }: PipelineSelectorProps) {
  return (
    <div className="space-y-4 p-4">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
          Choose Your Transformation
        </h2>
        <p className="text-sm text-muted-foreground">
          Select a guided pipeline to shift your state and align with your goals
        </p>
      </div>

      <div className="grid gap-3">
        {PIPELINES.map((pipeline) => {
          const Icon = pipeline.icon;
          return (
            <Card 
              key={pipeline.id}
              className="hover:shadow-md transition-all cursor-pointer group"
              onClick={() => !loading && onSelectPipeline(pipeline.name)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 flex-1">
                    <div className={`p-2 rounded-lg ${pipeline.bgColor}`}>
                      <Icon className={`w-5 h-5 ${pipeline.color}`} />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base">{pipeline.title}</CardTitle>
                        {pipeline.recommended && (
                          <Badge variant="secondary" className="text-xs">
                            {pipeline.recommended}
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="text-xs">
                        {pipeline.description}
                      </CardDescription>
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    disabled={loading}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {pipeline.tags.map((tag) => (
                      <Badge 
                        key={tag} 
                        variant="outline" 
                        className="text-xs px-2 py-0"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{pipeline.duration} min</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-emerald-950/20 dark:to-blue-950/20 rounded-lg border">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white dark:bg-gray-900 rounded-lg">
            <Sparkles className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="font-semibold text-sm">Pro Tip</h3>
            <p className="text-xs text-muted-foreground">
              <strong>Emotional Reset</strong> creates the highest retention - use it when feeling stuck, anxious, or overwhelmed. It's the most instantly useful pipeline!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
