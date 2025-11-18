
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sparkles, ListChecks, NotebookPen, ChevronRight, MessageSquare, Sprout, BookOpen, Wind, Stars } from "lucide-react";

export interface ChatToolbarProps {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
  className?: string;
}

export function ChatToolbar({ onSelect, disabled = false, className = "" }: ChatToolbarProps) {
  const actions: { id: string; label: string; icon: JSX.Element; prompt: string }[] = [
    { id: "sum", label: "Summarize", icon: <Sparkles className="w-4 h-4" />, prompt: "Summarize what we discussed." },
    { id: "next", label: "Next step", icon: <ChevronRight className="w-4 h-4" />, prompt: "What’s my next step?" },
    { id: "opts", label: "3 options", icon: <ListChecks className="w-4 h-4" />, prompt: "Give me 3 options to proceed." },
    { id: "plan", label: "7‑day plan", icon: <NotebookPen className="w-4 h-4" />, prompt: "Create a simple 7‑day plan for me." },
    { id: "viz", label: "Visualization", icon: <Stars className="w-4 h-4" />, prompt: "Lead me through a short visualization now." },
    { id: "med", label: "Guided meditation", icon: <Sprout className="w-4 h-4" />, prompt: "Guide me through a calming 5‑minute meditation." },
    { id: "aff", label: "Affirmation", icon: <BookOpen className="w-4 h-4" />, prompt: "Share a powerful affirmation and how to use it right now." },
    { id: "journ", label: "Journal prompt", icon: <MessageSquare className="w-4 h-4" />, prompt: "Give me a reflective journal prompt for today." },
    { id: "breath", label: "2‑min breath", icon: <Wind className="w-4 h-4" />, prompt: "Lead a 2‑minute breathing exercise now." }
  ];

  return (
    <div className={`w-full rounded-xl border border-emerald-500/15 bg-muted/40 p-2 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {actions.map(a => (
          <Button
            key={a.id}
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={disabled}
            onClick={() => onSelect(a.prompt)}
          >
            {a.icon}
            {a.label}
          </Button>
        ))}
      </div>
      <Separator className="mt-2 hidden" />
    </div>
  );
}
  