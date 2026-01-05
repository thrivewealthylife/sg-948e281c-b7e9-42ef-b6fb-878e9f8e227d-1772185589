import { Button } from "@/components/ui/button";
import { Trash2, X, History, Wallet } from "lucide-react";

interface CoachHeaderProps {
  title: string;
  onClear: () => void;
  onCredits: () => void;
  onHistory: () => void;
  onClose: () => void;
}

export function CoachHeader({
  title,
  onClear,
  onCredits,
  onHistory,
  onClose,
}: CoachHeaderProps) {
  return (
    <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-brand-primary/5 to-brand-secondary/5">
      <h1 className="text-xl font-semibold text-brand-primary">{title}</h1>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={onClear}
          className="text-muted-foreground hover:text-foreground"
          title="Clear Chat"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onCredits}
          className="text-muted-foreground hover:text-foreground"
          title="AI Credits"
        >
          <Wallet className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onHistory}
          className="text-muted-foreground hover:text-foreground"
          title="History"
        >
          <History className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground"
          title="Close"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}