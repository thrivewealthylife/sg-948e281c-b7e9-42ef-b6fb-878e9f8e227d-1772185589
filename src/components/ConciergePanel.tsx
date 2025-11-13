import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Play, Brain } from "lucide-react";
import { type MeditationItem } from "@/services/contentLibraryService";

export interface ConciergePanelProps {
  firstName: string;
  meditation: MeditationItem | null;
  onStartGuided: () => void;
  onPlayRecorded: () => void;
}

export function ConciergePanel({
  firstName,
  meditation,
  onStartGuided,
  onPlayRecorded
}: ConciergePanelProps) {
  const title = meditation?.title || meditation?.description || "Personalized Meditation";
  const duration = meditation?.duration || "10 min";
  const category = meditation?.category || "Meditation";
  const imageUrl = meditation?.image_url;
  
  // DEBUG: Log meditation data to verify image_url
  console.log("[ConciergePanel] Rendering with meditation:", {
    id: meditation?.id,
    title,
    has_image: !!imageUrl,
    image_url: imageUrl
  });

  return (
    <Card className="overflow-hidden border-2 bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10">
      <CardContent className="relative p-0">
        <div className="relative h-56 md:h-64">
          {/* Background: Use meditation image if available, otherwise brand gradient */}
          {imageUrl ? (
            <>
              {/* Actual meditation cover image */}
              <div 
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${imageUrl})` }}
              />
              {/* Overlay for text readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/0" />
            </>
          ) : (
            <>
              {/* Fallback: Brand gradient if no image */}
              <div className="absolute inset-0 bg-gradient-to-br from-brand-primary via-brand-primary/80 to-brand-secondary" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/0" />
            </>
          )}
          <div className="absolute inset-0 p-4 md:p-6 flex flex-col justify-end gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-white/90 text-gray-900 border-0 text-xs shadow">
                {category}
              </Badge>
              <Badge className="bg-white/90 text-gray-900 border-0 text-xs shadow">
                {duration.replace(/^Under\s+/i, "")}
              </Badge>
            </div>
            <h3 className="text-white text-xl md:text-2xl font-semibold drop-shadow">
              {title}
            </h3>
            <p className="text-white/90 text-sm">
              Hi {firstName}, this is your best-fit meditation for today.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="flex gap-3">
                <Button
                  onClick={onStartGuided}
                  className="flex-1 sm:flex-none bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-lg"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Start Guided
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={onPlayRecorded} 
                  className="flex-1 sm:flex-none backdrop-blur bg-white/85 text-gray-900 hover:text-white"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Play Recorded
                </Button>
              </div>
              <Link href="/meditation" className="w-full sm:w-auto sm:ml-auto flex justify-center">
                <Button 
                  variant="secondary" 
                  className="backdrop-blur bg-white/85 text-gray-900 hover:text-white border-2 border-white/50 w-full sm:w-auto"
                >
                  <Brain className="w-4 h-4 mr-2" />
                  See Library
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
