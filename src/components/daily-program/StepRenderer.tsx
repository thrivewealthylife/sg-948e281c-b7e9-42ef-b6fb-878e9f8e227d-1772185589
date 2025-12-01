
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Brain, Sparkles, Heart, Clock, MessageCircle } from "lucide-react";
import type { PipelineStep } from "@/services/pipelineFlowService";
import { ImmersiveMediaPlayer } from "@/components/ImmersiveMediaPlayer";

interface StepRendererProps {
  step: PipelineStep;
  userInput: string;
  onInputChange: (value: string) => void;
  aiResponse?: string;
}

export function StepRenderer({ step, userInput, onInputChange, aiResponse }: StepRendererProps) {
  switch (step.type) {
    case "meditation":
      return (
        <div className="space-y-6">
          <div className="aspect-video bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 rounded-lg flex items-center justify-center">
            <div className="text-center space-y-4">
              <Brain className="h-16 w-16 text-white mx-auto" />
              <h3 className="text-2xl font-semibold text-white">{step.content?.title || "Meditation"}</h3>
              <p className="text-white/80 max-w-md px-4">{step.content?.description}</p>
              {step.content?.audio_url && (
                <ImmersiveMediaPlayer
                  src={step.content.audio_url}
                  type="audio"
                  title={step.content.title}
                />
              )}
            </div>
          </div>
        </div>
      );

    case "affirmation":
      return (
        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/20 dark:to-purple-950/20 border-2">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <Sparkles className="h-12 w-12 text-pink-600 mx-auto" />
                <h3 className="text-2xl font-bold">{step.content?.text}</h3>
                <p className="text-muted-foreground">Repeat this affirmation 3 times with intention</p>
              </div>
            </CardContent>
          </Card>
        </div>
      );

    case "visualization":
      return (
        <div className="space-y-6">
          <div className="prose dark:prose-invert max-w-none">
            <p className="text-lg leading-relaxed">{step.content?.script}</p>
          </div>
          {step.content?.image_url && (
            <img 
              src={step.content.image_url} 
              alt="Visualization guide"
              className="rounded-lg w-full"
            />
          )}
        </div>
      );

    case "reflection":
    case "journaling":
      return (
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">{step.content?.prompt}</h3>
            <Textarea
              value={userInput}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Write your thoughts here..."
              className="min-h-[200px]"
            />
          </div>
        </div>
      );

    case "ai_insight":
      return (
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              {step.content?.question || "Share your thoughts"}
            </h3>
            <Textarea
              value={userInput}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Type your response..."
              className="min-h-[150px]"
            />
          </div>

          {aiResponse && (
            <Card className="bg-purple-50 dark:bg-purple-950/20">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <Brain className="h-5 w-5 text-purple-600 mt-1" />
                  <div className="space-y-2">
                    <p className="font-semibold text-purple-900 dark:text-purple-100">AI Insight</p>
                    <p className="text-sm leading-relaxed">{aiResponse}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      );

    case "breathing":
      return (
        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20">
            <CardContent className="pt-6">
              <div className="text-center space-y-6">
                <Heart className="h-16 w-16 text-blue-600 mx-auto animate-pulse" />
                <h3 className="text-2xl font-semibold">{step.content?.technique}</h3>
                <p className="text-lg">{step.content?.instructions}</p>
                <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{step.content?.duration || step.duration} minutes</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      );

    default:
      return (
        <div className="prose dark:prose-invert max-w-none">
          <p>{step.instructions}</p>
        </div>
      );
  }
}
