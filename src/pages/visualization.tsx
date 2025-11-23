import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Eye,
  Play,
  Pause,
  RotateCcw,
  Mountain,
  Sparkles,
  Heart,
  Star,
  ArrowLeft,
  Sun,
  Moon,
  Cloud,
  Zap
} from "lucide-react";
import { useRouter } from "next/router";
import {
  visualizationLibraryService,
  VisualizationItem
} from "@/services/contentLibraryService";
import { DEFAULT_CARD_GRID } from "@/lib/utils";

// Icon mapping utility
const iconMap: Record<string, any> = {
  Mountain,
  Heart,
  Star,
  Eye,
  Sparkles,
  Sun,
  Moon,
  Cloud,
  Zap
};

const getIconComponent = (iconName?: string) => {
  if (!iconName) return Eye;
  return iconMap[iconName] || Eye;
};

export default function VisualizationPage() {
  const router = useRouter();
  const categoryParamRaw = typeof router.query?.category === "string" ? router.query.category : undefined;
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedViz, setSelectedViz] = useState<VisualizationItem | null>(null);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadVisualizations();
  }, []);

  const loadVisualizations = async () => {
    try {
      setIsLoading(true);
      const data = await visualizationLibraryService.getAll();
      setVisualizations(data);
    } catch (error) {
      console.error("Error loading visualizations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVisualizationClick = (viz: VisualizationItem) => {
    setSelectedViz(viz);
    setIsPlaying(false);
  };

  const handleBack = () => {
    if (selectedViz) {
      setSelectedViz(null);
      setIsPlaying(false);
    } else {
      router.back();
    }
  };

  const selectedCategoryItems = categoryParamRaw
    ? visualizations.filter(
        (v) => (v.category || "").toLowerCase() === categoryParamRaw.toLowerCase()
      )
    : [];

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBack}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {selectedViz ? selectedViz.title : "Visualization Sessions"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {selectedViz ? selectedViz.description : "Immerse yourself in guided visual journeys"}
            </p>
          </div>
        </div>

        {selectedViz ? (
          <div className="space-y-6">
            {(() => {
              const SelectedIcon = getIconComponent(selectedViz.icon_name);
              return (
                <Card className={`shadow-2xl overflow-hidden bg-gradient-to-br ${selectedViz.color_gradient || "from-purple-400 to-indigo-500"}`}>
                  <CardContent className="p-0 h-full relative">
                    <div className="relative w-full h-[400px] flex items-center justify-center">
                      {selectedViz.video_url && (
                        <video
                          src={selectedViz.video_url || undefined}
                          className="absolute inset-0 w-full h-full object-cover"
                          autoPlay
                          loop
                          muted
                          playsInline
                        />
                      )}
                      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm"></div>
                      <div className="relative text-center text-white space-y-4 p-8">
                        <SelectedIcon className="w-20 h-20 mx-auto" />
                        <h3 className="text-3xl font-bold">{selectedViz.title}</h3>
                        <p className="text-lg text-white/90">{selectedViz.description}</p>
                        <Badge className="bg-white/20 text-white border-white/30">
                          {selectedViz.duration}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })()}

            <div className="flex justify-center gap-4">
              {!isPlaying ? (
                <Button
                  onClick={() => setIsPlaying(true)}
                  size="lg"
                  className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg gap-2"
                >
                  <Play className="w-5 h-5" />
                  Start Visualization
                </Button>
              ) : (
                <>
                  <Button
                    onClick={() => setIsPlaying(false)}
                    size="lg"
                    variant="outline"
                    className="gap-2"
                  >
                    <Pause className="w-5 h-5" />
                    Pause
                  </Button>
                  <Button
                    onClick={() => setIsPlaying(false)}
                    size="lg"
                    variant="outline"
                    className="gap-2"
                  >
                    <RotateCcw className="w-5 h-5" />
                    Restart
                  </Button>
                </>
              )}
            </div>

            {isPlaying && (
              <Card className="shadow-lg border-2 border-brand-primary/20">
                <CardContent className="p-8 space-y-4">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center mx-auto shadow-lg animate-pulse">
                      <Eye className="w-8 h-8 text-white" />
                    </div>
                    <h4 className="text-xl font-semibold text-foreground">Visualization in Progress</h4>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Close your eyes, relax, and let the guided visualization take you on a transformative journey...
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="shadow-lg bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-2 border-brand-primary/20">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-semibold text-foreground">Visualization Tips</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Find a quiet, comfortable space</li>
                      <li>• Close your eyes and breathe deeply</li>
                      <li>• Engage all your senses in the visualization</li>
                      <li>• Feel the emotions as if it's already real</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <>
            {categoryParamRaw ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                    {categoryParamRaw}
                  </h2>
                  <Button
                    variant="ghost"
                    onClick={() => router.push("/visualization")}
                    className="text-muted-foreground hover:text-foreground uppercase text-sm font-medium"
                  >
                    ALL CATEGORIES
                  </Button>
                </div>
                {isLoading ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((j) => (
                      <div key={j} className="aspect-square rounded-lg bg-muted/30 animate-pulse" />
                    ))}
                  </div>
                ) : selectedCategoryItems.length === 0 ? (
                  <Card className="border-2 border-dashed border-border">
                    <CardContent className="p-12 text-center">
                      <p className="text-muted-foreground">No visualizations found in this category.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className={DEFAULT_CARD_GRID}>
                    {selectedCategoryItems.map((viz) => (
                      <Card
                        key={viz.id}
                        className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 aspect-square"
                        onClick={() => handleVisualizationClick(viz)}
                      >
                        <CardContent className="p-0 h-full relative">
                          <div className="absolute inset-0 overflow-hidden">
                            {viz.image_url ? (
                              <img
                                src={viz.image_url || undefined}
                                alt={viz.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                            ) : (
                              <div className={`w-full h-full bg-gradient-to-br ${viz.color_gradient || "from-purple-400 to-indigo-500"} opacity-80`}>
                                <div className="w-full h-full flex items-center justify-center">
                                  {(() => {
                                    const Icon = getIconComponent(viz.icon_name);
                                    return <Icon className="w-16 h-16 text-white/30" />;
                                  })()}
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                          <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                            <Badge variant="outline" className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg">
                              {viz.category}
                            </Badge>
                            {viz.duration && (
                              <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg">
                                {viz.duration}
                              </Badge>
                            )}
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                            <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                              {viz.title}
                            </h3>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ) : isLoading ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground">Loading visualizations...</p>
                </CardContent>
              </Card>
            ) : visualizations.length === 0 ? (
              <Card className="border-2 border-dashed border-border">
                <CardContent className="p-12 text-center space-y-4">
                  <Eye className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                  <div className="space-y-2">
                    <h4 className="text-lg font-semibold text-foreground">No visualizations yet</h4>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Visualization content will appear here once added by the admin
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {visualizations.map((viz) => {
                  const IconComponent = getIconComponent(viz.icon_name);
                  return (
                    <Card 
                      key={viz.id} 
                      className="group hover:shadow-xl transition-all cursor-pointer"
                      onClick={() => handleVisualizationClick(viz)}
                    >
                      <CardContent className="p-0">
                        {viz.video_url ? (
                          <div className="h-32 relative overflow-hidden">
                            <video
                              src={viz.video_url || undefined}
                              className="w-full h-full object-cover"
                              muted
                              loop
                              playsInline
                              onMouseOver={e => (e.target as HTMLVideoElement).play()}
                              onMouseOut={e => (e.target as HTMLVideoElement).pause()}
                            />
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                              <IconComponent className="w-12 h-12 text-white/50" />
                            </div>
                          </div>
                        ) : (
                          <div className={`h-32 bg-gradient-to-br ${viz.color_gradient || "from-purple-400 to-indigo-500"} flex items-center justify-center relative overflow-hidden`}>
                            <div className="absolute inset-0 bg-black/20"></div>
                            <IconComponent className="w-12 h-12 text-white relative z-10" />
                          </div>
                        )}
                        <div className="p-5 space-y-3">
                          <div className="space-y-1">
                            <h3 className="font-semibold text-lg text-foreground">{viz.title}</h3>
                            <p className="text-sm text-muted-foreground">{viz.description}</p>
                          </div>
                          <div className="flex items-center justify-between">
                            <Badge variant="secondary">{viz.duration}</Badge>
                            <Badge variant="outline">{viz.category}</Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            <Card className="shadow-lg bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-2 border-brand-primary/20">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-start gap-3">
                  <Eye className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-semibold text-foreground">Benefits of Visualization</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Clarify your goals and desires</li>
                      <li>• Increase motivation and focus</li>
                      <li>• Reduce stress and anxiety</li>
                      <li>• Manifest your dreams into reality</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
