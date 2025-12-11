import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Flame, Sparkles, Trophy, TrendingUp, ChevronRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";
import Link from "next/link";
import { useI18n } from "@/contexts/I18nContext";
import { useRouter } from "next/router";

interface MotivationalStripProps {
  completedSessions: number;
  totalMinutes: number;
  streak: number;
  weekProgress: number;
}

interface MilestoneMessage {
  message: string;
  icon: React.ReactNode;
  progress: number;
  nextMilestone: string;
  celebratory: boolean;
}

export function MotivationalStrip({ 
  completedSessions, 
  totalMinutes, 
  streak, 
  weekProgress 
}: MotivationalStripProps) {
  const { t, formatNumber } = useI18n();
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  // Pass formatNumber to helper
  const milestone = getMilestoneMessage(completedSessions, totalMinutes, streak, weekProgress, mounted, t, formatNumber);

  // Prevent hydration errors from time-based rendering
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setDisplayedText("");
    setIsTyping(true);
    let currentIndex = 0;
    const text = milestone.message;
    
    const typingInterval = setInterval(() => {
      if (currentIndex < text.length) {
        setDisplayedText(text.substring(0, currentIndex + 1));
        currentIndex++;
      } else {
        setIsTyping(false);
        clearInterval(typingInterval);
        
        if (milestone.celebratory && !showCelebration) {
          triggerCelebration();
          setShowCelebration(true);
        }
      }
    }, 30);

    return () => clearInterval(typingInterval);
  }, [milestone.message, milestone.celebratory]);

  const triggerCelebration = () => {
    const duration = 2000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 20, spread: 360, ticks: 60, zIndex: 100 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      
      const particleCount = 30 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        colors: ['#9333ea', '#ec4899', '#f59e0b', '#10b981']
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        colors: ['#9333ea', '#ec4899', '#f59e0b', '#10b981']
      });
    }, 250);
  };

  const getTimeGradient = () => {
    if (!mounted) return "from-purple-500/20 via-violet-500/20 to-indigo-500/20";
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "from-amber-500/20 via-orange-500/20 to-yellow-500/20";
    if (hour >= 12 && hour < 18) return "from-sky-500/20 via-blue-500/20 to-cyan-500/20";
    if (hour >= 18 && hour < 22) return "from-purple-500/20 via-violet-500/20 to-indigo-500/20";
    return "from-indigo-500/20 via-blue-500/20 to-purple-500/20";
  };

  const getProgressGradient = () => {
    if (milestone.progress >= 75) return "from-pink-500 via-orange-500 to-yellow-500";
    if (milestone.progress >= 50) return "from-purple-500 via-pink-500 to-purple-500";
    if (milestone.progress >= 25) return "from-blue-500 via-purple-500 to-blue-500";
    return "from-gray-400 via-blue-400 to-gray-400";
  };

  return (
    <Link href="/stats">
      <Card 
        className={cn(
          "group cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-[1.02]",
          "border-2 hover:border-purple-500/50",
          "bg-gradient-to-r",
          getTimeGradient(),
          "backdrop-blur-sm"
        )}
      >
        <CardContent className="p-4 md:p-6">
          <div className="space-y-4">
            {/* FIXED: Better responsive layout with proper text wrapping */}
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-lg md:text-xl font-bold text-foreground leading-relaxed break-words">
                    {displayedText}
                    {isTyping && (
                      <span className="inline-block w-0.5 h-5 ml-1 bg-purple-600 animate-pulse" />
                    )}
                  </p>
                </div>
                
                {/* FIXED: Button moved to separate row on mobile */}
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="hidden md:flex items-center gap-1 text-muted-foreground group-hover:text-purple-600 transition-colors flex-shrink-0"
                >
                  <span className="text-xs whitespace-nowrap">{t('milestones.viewStats')}</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {!isTyping && (
                <p className="text-sm text-muted-foreground animate-in fade-in slide-in-from-bottom-2 duration-500 break-words">
                  {milestone.nextMilestone}
                </p>
              )}
            </div>

            {!isTyping && (
              <div className="space-y-2 animate-in fade-in slide-in-from-bottom-3 duration-700">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{t('milestones.progressToNext')}</span>
                  <span className="font-semibold">{Math.round(milestone.progress)}%</span>
                </div>
                <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "absolute inset-y-0 left-0 rounded-full transition-all duration-1000 ease-out",
                      "bg-gradient-to-r",
                      getProgressGradient()
                    )}
                    style={{ 
                      width: `${milestone.progress}%`,
                      boxShadow: milestone.progress > 50 
                        ? "0 0 10px rgba(168, 85, 247, 0.5)" 
                        : "none"
                    }}
                  />
                </div>
              </div>
            )}

            {/* FIXED: Mobile button centered below content */}
            <div className="md:hidden flex justify-center pt-2">
              <Button 
                variant="ghost" 
                size="sm"
                className="text-xs text-muted-foreground group-hover:text-purple-600 transition-colors"
              >
                {t('milestones.viewDetailedStats')}
                <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function getMilestoneMessage(
  completedSessions: number,
  totalMinutes: number,
  streak: number,
  weekProgress: number,
  mounted: boolean,
  t: (key: string, options?: any) => string,
  formatNumber: (num: number) => string
): MilestoneMessage {
  // Use fallback for SSR - will be corrected on client mount
  const hour = mounted ? new Date().getHours() : 12;

  if (completedSessions === 1 && totalMinutes > 0) {
    return {
      message: t('milestones.firstSession.message'),
      icon: <Trophy className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: t('milestones.firstSession.next'),
      celebratory: true
    };
  }

  if (streak === 3) {
    return {
      message: t('milestones.streak3.message'),
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 43,
      nextMilestone: t('milestones.streak3.next'),
      celebratory: true
    };
  }

  if (streak === 7) {
    return {
      message: t('milestones.streak7.message'),
      icon: <Star className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 23,
      nextMilestone: t('milestones.streak7.next'),
      celebratory: true
    };
  }

  if (streak === 14) {
    return {
      message: t('milestones.streak14.message'),
      icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 47,
      nextMilestone: t('milestones.streak14.next'),
      celebratory: true
    };
  }

  if (streak >= 30) {
    return {
      message: t('milestones.streak30.message'),
      icon: <Trophy className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: t('milestones.streak30.next'),
      celebratory: true
    };
  }

  if (totalMinutes >= 60 && totalMinutes < 65) {
    return {
      message: t('milestones.hourOfPower.message'),
      icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 20,
      nextMilestone: t('milestones.hourOfPower.next'),
      celebratory: true
    };
  }

  if (totalMinutes >= 300 && totalMinutes < 310) {
    return {
      message: t('milestones.timeTraveler.message'),
      icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: t('milestones.timeTraveler.next'),
      celebratory: true
    };
  }

  if (completedSessions === 10) {
    return {
      message: t('milestones.sessions10.message'),
      icon: <Trophy className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 20,
      nextMilestone: t('milestones.sessions10.next'),
      celebratory: true
    };
  }

  if (completedSessions === 50) {
    return {
      message: t('milestones.sessions50.message'),
      icon: <Star className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: t('milestones.sessions50.next'),
      celebratory: true
    };
  }

  if (weekProgress >= 80 && weekProgress < 100) {
    const sessionsLeft = Math.ceil((100 - weekProgress) / 14);
    return {
      message: t('milestones.weeklyGoalClose.message'),
      icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
      progress: weekProgress,
      nextMilestone: t('milestones.weeklyGoalClose.next', { count: sessionsLeft }),
      celebratory: false
    };
  }

  if (streak > 0 && streak < 7) {
    const daysToWeek = 7 - streak;
    const progressToWeek = (streak / 7) * 100;
    return {
      message: t('milestones.toStreak7.message', { count: daysToWeek }),
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-orange-600" />,
      progress: progressToWeek,
      nextMilestone: t('milestones.toStreak7.next', { count: daysToWeek }),
      celebratory: false
    };
  }

  if (streak >= 7 && streak < 14) {
    const daysTo14 = 14 - streak;
    const progressTo14 = (streak / 14) * 100;
    return {
      message: t('milestones.toStreak14.message', { count: daysTo14 }),
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-orange-600" />,
      progress: progressTo14,
      nextMilestone: t('milestones.toStreak14.next'),
      celebratory: false
    };
  }

  if (streak >= 14 && streak < 30) {
    const daysTo30 = 30 - streak;
    const progressTo30 = (streak / 30) * 100;
    return {
      message: t('milestones.toStreak30.message', { count: daysTo30 }),
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-orange-600" />,
      progress: progressTo30,
      nextMilestone: t('milestones.toStreak30.next'),
      celebratory: false
    };
  }

  if (completedSessions >= 5 && completedSessions < 10) {
    const sessionsTo10 = 10 - completedSessions;
    const progressTo10 = (completedSessions / 10) * 100;
    return {
      message: t('milestones.toSessions10.message', { count: sessionsTo10 }),
      icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
      progress: progressTo10,
      nextMilestone: t('milestones.toSessions10.next'),
      celebratory: false
    };
  }

  if (completedSessions >= 25 && completedSessions < 50) {
    const sessionsTo50 = 50 - completedSessions;
    const progressTo50 = (completedSessions / 50) * 100;
    return {
      message: t('milestones.toSessions50.message', { count: sessionsTo50 }),
      icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
      progress: progressTo50,
      nextMilestone: t('milestones.toSessions50.next'),
      celebratory: false
    };
  }

  if (completedSessions === 0) {
    if (hour >= 5 && hour < 12) {
      return {
        message: t('milestones.morningStart.message'),
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-amber-600" />,
        progress: 0,
        nextMilestone: t('milestones.morningStart.next'),
        celebratory: false
      };
    } else if (hour >= 12 && hour < 18) {
      return {
        message: t('milestones.afternoonStart.message'),
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-blue-600" />,
        progress: 0,
        nextMilestone: t('milestones.afternoonStart.next'),
        celebratory: false
      };
    } else if (hour >= 18 && hour < 22) {
      return {
        message: t('milestones.eveningStart.message'),
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
        progress: 0,
        nextMilestone: t('milestones.eveningStart.next'),
        celebratory: false
      };
    } else {
      return {
        message: t('milestones.nightStart.message'),
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-indigo-600" />,
        progress: 0,
        nextMilestone: t('milestones.nightStart.next'),
        celebratory: false
      };
    }
  }

  return {
    message: t('milestones.progress.message', { sessions: formatNumber(completedSessions), minutes: formatNumber(totalMinutes) }),
    icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
    progress: Math.min((completedSessions / 10) * 100, 100),
    nextMilestone: t('milestones.progress.next'),
    celebratory: false
  };
}
