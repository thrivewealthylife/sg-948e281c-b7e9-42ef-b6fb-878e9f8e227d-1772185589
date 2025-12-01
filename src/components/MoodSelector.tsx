import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Smile, 
  Frown, 
  Zap, 
  Cloud, 
  Heart,
  Battery,
  Brain,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  label: string;
  icon: React.ElementType;
  gradient: string;
  color: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  {
    value: "energized",
    label: "Energized",
    icon: Zap,
    gradient: "from-yellow-400 to-orange-500",
    color: "text-yellow-600"
  },
  {
    value: "stressed",
    label: "Stressed",
    icon: Cloud,
    gradient: "from-red-400 to-orange-500",
    color: "text-red-600"
  },
  {
    value: "tired",
    label: "Tired",
    icon: Battery,
    gradient: "from-blue-400 to-cyan-500",
    color: "text-blue-600"
  },
  {
    value: "anxious",
    label: "Anxious",
    icon: Frown,
    gradient: "from-purple-400 to-pink-500",
    color: "text-purple-600"
  },
  {
    value: "grateful",
    label: "Grateful",
    icon: Heart,
    gradient: "from-pink-400 to-rose-500",
    color: "text-pink-600"
  },
  {
    value: "focused",
    label: "Focused",
    icon: Brain,
    gradient: "from-indigo-400 to-blue-500",
    color: "text-indigo-600"
  },
  {
    value: "overwhelmed",
    label: "Overwhelmed",
    icon: Cloud,
    gradient: "from-gray-400 to-slate-500",
    color: "text-gray-600"
  },
  {
    value: "peaceful",
    label: "Peaceful",
    icon: Sparkles,
    gradient: "from-green-400 to-emerald-500",
    color: "text-green-600"
  }
];

interface MoodSelectorProps {
  selectedMood: Mood | null;
  onMoodChange: (mood: Mood) => void;
}

export function MoodSelector({ selectedMood, onMoodChange }: MoodSelectorProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const selectedMoodOption = MOOD_OPTIONS.find(m => m.value === selectedMood);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">
          How are you feeling right now?
        </p>
        {selectedMood && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onMoodChange(selectedMood)}
            className="text-xs"
          >
            Change
          </Button>
        )}
      </div>

      {!selectedMood || isExpanded ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MOOD_OPTIONS.map((mood) => {
            const Icon = mood.icon;
            const isSelected = selectedMood === mood.value;
            
            return (
              <Button
                key={mood.value}
                variant="outline"
                onClick={() => {
                  onMoodChange(mood.value);
                  setIsExpanded(false);
                }}
                className={cn(
                  "h-auto flex-col gap-2 p-3 transition-all hover:scale-105",
                  isSelected && "border-2 border-primary shadow-lg"
                )}
              >
                <div className={cn(
                  "p-2 rounded-lg bg-gradient-to-br",
                  mood.gradient
                )}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <span className="text-xs font-medium">{mood.label}</span>
              </Button>
            );
          })}
        </div>
      ) : (
        <Card 
          className="p-3 cursor-pointer hover:shadow-md transition-all"
          onClick={() => setIsExpanded(true)}
        >
          <div className="flex items-center gap-3">
            <div className={cn(
              "p-2 rounded-lg bg-gradient-to-br",
              selectedMoodOption?.gradient
            )}>
              {selectedMoodOption && (
                (() => {
                  const Icon = selectedMoodOption.icon;
                  return <Icon className="h-5 w-5 text-white" />;
                })()
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">
                Feeling {selectedMoodOption?.label}
              </p>
              <p className="text-xs text-muted-foreground">
                Tap to update your mood
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
