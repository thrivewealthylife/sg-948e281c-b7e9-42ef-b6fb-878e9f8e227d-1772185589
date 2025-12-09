import { Trash2, X, Settings, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CoachHeaderProps {
  title?: string;
  onClear?: () => void;
  onClose?: () => void;
  onSettings?: () => void;
  onHistory?: () => void;
}

export function CoachHeader({
  title = "AI Coach",
  onClear,
  onClose,
  onSettings,
  onHistory,
}: CoachHeaderProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <h1 className="text-lg font-semibold">{title}</h1>
      <div className="flex items-center gap-2">
        {onClear && (
          <Button variant="ghost" size="icon" onClick={onClear} title="Clear conversation">
            <Trash2 className="h-5 w-5" />
          </Button>
        )}
        {onHistory && (
          <Button variant="ghost" size="icon" onClick={onHistory} title="Chat history">
            <MessageSquare className="h-5 w-5" />
          </Button>
        )}
        {onSettings && (
          <Button variant="ghost" size="icon" onClick={onSettings} title="Coach settings">
            <Settings className="h-5 w-5" />
          </Button>
        )}
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} title="Close">
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  );
}
