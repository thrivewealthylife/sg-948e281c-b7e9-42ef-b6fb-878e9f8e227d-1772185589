
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Target, Play } from "lucide-react";
import type { Pipeline } from "@/services/pipelineFlowService";

interface PipelineCardProps {
  pipeline: Pipeline;
  onStart: () => void;
  icon: React.ReactNode;
}

export function PipelineCard({ pipeline, onStart, icon }: PipelineCardProps) {
  return (
    <Card className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-purple-500/50 flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="p-3 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-full group-hover:scale-110 transition-transform">
            {icon}
          </div>
          <Badge variant="secondary" className="text-xs">
            <Clock className="h-3 w-3 mr-1" />
            {pipeline.estimated_duration_minutes} min
          </Badge>
        </div>
        <CardTitle className="text-xl mt-4">{pipeline.name}</CardTitle>
        <CardDescription>{pipeline.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col flex-grow justify-between">
        <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Target className="h-4 w-4" />
                <span>{pipeline.steps.length} steps</span>
            </div>
            
            {pipeline.tags && pipeline.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                {pipeline.tags.slice(0, 3).map((tag, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                    {tag}
                    </Badge>
                ))}
                </div>
            )}
        </div>
        <Button 
            onClick={onStart} 
            className="w-full mt-4 group-hover:bg-gradient-to-r group-hover:from-purple-600 group-hover:to-pink-600"
        >
            <Play className="h-4 w-4 mr-2" />
            Start Program
        </Button>
      </CardContent>
    </Card>
  );
}
