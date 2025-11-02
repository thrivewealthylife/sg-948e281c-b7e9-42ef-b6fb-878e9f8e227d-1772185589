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
  Volume2
} from "lucide-react";
import { useState } from "react";

const quickResets = [
  {
    id: 1,
    title: "2-Minute Breathing Reset",
    description: "Quick breathing exercise to center yourself",
    duration: "2 min",
    icon: Wind,
    color: "from-blue-400 to-cyan-500",
    steps: [
      "Find a comfortable position",
      "Close your eyes gently",
      "Breathe in for 4 counts",
      "Hold for 4 counts",
      "Exhale for 6 counts",
      "Repeat 5 times"
    ]
  },
  {
    id: 2,
    title: "Energy Clearing",
    description: "Release tension and restore your energy",
    duration: "3 min",
    icon: Zap,
    color: "from-violet-400 to-purple-500",
    steps: [
      "Stand or sit comfortably",
      "Shake out your hands",
      "Roll your shoulders",
      "Take 3 deep breaths",
      "Visualize bright energy",
      "Set an intention"
    ]
  },
  {
    id: 3,
    title: "Gratitude Pause",
    description: "Quick gratitude practice for instant shift",
    duration: "90 sec",
    icon: Heart,
    color: "from-rose-400 to-pink-500",
    steps: [
      "Close your eyes",
      "Think of 3 things you're grateful for",
      "Feel the gratitude in your body",
      "Smile and breathe",
      "Open your eyes refreshed"
    ]
  },
  {
    id: 4,
    title: "Mental Clarity Break",
    description: "Reset your mind for better focus",
    duration: "4 min",
    icon: Brain,
    color: "from-indigo-400 to-purple-500",
    steps: [
      "Step away from your task",
      "Look at something distant",
      "Stretch your body",
      "Take 5 deep breaths",
      "State your next intention",
      "Return with clarity"
    ]
  }
];

export default function QuickResetPage() {
  const [selectedReset, setSelectedReset] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  const reset = selectedReset !== null ? quickResets[selectedReset] : null;

  const handleStart = () => {
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleNext = () => {
    if (reset && currentStep < reset.steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setProgress(((currentStep + 2) / reset.steps.length) * 100);
    }
  };

  const handleReset = () => {
    setSelectedReset(null);
    setIsPlaying(false);
    setCurrentStep(0);
    setProgress(0);
  };

  if (selectedReset !== null && reset) {
    const Icon = reset.icon;
    return (
      <AppLayout>
        <div className="min-h-[calc(100vh-8rem)] lg:min-h-[calc(100vh-4rem)] p-6 flex items-center justify-center">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${reset.color} flex items-center justify-center`}>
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
                  <span className="text-muted-foreground">Step {currentStep + 1} of {reset.steps.length}</span>
                  <span className="font-semibold">{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              <div className="min-h-[200px] flex items-center justify-center p-8 rounded-2xl bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5 border border-brand-primary/10">
                <p className="text-2xl font-semibold text-center text-foreground">
                  {reset.steps[currentStep]}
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
                      disabled={currentStep >= reset.steps.length - 1}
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
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Quick Reset</h1>
          <p className="text-muted-foreground mt-1">Take a moment to reset and recharge</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quickResets.map((reset, index) => {
            const Icon = reset.icon;
            return (
              <Card
                key={reset.id}
                className="cursor-pointer hover:shadow-lg transition-all hover:border-brand-primary/50"
                onClick={() => setSelectedReset(index)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${reset.color} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-foreground mb-1">{reset.title}</h3>
                      <p className="text-sm text-muted-foreground mb-3">{reset.description}</p>
                      <Badge variant="outline" className="gap-1">
                        <RotateCcw className="w-3 h-3" />
                        {reset.duration}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t">
                    <Button className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                      <Play className="w-4 h-4 mr-2" />
                      Start Reset
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
