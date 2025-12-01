
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Flame, Sparkles, Trophy, TrendingUp, ChevronRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";
import Link from "next/link";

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
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  
  const milestone = getMilestoneMessage(completedSessions, totalMinutes, streak, weekProgress);

  // Typing animation effect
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
        
        // Trigger celebration for milestone achievements
        if (milestone.celebratory && !showCelebration) {
          triggerCelebration();
          setShowCelebration(true);
        }
      }
    }, 30); // Typing speed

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

  // Get gradient based on time of day
  const getTimeGradient = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "from-amber-500/20 via-orange-500/20 to-yellow-500/20";
    if (hour >= 12 && hour < 18) return "from-sky-500/20 via-blue-500/20 to-cyan-500/20";
    if (hour >= 18 && hour < 22) return "from-purple-500/20 via-violet-500/20 to-indigo-500/20";
    return "from-indigo-500/20 via-blue-500/20 to-purple-500/20";
  };

  // Get progress bar gradient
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
            {/* Message Section */}
            <div className="flex items-start gap-4">
              {/* Animated Icon */}
              <div className="flex-shrink-0">
                <div className={cn(
                  "h-12 w-12 md:h-14 md:w-14 rounded-2xl flex items-center justify-center",
                  "bg-gradient-to-br shadow-lg",
                  milestone.celebratory 
                    ? "from-pink-500 to-orange-500 animate-pulse" 
                    : "from-purple-600 to-pink-600"
                )}>
                  {milestone.icon}
                </div>
              </div>

              {/* Message Text */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="text-lg md:text-xl font-bold text-foreground leading-relaxed">
                      {displayedText}
                      {isTyping && (
                        <span className="inline-block w-0.5 h-5 ml-1 bg-purple-600 animate-pulse" />
                      )}
                    </p>
                  </div>
                  
                  {/* View Stats Button - Desktop */}
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="hidden md:flex items-center gap-1 text-muted-foreground group-hover:text-purple-600 transition-colors"
                  >
                    <span className="text-xs">View Stats</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                {/* Next Milestone Info */}
                {!isTyping && (
                  <p className="text-sm text-muted-foreground mt-2 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    {milestone.nextMilestone}
                  </p>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            {!isTyping && (
              <div className="space-y-2 animate-in fade-in slide-in-from-bottom-3 duration-700">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Progress to next milestone</span>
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

            {/* View Stats Button - Mobile */}
            <div className="md:hidden flex justify-end">
              <Button 
                variant="ghost" 
                size="sm"
                className="text-xs text-muted-foreground group-hover:text-purple-600 transition-colors"
              >
                View detailed stats
                <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

/**
 * Smart milestone message generator
 */
function getMilestoneMessage(
  completedSessions: number,
  totalMinutes: number,
  streak: number,
  weekProgress: number
): MilestoneMessage {
  const hour = new Date().getHours();
  const isWeekend = [0, 6].includes(new Date().getDay());

  // CELEBRATORY MILESTONES (Achievements)
  
  // First session ever
  if (completedSessions === 1 && totalMinutes > 0) {
    return {
      message: "🎉 Congratulations! You've completed your first transformation session!",
      icon: <Trophy className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: "You're officially on the path to transformation. Next: Build a 3-day streak!",
      celebratory: true
    };
  }

  // Streak milestones
  if (streak === 3) {
    return {
      message: "🔥 Amazing! You're on a 3-day streak! Consistency is power!",
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 43, // 3/7 toward week streak
      nextMilestone: "Keep going! Just 4 more days to unlock Week Warrior status.",
      celebratory: true
    };
  }

  if (streak === 7) {
    return {
      message: "⭐ Week Warrior unlocked! You've practiced 7 days in a row!",
      icon: <Star className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 23, // 7/30 toward month
      nextMilestone: "Incredible momentum! Next milestone: 14-day streak (Monthly Maven)",
      celebratory: true
    };
  }

  if (streak === 14) {
    return {
      message: "💎 Two weeks strong! You're unstoppable!",
      icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 47, // 14/30
      nextMilestone: "Halfway to Monthly Maven! Keep this incredible momentum going.",
      celebratory: true
    };
  }

  if (streak >= 30) {
    return {
      message: "👑 Monthly Maven! 30+ days of dedication. You're a transformation legend!",
      icon: <Trophy className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: "You've mastered consistency. Now, deepen your practice!",
      celebratory: true
    };
  }

  // Time invested milestones
  if (totalMinutes >= 60 && totalMinutes < 65) {
    return {
      message: "⏰ Hour of Power achieved! You've invested 60+ minutes in yourself!",
      icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 20, // 60/300 toward 5 hours
      nextMilestone: "Next: Reach 120 minutes (2 hours) of total practice time.",
      celebratory: true
    };
  }

  if (totalMinutes >= 300 && totalMinutes < 310) {
    return {
      message: "🚀 Time Traveler unlocked! 5+ hours invested in transformation!",
      icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: "You're in the top tier! Keep exploring deeper practices.",
      celebratory: true
    };
  }

  // Session count milestones
  if (completedSessions === 10) {
    return {
      message: "🎯 Dedicated Practitioner! 10 programs completed!",
      icon: <Trophy className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 20, // 10/50
      nextMilestone: "You're building real momentum. Next: 25 sessions completed.",
      celebratory: true
    };
  }

  if (completedSessions === 50) {
    return {
      message: "✨ Transformation Master! 50 programs completed!",
      icon: <Star className="h-7 w-7 md:h-8 md:w-8 text-white" />,
      progress: 100,
      nextMilestone: "You've mastered the fundamentals. Time to level up!",
      celebratory: true
    };
  }

  // ENCOURAGEMENT MESSAGES (Motivational, not celebratory)

  // Close to weekly goal
  if (weekProgress >= 80 && weekProgress < 100) {
    return {
      message: "So close! One more session and you'll hit your weekly goal!",
      icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
      progress: weekProgress,
      nextMilestone: `Just ${Math.ceil((100 - weekProgress) / 14)} more session${Math.ceil((100 - weekProgress) / 14) === 1 ? '' : 's'} to complete this week!`,
      celebratory: false
    };
  }

  // Halfway to next streak milestone
  if (streak > 0 && streak < 7) {
    const daysToWeek = 7 - streak;
    const progressToWeek = (streak / 7) * 100;
    return {
      message: `You're ${daysToWeek} day${daysToWeek === 1 ? '' : 's'} away from a 7-day streak! Keep going!`,
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-orange-600" />,
      progress: progressToWeek,
      nextMilestone: `Practice ${daysToWeek} more day${daysToWeek === 1 ? '' : 's'} to unlock Week Warrior badge.`,
      celebratory: false
    };
  }

  if (streak >= 7 && streak < 14) {
    const daysTo14 = 14 - streak;
    const progressTo14 = (streak / 14) * 100;
    return {
      message: `${daysTo14} more day${daysTo14 === 1 ? '' : 's'} to 14-day streak! You're doing amazing!`,
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-orange-600" />,
      progress: progressTo14,
      nextMilestone: "Two weeks of consistency will unlock Diamond level!",
      celebratory: false
    };
  }

  if (streak >= 14 && streak < 30) {
    const daysTo30 = 30 - streak;
    const progressTo30 = (streak / 30) * 100;
    return {
      message: `${daysTo30} days to Monthly Maven! Your dedication is inspiring!`,
      icon: <Flame className="h-7 w-7 md:h-8 md:w-8 text-orange-600" />,
      progress: progressTo30,
      nextMilestone: "30-day streaks unlock exclusive practices and insights!",
      celebratory: false
    };
  }

  // Halfway to session milestones
  if (completedSessions >= 5 && completedSessions < 10) {
    const sessionsTo10 = 10 - completedSessions;
    const progressTo10 = (completedSessions / 10) * 100;
    return {
      message: `${sessionsTo10} more session${sessionsTo10 === 1 ? '' : 's'} to Dedicated Practitioner level!`,
      icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
      progress: progressTo10,
      nextMilestone: "Unlock special practices at 10 sessions completed.",
      celebratory: false
    };
  }

  if (completedSessions >= 25 && completedSessions < 50) {
    const sessionsTo50 = 50 - completedSessions;
    const progressTo50 = (completedSessions / 50) * 100;
    return {
      message: `Halfway there! ${sessionsTo50} sessions until Transformation Master!`,
      icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
      progress: progressTo50,
      nextMilestone: "50 sessions unlocks advanced transformation techniques!",
      celebratory: false
    };
  }

  // Time-based encouragement for no activity yet today
  if (completedSessions === 0) {
    if (hour >= 5 && hour < 12) {
      return {
        message: "Good morning! Your transformation awaits. Start with just 5 minutes today.",
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-amber-600" />,
        progress: 0,
        nextMilestone: "Complete your first session today to maintain momentum!",
        celebratory: false
      };
    } else if (hour >= 12 && hour < 18) {
      return {
        message: "Afternoon reset time! A quick 5-minute practice can shift your energy.",
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-blue-600" />,
        progress: 0,
        nextMilestone: "Even small practices compound into massive transformation.",
        celebratory: false
      };
    } else if (hour >= 18 && hour < 22) {
      return {
        message: "Evening reflection awaits. End your day with intention and gratitude.",
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
        progress: 0,
        nextMilestone: "Complete one evening practice to wind down mindfully.",
        celebratory: false
      };
    } else {
      return {
        message: "Rest is transformation too. A gentle reflection before sleep?",
        icon: <Sparkles className="h-7 w-7 md:h-8 md:w-8 text-indigo-600" />,
        progress: 0,
        nextMilestone: "Even 2 minutes of mindfulness before bed improves sleep quality.",
        celebratory: false
      };
    }
  }

  // Default encouragement
  return {
    message: `Great work today! ${completedSessions} session${completedSessions === 1 ? '' : 's'} completed, ${totalMinutes} minutes invested.`,
    icon: <TrendingUp className="h-7 w-7 md:h-8 md:w-8 text-purple-600" />,
    progress: Math.min((completedSessions / 10) * 100, 100),
    nextMilestone: "Keep building momentum. Consistency creates transformation!",
    celebratory: false
  };
}
</file_path>
