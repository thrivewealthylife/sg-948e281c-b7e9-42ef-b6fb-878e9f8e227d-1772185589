import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Play, 
  Sparkles,
  Calendar,
  Target,
  Brain,
  Zap,
  MessageCircle,
  ChevronRight
} from "lucide-react";
import { pipelineFlowService } from "@/services/pipelineFlowService";
import type { Pipeline } from "@/services/pipelineFlowService";
import { PipelineCard } from "@/components/daily-program/PipelineCard";
import { MotivationalStrip } from "@/components/MotivationalStrip";
import { TransformationJourneysSection } from "@/components/TransformationJourneysSection";
import { SixPillarsSection } from "@/components/SixPillarsSection";
import Link from "next/link";
import { MoodSelector, type Mood } from "@/components/MoodSelector";

interface PipelineSessionWithPipeline extends Omit<any, 'pipelines'> {
  pipeline: Pipeline;
}

function isPipelineSessionWithPipeline(session: any): session is PipelineSessionWithPipeline {
    return session && typeof session === 'object' && 'pipeline' in session && session.pipeline !== null;
}

export default function HomePage() {
  const { user, profile, loading: authLoading } = useUniversalAuth();
  const router = useRouter();
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [activeSessions, setActiveSessions] = useState<PipelineSessionWithPipeline[]>([]);
  const [todayStats, setTodayStats] = useState({
    completedSessions: 0,
    totalMinutes: 0,
    streak: 0,
    weekProgress: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);

  useEffect(() => {
    if (user?.id) {
      loadDailyProgramData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user?.id, authLoading]);

  const loadDailyProgramData = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      
      const [availablePipelines, sessions, stats, completionStats] = await Promise.all([
        pipelineFlowService.listPipelines(),
        pipelineFlowService.getActiveSessions(user.id),
        pipelineFlowService.getTodayStats(user.id),
        pipelineFlowService.getCompletionStats(user.id)
      ]);
      
      setPipelines(availablePipelines);
      const validSessions = sessions.filter(isPipelineSessionWithPipeline);
      setActiveSessions(validSessions);
      setTodayStats({
        completedSessions: stats.sessionsCompleted,
        totalMinutes: stats.minutesInvested,
        streak: completionStats.streak,
        weekProgress: todayStats.weekProgress, // Preserve existing or default
      });

    } catch (error) {
      console.error("Error loading daily program data:", error);
    } finally {
      setLoading(false);
    }
  };

  const startPipeline = async (pipelineId: string) => {
    if (!user?.id) return;
    try {
      // Use runPipeline which accepts journey names and handles pipeline lookup/creation
      const result = await pipelineFlowService.runPipeline(pipelineId, user.id);
      
      if (result.success && result.sessionId) {
        router.push(`/daily-program/session/${result.sessionId}`);
      } else {
        const errorMessage = result.error || "Unknown error occurred";
        console.error("Error starting pipeline:", errorMessage);
        alert(`Failed to start journey: ${errorMessage}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      console.error("Error starting pipeline:", error);
      alert(`Failed to start journey: ${errorMessage}`);
    }
  };

  const resumeSession = (sessionId: string) => {
    router.push(`/daily-program/session/${sessionId}`);
  };

  const getPipelineIcon = (type: string) => {
    switch (type) {
      case "daily_routine": return <Calendar className="h-5 w-5" />;
      case "transformation": return <Sparkles className="h-5 w-5" />;
      case "meditation": return <Brain className="h-5 w-5" />;
      case "quick_reset": return <Zap className="h-5 w-5" />;
      default: return <Target className="h-5 w-5" />;
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
    
    if (hour >= 5 && hour < 12) return { text: 'Good Morning', name };
    if (hour >= 12 && hour < 18) return { text: 'Good Afternoon', name };
    if (hour >= 18 && hour < 22) return { text: 'Good Evening', name };
    return { text: 'Still up', name };
  };

  const getContextualMessage = () => {
    const hour = new Date().getHours();
    const hasActiveSession = activeSessions.length > 0;
    const hasCompletedToday = todayStats.completedSessions > 0;
    const hasStreak = todayStats.streak > 0;

    // Helper function to randomly select from message variations
    const randomMessage = (messages: Array<{primary: string; secondary: string}>) => {
      return messages[Math.floor(Math.random() * messages.length)];
    };

    // Mood-based message variations
    if (selectedMood === "stressed" || selectedMood === "anxious" || selectedMood === "overwhelmed") {
      const messages = [
        {
          primary: "I see you're feeling tense. Let's shift that energy right now.",
          secondary: "An 8-minute Emotional Reset will help you feel calm and centered again."
        },
        {
          primary: "Feeling overwhelmed? You're about to feel so much lighter.",
          secondary: "Take 8 minutes to release that tension and find your center."
        },
        {
          primary: "That heavy feeling? We can transform it in just a few minutes.",
          secondary: "Let's do a quick reset and get you back to calm confidence."
        },
        {
          primary: "I can sense the pressure. Time to break free from it.",
          secondary: "A powerful emotional release is exactly what you need right now."
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Start Emotional Reset",
        action: () => {
          const resetPipeline = pipelines.find(p => p.name === "EmotionalReset") || pipelines[0];
          if (resetPipeline) startPipeline(resetPipeline.id);
        }
      };
    }

    if (selectedMood === "tired") {
      const messages = [
        {
          primary: "Feeling low energy? Let's recharge your mind and body.",
          secondary: "A quick energizing practice will help you feel refreshed and ready."
        },
        {
          primary: "Running on empty? Time to refuel your inner fire.",
          secondary: "10 minutes of intentional practice can completely shift your energy."
        },
        {
          primary: "Energy dipping? Let's bring it back up naturally.",
          secondary: "No caffeine needed - just powerful mindfulness to restore your vitality."
        },
        {
          primary: "Feeling drained? Your energy reset is just minutes away.",
          secondary: "Reconnect with your natural energy and feel alive again."
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Recharge Now",
        action: () => {
          const energyPipeline = pipelines.find(p => 
            p.name.toLowerCase().includes("energy") || 
            p.name.toLowerCase().includes("reset")
          ) || pipelines[0];
          if (energyPipeline) startPipeline(energyPipeline.id);
        }
      };
    }

    if (selectedMood === "energized" || selectedMood === "focused") {
      const messages = [
        {
          primary: "You're in a powerful state! Let's channel this energy into transformation.",
          secondary: "Your mind is sharp - perfect time for deep inner work."
        },
        {
          primary: "This is your moment! Harness this energy for breakthrough work.",
          secondary: "When you're this focused, you can accomplish anything."
        },
        {
          primary: "You're vibrating at a high frequency right now. Let's amplify it.",
          secondary: "This clarity and focus is where real transformation happens."
        },
        {
          primary: "Peak state activated! Time to do transformational work.",
          secondary: "Your mind and body are aligned - let's make magic happen."
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Start Deep Practice",
        action: () => {
          const deepPipeline = pipelines.find(p => 
            p.name === "QuantumAlignment" || 
            p.name === "MentalClarity"
          ) || pipelines[0];
          if (deepPipeline) startPipeline(deepPipeline.id);
        }
      };
    }

    if (selectedMood === "grateful" || selectedMood === "peaceful") {
      const messages = [
        {
          primary: "Beautiful energy! Let's amplify this gratitude and peace.",
          secondary: "Deepening this state will create lasting transformation."
        },
        {
          primary: "You're in a sacred space. Let's expand this feeling.",
          secondary: "When you practice from gratitude, transformation accelerates exponentially."
        },
        {
          primary: "This peaceful state is your natural power. Let's anchor it deeper.",
          secondary: "Gratitude and peace create the perfect foundation for growth."
        },
        {
          primary: "You're vibrating at the frequency of abundance right now.",
          secondary: "Let's deepen this beautiful state and make it permanent."
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Deepen Your Peace",
        action: () => {
          const peacePipeline = pipelines.find(p => 
            p.name.toLowerCase().includes("gratitude") || 
            p.name.toLowerCase().includes("night") ||
            p.name.toLowerCase().includes("meditation")
          ) || pipelines[0];
          if (peacePipeline) startPipeline(peacePipeline.id);
        }
      };
    }

    // Active session variations
    if (hasActiveSession) {
      const session = activeSessions[0];
      const stepsLeft = session.pipeline.steps.length - (session.state?.completed_steps?.length || 0);
      const messages = [
        {
          primary: "You started your transformation earlier — let's finish what you began.",
          secondary: `${stepsLeft} more ${stepsLeft === 1 ? 'step' : 'steps'} to complete today's journey.`
        },
        {
          primary: "Your journey is waiting. Time to complete what you started.",
          secondary: `Just ${stepsLeft} ${stepsLeft === 1 ? 'step' : 'steps'} left - you're almost there!`
        },
        {
          primary: "Finish strong! Your transformation session is calling you back.",
          secondary: `${stepsLeft} ${stepsLeft === 1 ? 'step remains' : 'steps remain'} to unlock today's breakthrough.`
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Continue Session",
        action: () => resumeSession(session.id)
      };
    }

    // Completed today variations
    if (hasCompletedToday) {
      const messages = [
        {
          primary: `You crushed it today! Completed ${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'}, ${todayStats.totalMinutes} minutes invested.`,
          secondary: "Ready for more transformation work, or shall we celebrate your wins?"
        },
        {
          primary: `${todayStats.totalMinutes} minutes of pure transformation today. You're unstoppable!`,
          secondary: "Want to go deeper? Your momentum is building beautifully."
        },
        {
          primary: `${todayStats.completedSessions} ${todayStats.completedSessions === 1 ? 'session' : 'sessions'} complete! You're showing up powerfully for yourself.`,
          secondary: "This consistency is creating real, lasting change in your life."
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Explore More",
        action: () => {
          const quickPipeline = pipelines.find(p => p.type === "quick_reset") || pipelines[0];
          if (quickPipeline) startPipeline(quickPipeline.id);
        }
      };
    }

    // Time-based message variations
    if (hour >= 5 && hour < 12) {
      const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const messages = [
        {
          primary: `It's ${time} — Perfect time to align your energy for the day ahead.`,
          secondary: hasStreak ? `Start your Morning Routine and keep your ${todayStats.streak}-day streak alive` : "Start your Morning Routine and set the tone for success"
        },
        {
          primary: `Good morning! ${time} is your power hour for transformation.`,
          secondary: hasStreak ? `Your ${todayStats.streak}-day streak deserves another win today` : "Win the morning, win the day - let's begin with intention"
        },
        {
          primary: `The day is yours! ${time} - fresh energy, fresh possibilities.`,
          secondary: hasStreak ? `Keep that ${todayStats.streak}-day momentum going strong` : "This morning practice will shape your entire day"
        },
        {
          primary: `${time} - Your mind is clear, your energy is high. Time to align.`,
          secondary: hasStreak ? `Day ${todayStats.streak + 1} of your transformation journey starts now` : "Morning practices create unstoppable momentum"
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Start Morning Routine",
        action: () => {
          const morningPipeline = pipelines.find(p => p.type === "daily_routine" && p.name.toLowerCase().includes("morning"));
          if (morningPipeline) {
            startPipeline(morningPipeline.id);
          } else {
            const fallback = pipelines.find(p => p.type === "daily_routine") || pipelines[0];
            if (fallback) startPipeline(fallback.id);
          }
        }
      };
    }

    if (hour >= 12 && hour < 18) {
      const messages = [
        {
          primary: "Midday energy dip? Time to recharge and refocus.",
          secondary: hasStreak ? `A quick reset will keep your ${todayStats.streak}-day streak alive` : "A 5-minute reset can transform your afternoon."
        },
        {
          primary: "Afternoon slump? Not anymore. Let's shift that energy.",
          secondary: hasStreak ? `Maintain your ${todayStats.streak}-day momentum with a quick practice` : "Reset your mind and finish the day strong."
        },
        {
          primary: "Midday is the perfect time for a power reset.",
          secondary: hasStreak ? `Your ${todayStats.streak}-day streak deserves this boost` : "Quick recalibration = powerful afternoon ahead."
        },
        {
          primary: "The afternoon is calling for renewed focus and energy.",
          secondary: hasStreak ? `Day ${todayStats.streak} isn't over yet - one more practice` : "A brief reset creates afternoon magic."
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Start Quick Reset",
        action: () => {
          const quickPipeline = pipelines.find(p => p.type === "quick_reset") || 
                               pipelines.find(p => p.name.toLowerCase().includes("breathing")) ||
                               pipelines.find(p => p.name.toLowerCase().includes("innercise"));
          if (quickPipeline) {
            startPipeline(quickPipeline.id);
          } else {
            const fallback = pipelines[0];
            if (fallback) startPipeline(fallback.id);
          }
        }
      };
    }

    if (hour >= 18 && hour < 22) {
      const messages = [
        {
          primary: "Time to transition from doing to being.",
          secondary: hasStreak ? `End your day strong with an evening practice and maintain that ${todayStats.streak}-day streak` : "An evening practice helps you release and restore."
        },
        {
          primary: "The day's work is done. Now it's time to restore your spirit.",
          secondary: hasStreak ? `Complete day ${todayStats.streak} with an evening reflection` : "Evening is for releasing what no longer serves you."
        },
        {
          primary: "As the sun sets, let's set your intentions for rest and renewal.",
          secondary: hasStreak ? `Your ${todayStats.streak}-day journey continues with evening peace` : "Evening practices create deep, restorative sleep."
        },
        {
          primary: "Transition into evening with grace and intention.",
          secondary: hasStreak ? `Keep that ${todayStats.streak}-day streak going with gentle practice` : "Let go of the day, embrace the night with gratitude."
        }
      ];
      const selected = randomMessage(messages);
      return {
        primary: selected.primary,
        secondary: selected.secondary,
        cta: "Start Evening Practice",
        action: () => {
          const eveningPipeline = pipelines.find(p => 
            p.name.toLowerCase().includes("evening") || 
            p.name.toLowerCase().includes("reflection") ||
            p.name.toLowerCase().includes("visualization")
          ) || pipelines.find(p => p.type === "transformation");
          if (eveningPipeline) {
            startPipeline(eveningPipeline.id);
          } else {
            const fallback = pipelines[0];
            if (fallback) startPipeline(fallback.id);
          }
        }
      };
    }

    // Late night variations
    const messages = [
      {
        primary: "Rest is part of the transformation.",
        secondary: "Perhaps a gentle reflection before sleep?"
      },
      {
        primary: "Even at this hour, peace is available to you.",
        secondary: "A brief practice can ensure deep, restorative sleep."
      },
      {
        primary: "Nighttime is for restoration and renewal.",
        secondary: "A gentle practice will prepare you for tomorrow's transformation."
      },
      {
        primary: "The quiet of night invites deep reflection.",
        secondary: "Let's ease into rest with intention and gratitude."
      }
    ];
    const selected = randomMessage(messages);
    return {
      primary: selected.primary,
      secondary: selected.secondary,
      cta: "Gentle Reflection",
      action: () => {
        const gentlePipeline = pipelines.find(p => 
          p.name.toLowerCase().includes("gentle") || 
          p.name.toLowerCase().includes("gratitude") ||
          p.name.toLowerCase().includes("meditation")
        ) || pipelines.find(p => p.type === "meditation");
        if (gentlePipeline) {
          startPipeline(gentlePipeline.id);
        } else {
          const fallback = pipelines[0];
          if (fallback) startPipeline(fallback.id);
        }
      }
    };
  };

  const getTimeBasedGradient = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "from-secondary/10 via-accent/5 to-primary/10 dark:from-secondary/5 dark:via-accent/5 dark:to-primary/5";
    if (hour >= 12 && hour < 18) return "from-accent/10 via-primary/5 to-secondary/10 dark:from-accent/5 dark:via-primary/5 dark:to-secondary/5";
    if (hour >= 18 && hour < 22) return "from-primary/10 via-accent/5 to-secondary/10 dark:from-primary/5 dark:via-accent/5 dark:to-secondary/5";
    return "from-accent/10 via-primary/5 to-secondary/10 dark:from-accent/5 dark:via-primary/5 dark:to-secondary/5";
  };

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary/20 border-t-primary mx-auto"></div>
              <Sparkles className="h-6 w-6 text-primary absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>
            <p className="text-muted-foreground animate-pulse">Loading your transformation journey...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  const greeting = getGreeting();
  const contextMessage = getContextualMessage();

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto px-3 py-5 space-y-5">
        {/* Refined Hero Section - Brand Colors */}
        <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${getTimeBasedGradient()} border border-primary/20 dark:border-primary/30 shadow-lg`}>
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgzMCw1OCw5NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>
          
          <div className="relative px-5 py-8 md:px-8 md:py-12 space-y-6">
            {/* Greeting and Context Message */}
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
              {/* Greeting with inline mood selector */}
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-brand-gradient leading-tight">
                  {greeting.text}, {greeting.name}
                </h1>
                <MoodSelector 
                  selectedMood={selectedMood} 
                  onMoodChange={setSelectedMood} 
                />
              </div>

              <div className="max-w-2xl space-y-2">
                <p className="text-base md:text-lg font-semibold text-foreground/90 leading-snug">
                  {contextMessage.primary}
                </p>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  {contextMessage.secondary}
                </p>
              </div>

              {activeSessions.length === 0 && todayStats.completedSessions === 0 && (
                <div className="pt-3">
                  <Button 
                    size="lg"
                    className="bg-brand-gradient hover:opacity-90 text-white px-8 py-6 text-base font-bold shadow-xl hover:shadow-primary/40 transition-all hover:scale-105 rounded-xl"
                    onClick={contextMessage.action}
                  >
                    <Play className="h-5 w-5 mr-2" />
                    {contextMessage.cta}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Motivational Strip - Keep as is */}
        <MotivationalStrip 
          completedSessions={todayStats.completedSessions}
          totalMinutes={todayStats.totalMinutes}
          streak={todayStats.streak}
          weekProgress={todayStats.weekProgress}
        />

        {/* Transformation Journeys Section */}
        <TransformationJourneysSection onStartJourney={startPipeline} />

        {/* 6 Pillars Section */}
        <SixPillarsSection />

        {/* Active Sessions - Brand Colors */}
        {activeSessions.length > 0 && (
          <Card className="border border-secondary/40 dark:border-secondary/40 bg-gradient-to-br from-secondary/10 via-accent/5 to-primary/10 dark:from-secondary/5 dark:via-accent/5 dark:to-primary/5 shadow-md">
            <CardHeader className="space-y-2 pb-3 px-5 pt-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-brand-gradient flex items-center justify-center shadow-md">
                  <Target className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold text-brand-gradient">
                    Continue Your Journey
                  </CardTitle>
                  <CardDescription className="text-sm">Pick up where you left off</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="px-5 pb-5">
              <div className="space-y-3">
                {activeSessions.map((session) => {
                  const pipeline = session.pipeline;
                  if (!pipeline || !pipeline.steps) return null;
                  const progress = ((session.state?.completed_steps?.length || 0) / pipeline.steps.length) * 100;

                  return (
                    <div key={session.id} className="border border-secondary/20 dark:border-secondary/30 rounded-xl p-4 space-y-3 bg-white/60 dark:bg-black/20 hover:shadow-lg transition-all hover:scale-[1.01] group">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 flex-1">
                          <h3 className="font-bold text-lg flex items-center gap-2">
                            <div className="h-7 w-7 rounded-lg bg-brand-gradient flex items-center justify-center flex-shrink-0">
                              {getPipelineIcon(pipeline.type)}
                            </div>
                            {pipeline.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {(session.state?.completed_steps?.length || 0)} of {pipeline.steps.length} steps • {Math.round(progress)}% done
                          </p>
                        </div>
                        <Button 
                          onClick={() => resumeSession(session.id)}
                          className="bg-brand-gradient hover:opacity-90 text-white font-bold shadow-md group-hover:shadow-primary/40"
                        >
                          <Play className="h-4 w-4 mr-1.5" />
                          Continue
                        </Button>
                      </div>
                      <div className="relative h-2 bg-primary/10 dark:bg-primary/20 rounded-full overflow-hidden">
                        <div 
                          className="absolute inset-y-0 left-0 bg-brand-gradient rounded-full transition-all duration-700"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* End of homepage content */}
      </div>
    </AppLayout>
  );
}
