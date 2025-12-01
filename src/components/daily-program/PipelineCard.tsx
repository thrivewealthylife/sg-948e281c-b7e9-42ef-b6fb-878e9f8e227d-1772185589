import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Target, Play } from "lucide-react";
import type { Pipeline } from "@/services/pipelineFlowService";
import { cn } from "@/lib/utils";

interface PipelineCardProps {
  pipeline: Pipeline;
  onStart: () => void;
  icon: React.ReactNode;
}

export function PipelineCard({ pipeline, onStart, icon }: PipelineCardProps) {
  const cardGradient = {
    daily_routine: "from-amber-500/8 via-orange-500/4 to-yellow-500/8",
    transformation: "from-purple-500/8 via-violet-500/4 to-indigo-500/8",
    quick_reset: "from-sky-500/8 via-blue-500/4 to-cyan-500/8",
    meditation: "from-green-500/8 via-emerald-500/4 to-teal-500/8",
  };

  return (
    <Card
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-border/40 bg-gradient-to-br shadow-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/10 dark:shadow-black/50",
        cardGradient[pipeline.type]
      )}
    >
      <CardHeader className="flex-1 space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground/10 text-foreground">
            {icon}
          </div>
          <span className="text-xs font-semibold text-muted-foreground">
            {pipeline.estimated_duration_minutes} min
          </span>
        </div>
        <div>
          <CardTitle className="text-base font-bold leading-tight">{pipeline.name}</CardTitle>
          <CardDescription className="mt-1 text-xs line-clamp-2">
            {pipeline.description}
          </CardDescription>
        </div>
      </CardHeader>
      <CardFooter className="mt-auto flex flex-col items-start gap-3 p-4 pt-0">
        {pipeline.tags && pipeline.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {pipeline.tags.slice(0, 3).map((tag: string, idx: number) => (
              <Badge
                key={idx}
                variant="secondary"
                className="text-xs font-medium px-2 py-0.5"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}
        <Button
          onClick={onStart}
          className="w-full bg-foreground font-semibold text-background shadow-sm transition-all hover:bg-foreground/90 hover:shadow-md"
          size="sm"
        >
          <Play className="mr-1.5 h-3.5 w-3.5" />
          Start Practice
        </Button>
      </CardFooter>
    </Card>
  );
}
