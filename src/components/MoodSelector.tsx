import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Smile, 
  Frown, 
  Zap, 
  Cloud, 
  Heart,
  Battery,
  Brain,
  Sparkles,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { moodService } from "@/services/moodService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useI18n } from "@/contexts/I18nContext";

const MOOD_STORAGE_KEY = "twl_user_mood";

export type Mood = 
  | "energized" 
  | "stressed" 
  | "tired" 
  | "anxious" 
  | "grateful" 
  | "focused" 
  | "overwhelmed" 
  | "peaceful";

interface MoodOption {
  value: Mood;
  labelKey: string;
  icon: React.ElementType;
  gradient: string;
  color: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  {
    value: "energized",
    labelKey: "home.mood.energized",
    icon: Zap,
    gradient: "from-yellow-400 to-orange-500",
    color: "text-yellow-600 dark:text-yellow-400"
  },
  {
    value: "stressed",
    labelKey: "home.mood.stressed",
    icon: Cloud,
    gradient: "from-red-400 to-orange-500",
    color: "text-red-600 dark:text-red-400"
  },
  {
    value: "tired",
    labelKey: "home.mood.tired",
    icon: Battery,
    gradient: "from-blue-400 to-cyan-500",
    color: "text-blue-600 dark:text-blue-400"
  },
  {
    value: "anxious",
    labelKey: "home.mood.anxious",
    icon: Frown,
    gradient: "from-purple-400 to-pink-500",
    color: "text-purple-600 dark:text-purple-400"
  },
  {
    value: "grateful",
    labelKey: "home.mood.grateful",
    icon: Heart,
    gradient: "from-pink-400 to-rose-500",
    color: "text-pink-600 dark:text-pink-400"
  },
  {
    value: "focused",
    labelKey: "home.mood.focused",
    icon: Brain,
    gradient: "from-indigo-400 to-blue-500",
    color: "text-indigo-600 dark:text-indigo-400"
  },
  {
    value: "overwhelmed",
    labelKey: "home.mood.overwhelmed",
    icon: Cloud,
    gradient: "from-gray-400 to-slate-500",
    color: "text-gray-600 dark:text-gray-400"
  },
  {
    value: "peaceful",
    labelKey: "home.mood.peaceful",
    icon: Sparkles,
    gradient: "from-green-400 to-emerald-500",
    color: "text-green-600 dark:text-green-400"
  }
];

interface MoodSelectorProps {
  selectedMood: Mood | null;
  onMoodChange: (mood: Mood) => void;
}

export function MoodSelector({ selectedMood, onMoodChange }: MoodSelectorProps) {
  const { user } = useUniversalAuth();
  const { t } = useI18n();

  // Load mood from Supabase on mount
  useEffect(() => {
    const loadMood = async () => {
      if (user?.id) {
        // Try to load from Supabase first
        const latestMood = await moodService.getLatestMood(user.id);
        if (latestMood && !selectedMood) {
          onMoodChange(latestMood as Mood);
          localStorage.setItem(MOOD_STORAGE_KEY, latestMood);
          return;
        }
      }
      
      // Fallback to localStorage if user is not logged in or no Supabase mood
      if (!selectedMood) {
        const savedMood = localStorage.getItem(MOOD_STORAGE_KEY);
        if (savedMood) {
          onMoodChange(savedMood as Mood);
        }
      }
    };

    loadMood();
  }, [user?.id]);

  // Save mood to both Supabase and localStorage when it changes
  const handleMoodChange = async (mood: Mood) => {
    // Save to localStorage immediately for offline support
    localStorage.setItem(MOOD_STORAGE_KEY, mood);
    onMoodChange(mood);

    // Save to Supabase if user is logged in
    if (user?.id) {
      await moodService.logMood(user.id, mood);
    }
  };

  const selectedMoodOption = MOOD_OPTIONS.find(m => m.value === selectedMood);
  const DefaultIcon = Smile;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "gap-2 px-3 py-2 h-auto rounded-xl border-2 border-transparent hover:border-primary/20 dark:hover:border-primary/30 transition-all hover:scale-105 hover:shadow-md",
            selectedMood && "border-primary/30 dark:border-primary/40 bg-primary/5 dark:bg-primary/10"
          )}
        >
          {selectedMoodOption ? (
            <>
              <div className={cn("p-1.5 rounded-lg bg-gradient-to-br", selectedMoodOption.gradient)}>
                {(() => {
                  const Icon = selectedMoodOption.icon;
                  return <Icon className="h-4 w-4 text-white" />;
                })()}
              </div>
              <span className={cn("text-sm font-semibold", selectedMoodOption.color)}>
                {t(selectedMoodOption.labelKey)}
              </span>
            </>
          ) : (
            <>
              <div className="p-1.5 rounded-lg bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700">
                <DefaultIcon className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">
                {t('home.mood.setMood')}
              </span>
            </>
          )}
          <ChevronDown className="h-3.5 w-3.5 opacity-50" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-56">
        <div className="p-2">
          <p className="text-xs font-medium text-muted-foreground mb-2 px-2">
            {t('home.mood.question')}
          </p>
          <div className="space-y-1">
            {MOOD_OPTIONS.map((mood) => {
              const Icon = mood.icon;
              const isSelected = selectedMood === mood.value;
              
              return (
                <DropdownMenuItem
                  key={mood.value}
                  onClick={() => handleMoodChange(mood.value)}
                  className={cn(
                    "flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all",
                    isSelected && "bg-primary/10 dark:bg-primary/20"
                  )}
                >
                  <div className={cn("p-2 rounded-lg bg-gradient-to-br", mood.gradient)}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <span className={cn(
                    "text-sm font-medium flex-1",
                    isSelected ? mood.color : "text-foreground"
                  )}>
                    {t(mood.labelKey)}
                  </span>
                  {isSelected && (
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  )}
                </DropdownMenuItem>
              );
            })}
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
