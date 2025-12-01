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
    daily_routine: "from-amber-500/10 via-orange-500/5 to-yellow-500/10",
    transformation: "from-purple-500/10 via-violet-500/5 to-indigo-500/10",
    quick_reset: "from-sky-500/10 via-blue-500/5 to-cyan-500/10",
    meditation: "from-green-500/10 via-emerald-500/5 to-teal-500/10",
  };

  return (
    <Card
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border-2 border-transparent bg-gradient-to-br shadow-lg transition-all duration-300 hover:scale-[1.03] hover:shadow-2xl hover:shadow-purple-500/20 dark:shadow-black/50",
        cardGradient[pipeline.type]
      )}
    >
      <CardHeader className="flex-1 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-foreground/10 text-foreground">
            {icon}
          </div>
          <span className="text-xs font-semibold text-muted-foreground">
            {pipeline.estimated_duration_minutes} min
          </span>
        </div>
        <div>
          <CardTitle className="text-lg font-bold">{pipeline.name}</CardTitle>
          <CardDescription className="mt-1 text-sm">
            {pipeline.description}
          </CardDescription>
        </div>
      </CardHeader>
      <CardFooter className="mt-auto flex flex-col items-start gap-4 p-4">
        {pipeline.tags && pipeline.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {pipeline.tags.map((tag: string, idx: number) => (
              <Badge
                key={idx}
                variant="secondary"
                className="text-xs font-medium"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}
        <Button
          onClick={onStart}
          className="w-full bg-foreground font-semibold text-background shadow-md transition-all hover:bg-foreground/80"
        >
          <Play className="mr-2 h-4 w-4" />
          Start Practice
        </Button>
      </CardFooter>
    </Card>
  );
}
