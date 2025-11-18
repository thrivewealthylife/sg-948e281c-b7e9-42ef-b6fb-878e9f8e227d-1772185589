
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { pillarsService, type Pillar } from "@/services/pillarsService";
import { Moon, BookOpen, Stars, Heart, Wind } from "lucide-react";

export interface PillarPracticeStripsProps {
  onSelectPrompt: (prompt: string) => void;
  showPillars?: boolean;
  showPractices?: boolean;
  compact?: boolean;
  className?: string;
}

export function PillarPracticeStrips({
  onSelectPrompt,
  showPillars = true,
  showPractices = true,
  compact = true,
  className = ""
}: PillarPracticeStripsProps) {
  const [pillars, setPillars] = useState<Pillar[]>([]);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await pillarsService.getAllPillars();
        if (mounted) setPillars(data.slice(0, 6));
      } catch {
        if (mounted) setPillars([]);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const practiceOptions = [
    { id: "med", label: "Meditation", icon: <Moon className="w-3.5 h-3.5" />, prompt: "Guide me through a short calming meditation now." },
    { id: "aff", label: "Affirmation", icon: <BookOpen className="w-3.5 h-3.5" />, prompt: "Share a powerful affirmation and how to use it right now." },
    { id: "viz", label: "Visualization", icon: <Stars className="w-3.5 h-3.5" />, prompt: "Lead me through a short visualization right now." },
    { id: "grat", label: "Gratitude", icon: <Heart className="w-3.5 h-3.5" />, prompt: "Give me a 2-minute gratitude practice right now." },
    { id: "reset", label: "Quick reset", icon: <Wind className="w-3.5 h-3.5" />, prompt: "Guide a 2-minute quick reset to re-center me." }
  ];

  return (
    <div className={`w-full space-y-2 ${className}`}>
      {showPillars && (
        <div>
          <div className="text-[11px] text-muted-foreground mb-1 px-1">Pillars</div>
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2 pb-1">
              {pillars.length === 0 ? (
                <div className="text-xs text-muted-foreground px-2">No pillars yet</div>
              ) : pillars.map((p) => (
                <Card
                  key={p.id}
                  className="px-3 py-2 rounded-xl border-emerald-500/15 bg-muted/40 cursor-pointer hover:bg-muted transition-colors"
                  onClick={() => onSelectPrompt(`Work on ${p.name} pillar today. Suggest the best next step.`)}
                >
                  <div className="text-xs font-medium">{p.name}</div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {showPractices && (
        <div>
          <div className="text-[11px] text-muted-foreground mb-1 px-1">Practices</div>
          <div className="flex flex-wrap gap-2">
            {practiceOptions.map(opt => (
              <Button
                key={opt.id}
                type="button"
                size="sm"
                variant="outline"
                className={`h-8 rounded-xl gap-1.5 ${compact ? "px-3" : ""}`}
                onClick={() => onSelectPrompt(opt.prompt)}
              >
                {opt.icon}
                <span className="text-xs">{opt.label}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
  