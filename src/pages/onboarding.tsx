
import { useState } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Brain, 
  Heart, 
  Target,
  Zap,
  CheckCircle2,
  ChevronRight,
  Sparkles
} from "lucide-react";

const onboardingSteps = [
  {
    id: 1,
    title: "Welcome to Your Transformation",
    description: "Let's personalize your experience to help you achieve your goals",
    content: "welcome"
  },
  {
    id: 2,
    title: "What Matters Most to You?",
    description: "Select your top priorities (choose up to 3)",
    content: "priorities"
  },
  {
    id: 3,
    title: "Your Current State",
    description: "Help us understand where you are right now",
    content: "current-state"
  },
  {
    id: 4,
    title: "Set Your Intentions",
    description: "What would you like to achieve in the next 90 days?",
    content: "intentions"
  },
  {
    id: 5,
    title: "Your Personalized Plan",
    description: "Based on your answers, here's your recommended program",
    content: "plan"
  }
];

const priorities = [
  { id: "wealth", icon: Sparkles, label: "Wealth & Abundance", color: "from-emerald-400 to-teal-500" },
  { id: "health", icon: Heart, label: "Health & Vitality", color: "from-rose-400 to-pink-500" },
  { id: "relationships", icon: Heart, label: "Relationships", color: "from-purple-400 to-indigo-500" },
  { id: "purpose", icon: Target, label: "Purpose & Clarity", color: "from-blue-400 to-cyan-500" },
  { id: "mindset", icon: Brain, label: "Mindset Mastery", color: "from-amber-400 to-orange-500" },
  { id: "energy", icon: Zap, label: "Energy & Focus", color: "from-yellow-400 to-orange-500" }
];

const currentStateOptions = [
  { id: "stuck", label: "Feeling stuck and need direction", icon: "🤔" },
  { id: "inconsistent", label: "Started but struggling to be consistent", icon: "📊" },
  { id: "motivated", label: "Motivated and ready to commit", icon: "🚀" },
  { id: "overwhelmed", label: "Overwhelmed with where to start", icon: "😰" }
];

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([]);
  const [currentState, setCurrentState] = useState<string>("");
  const [intentions, setIntentions] = useState<string>("");
  const router = useRouter();

  const step = onboardingSteps[currentStep];
  const progress = ((currentStep + 1) / onboardingSteps.length) * 100;

  const handleNext = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      router.push("/");
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const togglePriority = (id: string) => {
    if (selectedPriorities.includes(id)) {
      setSelectedPriorities(selectedPriorities.filter(p => p !== id));
    } else if (selectedPriorities.length < 3) {
      setSelectedPriorities([...selectedPriorities, id]);
    }
  };

  const canProceed = () => {
    if (step.content === "priorities") return selectedPriorities.length > 0;
    if (step.content === "current-state") return currentState !== "";
    if (step.content === "intentions") return intentions.trim().length > 10;
    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-slate-950 dark:via-indigo-950/30 dark:to-purple-950/30 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-2xl">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{step.title}</h1>
            <p className="text-muted-foreground mt-2">{step.description}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Step {currentStep + 1} of {onboardingSteps.length}</span>
            <span className="font-semibold">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <Card className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl border-0">
          <div className="p-8">
            {step.content === "welcome" && (
              <div className="text-center space-y-6">
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                  <Sparkles className="w-12 h-12 text-white" />
                </div>
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-foreground">
                    Ready to Master Your Mind and Build Lasting Wealth?
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    In just 5 minutes, we'll create a personalized transformation program tailored to your unique goals and current situation.
                  </p>
                  <div className="grid grid-cols-2 gap-4 pt-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                      <div className="text-3xl mb-2">🎯</div>
                      <p className="text-sm font-medium text-foreground">Personalized Plan</p>
                    </div>
                    <div className="p-4 rounded-xl bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                      <div className="text-3xl mb-2">🤖</div>
                      <p className="text-sm font-medium text-foreground">AI Coach Support</p>
                    </div>
                    <div className="p-4 rounded-xl bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                      <div className="text-3xl mb-2">📈</div>
                      <p className="text-sm font-medium text-foreground">Track Progress</p>
                    </div>
                    <div className="p-4 rounded-xl bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                      <div className="text-3xl mb-2">⚡</div>
                      <p className="text-sm font-medium text-foreground">Daily Practices</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step.content === "priorities" && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <Badge variant="outline">
                    {selectedPriorities.length} of 3 selected
                  </Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {priorities.map((priority) => {
                    const Icon = priority.icon;
                    const isSelected = selectedPriorities.includes(priority.id);
                    return (
                      <button
                        key={priority.id}
                        onClick={() => togglePriority(priority.id)}
                        className={`p-6 rounded-xl border-2 transition-all text-left ${
                          isSelected
                            ? "border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-lg"
                            : "border-border hover:border-brand-primary/50 hover:shadow-md"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${priority.color} flex items-center justify-center flex-shrink-0`}>
                            <Icon className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-foreground">{priority.label}</p>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-6 h-6 text-brand-primary flex-shrink-0" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step.content === "current-state" && (
              <div className="space-y-4">
                {currentStateOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setCurrentState(option.id)}
                    className={`w-full p-6 rounded-xl border-2 transition-all text-left ${
                      currentState === option.id
                        ? "border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-lg"
                        : "border-border hover:border-brand-primary/50 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-3xl">{option.icon}</span>
                      <p className="text-lg font-medium text-foreground flex-1">{option.label}</p>
                      {currentState === option.id && (
                        <CheckCircle2 className="w-6 h-6 text-brand-primary flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {step.content === "intentions" && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground">
                    Describe your vision for the next 90 days
                  </label>
                  <textarea
                    value={intentions}
                    onChange={(e) => setIntentions(e.target.value)}
                    placeholder="Example: I want to develop a consistent morning routine that includes meditation and affirmations. I aim to release limiting beliefs about money and build confidence in my ability to create wealth..."
                    className="w-full h-40 p-4 rounded-xl border-2 border-border focus:border-brand-primary focus:outline-none bg-background text-foreground resize-none"
                  />
                  <p className="text-xs text-muted-foreground">
                    {intentions.length} characters (minimum 10)
                  </p>
                </div>
              </div>
            )}

            {step.content === "plan" && (
              <div className="space-y-6">
                <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                  <div className="text-4xl mb-3">🎉</div>
                  <h3 className="text-xl font-bold text-foreground mb-2">Your Plan is Ready!</h3>
                  <p className="text-muted-foreground">
                    Based on your priorities and intentions, we've created a personalized program just for you.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground">Your Program Includes:</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-foreground">Daily affirmations aligned with your priorities</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-foreground">Guided meditations for mindset transformation</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-foreground">Weekly check-ins with AI Coach</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-foreground">Progress tracking and insights</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>

        <div className="flex items-center justify-between gap-4">
          {currentStep > 0 && (
            <Button
              variant="outline"
              size="lg"
              onClick={handleBack}
              className="flex-1"
            >
              Back
            </Button>
          )}
          <Button
            size="lg"
            onClick={handleNext}
            disabled={!canProceed()}
            className={`bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg ${
              currentStep === 0 ? "w-full" : "flex-1"
            }`}
          >
            {currentStep === onboardingSteps.length - 1 ? "Start Your Journey" : "Continue"}
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}
