import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Sparkles, Moon, BookOpen, Stars, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

export type PracticeType = "meditation" | "affirmation" | "visualization" | "gratitude";

interface RefinementOption {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  prompt: string;
}

interface PracticeRefinementCardsProps {
  practiceType: PracticeType;
  onSelect: (prompt: string) => void;
  onClose: () => void;
}

const REFINEMENT_OPTIONS: Record<PracticeType, RefinementOption[]> = {
  meditation: [
    {
      id: "body-scan",
      emoji: "🌊",
      title: "Body Scan",
      subtitle: "I'm feeling tense",
      prompt: "Guide me through a body scan meditation to release physical tension. I'm feeling tense and need to relax my body."
    },
    {
      id: "energy-boost",
      emoji: "⚡",
      title: "5-Min Energy Boost",
      subtitle: "I need quick energy",
      prompt: "Lead me through a short 5-minute energizing meditation. I need a quick boost to feel more awake and focused."
    },
    {
      id: "deep-relaxation",
      emoji: "🌙",
      title: "Deep Relaxation",
      subtitle: "I'm stressed out",
      prompt: "Guide me through a deep relaxation meditation. I'm feeling very stressed and need to calm my mind and body completely."
    },
    {
      id: "focus-session",
      emoji: "🎯",
      title: "Focus Session",
      subtitle: "I need to concentrate",
      prompt: "Lead me through a focus meditation to improve my concentration. I have work to do and need mental clarity."
    }
  ],
  affirmation: [
    {
      id: "confidence",
      emoji: "💪",
      title: "Confidence Boost",
      subtitle: "I doubt myself",
      prompt: "Share powerful confidence affirmations with me. I'm doubting myself and need to build self-belief and inner strength."
    },
    {
      id: "abundance",
      emoji: "✨",
      title: "Abundance Mindset",
      subtitle: "I feel stuck financially",
      prompt: "Give me abundance affirmations to shift my money mindset. I feel stuck financially and want to attract more prosperity."
    },
    {
      id: "self-love",
      emoji: "💖",
      title: "Self-Love",
      subtitle: "I'm too hard on myself",
      prompt: "Share self-love and self-acceptance affirmations. I'm being too hard on myself and need to practice more self-compassion."
    },
    {
      id: "success",
      emoji: "🏆",
      title: "Success & Achievement",
      subtitle: "I want to achieve my goals",
      prompt: "Give me success affirmations to help me achieve my goals. I want to program my mind for achievement and victory."
    }
  ],
  visualization: [
    {
      id: "ideal-day",
      emoji: "🌅",
      title: "Ideal Day",
      subtitle: "I want to plan my day",
      prompt: "Guide me through visualizing my ideal day from start to finish. Help me see myself succeeding in everything I do today."
    },
    {
      id: "dream-life",
      emoji: "🌟",
      title: "Dream Life",
      subtitle: "I want to manifest my future",
      prompt: "Lead me through a visualization of my dream life. Help me clearly see and feel what I want to manifest in my future."
    },
    {
      id: "healing",
      emoji: "🌿",
      title: "Healing Journey",
      subtitle: "I need emotional healing",
      prompt: "Guide me through a healing visualization. I need to release emotional pain and visualize myself becoming whole and healthy."
    },
    {
      id: "goal-achievement",
      emoji: "🎯",
      title: "Goal Achievement",
      subtitle: "I have a specific goal",
      prompt: "Help me visualize achieving a specific goal in vivid detail. I want to see, feel, and experience success before it happens."
    }
  ],
  gratitude: [
    {
      id: "quick-gratitude",
      emoji: "🙏",
      title: "Quick Gratitude",
      subtitle: "2-minute practice",
      prompt: "Lead me through a quick 2-minute gratitude practice to shift my energy right now. Help me focus on what's good in my life."
    },
    {
      id: "deep-appreciation",
      emoji: "💝",
      title: "Deep Appreciation",
      subtitle: "I want to feel grateful",
      prompt: "Guide me through a deep gratitude meditation. Help me genuinely feel appreciation for the blessings in my life."
    },
    {
      id: "relationship-gratitude",
      emoji: "👥",
      title: "Relationships",
      subtitle: "Grateful for people",
      prompt: "Help me practice gratitude for the important people in my life. Guide me to appreciate my relationships more deeply."
    },
    {
      id: "abundance-gratitude",
      emoji: "🌈",
      title: "Abundance Recognition",
      subtitle: "I have more than I think",
      prompt: "Lead me through recognizing all the abundance already in my life. Help me see wealth, health, and blessings I've been taking for granted."
    }
  ]
};

const PRACTICE_CONFIG = {
  meditation: {
    icon: <Moon className="w-6 h-6" />,
    title: "Choose Your Meditation",
    description: "What kind of meditation would help you most right now?",
    gradient: "from-indigo-500/20 to-purple-500/20"
  },
  affirmation: {
    icon: <BookOpen className="w-6 h-6" />,
    title: "Choose Your Affirmation",
    description: "What area of your life needs empowering words right now?",
    gradient: "from-emerald-500/20 to-teal-500/20"
  },
  visualization: {
    icon: <Stars className="w-6 h-6" />,
    title: "Choose Your Visualization",
    description: "What would you like to visualize and manifest?",
    gradient: "from-blue-500/20 to-cyan-500/20"
  },
  gratitude: {
    icon: <Heart className="w-6 h-6" />,
    title: "Choose Your Gratitude Practice",
    description: "What aspect of gratitude speaks to you today?",
    gradient: "from-rose-500/20 to-pink-500/20"
  }
};

export function PracticeRefinementCards({
  practiceType,
  onSelect,
  onClose
}: PracticeRefinementCardsProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const config = PRACTICE_CONFIG[practiceType];
  const options = REFINEMENT_OPTIONS[practiceType];

  const handleSelect = (option: RefinementOption) => {
    setSelectedId(option.id);
    setTimeout(() => {
      onSelect(option.prompt);
      onClose();
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <Card className={cn(
        "w-full max-w-md max-h-[85vh] overflow-hidden shadow-2xl border-2 flex flex-col",
        "bg-gradient-to-br",
        config.gradient
      )}>
        {/* Compact Header */}
        <div className="shrink-0 bg-background/95 backdrop-blur-sm border-b p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="p-1.5 rounded-lg bg-gradient-to-br from-emerald-500/20 to-blue-500/20 shrink-0">
              {config.icon}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold truncate">{config.title}</h2>
              <p className="text-muted-foreground text-xs truncate">
                {config.description}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="rounded-full shrink-0 h-8 w-8"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Scrollable Cards Grid - Compact 2x2 */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 gap-2">
            {options.map((option) => (
              <Card
                key={option.id}
                className={cn(
                  "p-3 cursor-pointer transition-all duration-200 hover:shadow-md hover:scale-[1.02]",
                  "border hover:border-emerald-500/50",
                  selectedId === option.id && "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20"
                )}
                onClick={() => handleSelect(option)}
              >
                <div className="space-y-2">
                  <div className="text-2xl leading-none">{option.emoji}</div>
                  <div className="space-y-0.5">
                    <h3 className="font-semibold text-sm leading-tight">{option.title}</h3>
                    <p className="text-xs text-muted-foreground leading-tight line-clamp-2">
                      {option.subtitle}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
