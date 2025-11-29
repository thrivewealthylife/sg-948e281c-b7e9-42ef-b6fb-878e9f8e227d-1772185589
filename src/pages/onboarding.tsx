import { useState, useEffect } from "react";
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
  Sparkles,
  Loader2
} from "lucide-react";
import { useUniversalAuth } from "@/contexts/UniversalAuthContext";
import { pillarsService } from "@/services/pillarsService";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { crmService } from "@/services/crmService";
import type { Database } from "@/integrations/supabase/types";

type Pillar = Database["public"]["Tables"]["pillars"]["Row"];

const onboardingSteps = [
  {
    id: 1,
    title: "Welcome to Your Transformation",
    description: "Let's personalize your experience to help you achieve your goals",
    content: "welcome"
  },
  {
    id: 2,
    title: "Choose Your Primary Focus",
    description: "Select the pillar you want to master first",
    content: "pillar"
  },
  {
    id: 3,
    title: "Set Your Practice Frequency",
    description: "How often would you like to engage with the program?",
    content: "frequency"
  },
  {
    id: 4,
    title: "Choose Your Coaching Tone",
    description: "What style of guidance resonates with you?",
    content: "tone"
  },
  {
    id: 5,
    title: "Set Your Intentions",
    description: "What would you like to achieve in the next 90 days?",
    content: "intentions"
  },
  {
    id: 6,
    title: "Your Personalized Plan",
    description: "Based on your answers, here's your recommended program",
    content: "plan"
  }
];

const frequencyOptions = [
  { id: "daily", label: "Daily Practice", description: "Best for rapid transformation", icon: "🔥" },
  { id: "weekly", label: "Weekly Sessions", description: "Steady, sustainable progress", icon: "📅" },
  { id: "flexible", label: "As Needed", description: "Practice at your own pace", icon: "🎯" }
];

const toneOptions = [
  { id: "motivational", label: "Motivational", description: "Energizing and encouraging", icon: "💪" },
  { id: "spiritual", label: "Spiritual", description: "Deep and contemplative", icon: "🙏" },
  { id: "practical", label: "Practical", description: "Action-oriented and direct", icon: "⚡" }
];

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [selectedPillar, setSelectedPillar] = useState<string>("");
  const [frequency, setFrequency] = useState<string>("");
  const [tone, setTone] = useState<string>("");
  const [intentions, setIntentions] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();
  const { user, profile } = useUniversalAuth();

  const step = onboardingSteps[currentStep];
  const progress = ((currentStep + 1) / onboardingSteps.length) * 100;

  const handleLoginClick = () => {
    console.log("[OnboardingPage] Log In button clicked");
    router.push("/login");
  };

  const handleCreateAccountClick = () => {
    console.log("[OnboardingPage] Create free account button clicked");
    router.push("/register");
  };

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    loadPillars();
  }, [user, router]);

  const loadPillars = async () => {
    try {
      setIsLoading(true);
      const data = await pillarsService.getAllPillars();
      setPillars(data);
    } catch (error) {
      console.error("Error loading pillars:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = async () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      await saveOnboardingData();
    }
  };

  const handleSkip = () => {
    router.push("/today");
  };

  const saveOnboardingData = async () => {
    if (!user || !profile) return;

    try {
      setIsSaving(true);

      const goalsData = {
        user_id: user.id,
        primary_focus_pillar_id: selectedPillar,
        goals: [intentions],
        engagement_frequency: frequency,
        coaching_tone: tone
      };

      await userGoalsService.upsertUserGoals(goalsData);

      await progressService.initializeProgress(user.id, selectedPillar);

      await crmService.syncUserToNinjaPipe(user.id, {
        email: user.email || "",
        name: profile.full_name || "",
        focusArea: pillars.find(p => p.id === selectedPillar)?.name || "",
        goals: [intentions],
        preferences: {
          frequency,
          tone
        }
      });

      router.push("/today");
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      alert("Failed to save your preferences. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    if (step.content === "pillar") return selectedPillar !== "";
    if (step.content === "frequency") return frequency !== "";
    if (step.content === "tone") return tone !== "";
    if (step.content === "intentions") return intentions.trim().length > 10;
    return true;
  };

  if (!user) {
    return null;
  }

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

            {step.content === "pillar" && (
              <div className="space-y-6">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {pillars.map((pillar) => {
                      const isSelected = selectedPillar === pillar.id;
                      return (
                        <button
                          key={pillar.id}
                          onClick={() => setSelectedPillar(pillar.id)}
                          className={`p-6 rounded-xl border-2 transition-all text-left ${
                            isSelected
                              ? "border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-lg"
                              : "border-border hover:border-brand-primary/50 hover:shadow-md"
                          }`}
                        >
                          <div className="flex items-start gap-4">
                            <div className="text-4xl">{pillar.icon}</div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg text-foreground mb-1">{pillar.name}</h3>
                              <p className="text-sm text-muted-foreground">{pillar.description}</p>
                            </div>
                            {isSelected && (
                              <CheckCircle2 className="w-6 h-6 text-brand-primary flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {step.content === "frequency" && (
              <div className="space-y-4">
                {frequencyOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setFrequency(option.id)}
                    className={`w-full p-6 rounded-xl border-2 transition-all text-left ${
                      frequency === option.id
                        ? "border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-lg"
                        : "border-border hover:border-brand-primary/50 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-3xl">{option.icon}</span>
                      <div className="flex-1">
                        <p className="text-lg font-semibold text-foreground">{option.label}</p>
                        <p className="text-sm text-muted-foreground">{option.description}</p>
                      </div>
                      {frequency === option.id && (
                        <CheckCircle2 className="w-6 h-6 text-brand-primary flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {step.content === "tone" && (
              <div className="space-y-4">
                {toneOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setTone(option.id)}
                    className={`w-full p-6 rounded-xl border-2 transition-all text-left ${
                      tone === option.id
                        ? "border-brand-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 shadow-lg"
                        : "border-border hover:border-brand-primary/50 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-3xl">{option.icon}</span>
                      <div className="flex-1">
                        <p className="text-lg font-semibold text-foreground">{option.label}</p>
                        <p className="text-sm text-muted-foreground">{option.description}</p>
                      </div>
                      {tone === option.id && (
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
                    Based on your preferences, we've created a personalized program just for you.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground">Your Program Includes:</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-foreground">Daily practices for {pillars.find(p => p.id === selectedPillar)?.name}</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-foreground">Personalized AI coaching with {tone} tone</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-foreground">{frequency === "daily" ? "Daily" : frequency === "weekly" ? "Weekly" : "Flexible"} session reminders</span>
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

        {/* Replace the bottom section with new auth CTAs */}
        <div className="space-y-4">
          {/* Primary auth actions */}
          <div className="flex items-center justify-between gap-4">
            {currentStep > 0 && (
              <Button
                variant="outline"
                size="lg"
                onClick={handleBack}
                className="flex-1"
                disabled={isSaving}
              >
                Back
              </Button>
            )}
            <Button
              size="lg"
              onClick={handleNext}
              disabled={!canProceed() || isSaving}
              className={`bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg ${
                currentStep === 0 ? "w-full" : "flex-1"
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  {currentStep === onboardingSteps.length - 1 ? "Start Your Journey" : "Continue"}
                  <ChevronRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </div>

          {/* Conditional auth CTAs - only show on welcome screen */}
          {step.content === "welcome" && (
            <div className="space-y-3 pt-4 border-t border-border/50">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-3">
                  Already have an account or want to create one?
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handleLoginClick}
                  className="w-full"
                >
                  Log In
                </Button>
                
                <Button
                  type="button"
                  size="lg"
                  onClick={handleCreateAccountClick}
                  className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
                >
                  Create Account
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Skip button - less prominent */}
        <div className="text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSkip}
            disabled={isSaving}
            className="text-xs text-muted-foreground/70 hover:text-foreground"
          >
            Skip for now
          </Button>
        </div>
      </div>
    </div>
  );
}
