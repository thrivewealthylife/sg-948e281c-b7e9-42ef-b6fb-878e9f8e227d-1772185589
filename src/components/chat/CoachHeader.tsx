
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Clock, Trash2, Volume2, VolumeX, PanelsTopLeft, Sparkles } from "lucide-react";

export interface CoachHeaderProps {
  title?: string;
  statusText?: string;
  progressHint?: string;
  ttsEnabled?: boolean;
  onToggleAudio?: () => void;
  onHistory?: () => void;
  onClear?: () => void;
  onOpenPillars?: () => void;
  onOpenPractices?: () => void;
  className?: string;
}

export function CoachHeader({
  title = "TWL AI",
  statusText = "Ready",
  progressHint,
  ttsEnabled = false,
  onToggleAudio,
  onHistory,
  onClear,
  onOpenPillars,
  onOpenPractices,
  className = ""
}: CoachHeaderProps) {
  return (
    <div className={`px-3 py-2 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 shadow-lg ring-2 ring-emerald-400/30 flex items-center justify-center">
              <span className="text-[10px] font-semibold text-white">TWL</span>
            </div>
            <span className="pointer-events-none absolute inset-0 rounded-full ring-emerald-400/25 blur-sm" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold leading-none">{title}</h2>
              {progressHint && (
                <Badge variant="outline" className="h-5 text-[10px]">{progressHint}</Badge>
              )}
            </div>
            <div className="text-[11px] text-muted-foreground leading-tight">
              {statusText}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            title="History"
            aria-label="Open history"
            className="rounded-full h-8 w-8"
            onClick={onHistory}
          >
            <Clock className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Pillars"
            aria-label="Open pillars"
            className="rounded-full h-8 w-8"
            onClick={onOpenPillars}
          >
            <PanelsTopLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Practices"
            aria-label="Open practices"
            className="rounded-full h-8 w-8"
            onClick={onOpenPractices}
          >
            <Sparkles className="w-4 h-4" />
          </Button>
          <Separator orientation="vertical" className="h-6 mx-1" />
          <Button
            variant="ghost"
            size="icon"
            title={ttsEnabled ? "Disable Audio Mode" : "Enable Audio Mode"}
            aria-label="Toggle audio mode"
            className="rounded-full h-8 w-8"
            onClick={onToggleAudio}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Clear thread"
            aria-label="Clear thread"
            className="rounded-full h-8 w-8"
            onClick={onClear}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
  