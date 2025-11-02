
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  Eye, 
  Play,
  Pause,
  Volume2,
  Heart,
  Image as ImageIcon,
  Sparkles,
  Upload
} from "lucide-react";

export default function VisualizationPage() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState([70]);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("visualizationFavorites");
    if (saved) setFavorites(JSON.parse(saved));
  }, []);

  const sessions = [
    {
      id: "1",
      title: "Abundance Visualization",
      duration: "15 min",
      description: "Visualize your ideal wealthy life with guided imagery",
      image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
      category: "Wealth",
      gradient: "from-amber-400 to-orange-500"
    },
    {
      id: "2",
      title: "Perfect Health Vision",
      duration: "12 min",
      description: "See yourself in vibrant health and vitality",
      image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400",
      category: "Health",
      gradient: "from-green-400 to-emerald-500"
    },
    {
      id: "3",
      title: "Dream Life Journey",
      duration: "20 min",
      description: "Walk through your ideal day in vivid detail",
      image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
      category: "Purpose",
      gradient: "from-blue-400 to-cyan-500"
    },
    {
      id: "4",
      title: "Success Meditation",
      duration: "18 min",
      description: "Visualize achieving your biggest goals",
      image: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=400",
      category: "Success",
      gradient: "from-purple-400 to-pink-500"
    }
  ];

  const toggleFavorite = (id: string) => {
    const updated = favorites.includes(id)
      ? favorites.filter(f => f !== id)
      : [...favorites, id];
    setFavorites(updated);
    localStorage.setItem("visualizationFavorites", JSON.stringify(updated));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-violet-50 dark:from-slate-950 dark:via-purple-950 dark:to-slate-900">
      <Navigation 
        title="Visualization" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center shadow-lg">
          <Eye className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20">
              <Eye className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span className="text-sm font-medium text-purple-900 dark:text-purple-200">
                Visual Journey
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              See Your Dreams Come Alive
            </h2>
            <p className="text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Immerse yourself in guided visualization sessions with inspiring imagery and soundscapes
            </p>
          </div>

          <Card className="bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-8 relative">
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Badge variant="secondary" className="mb-2">Now Playing</Badge>
                    <h3 className="text-2xl font-bold">Abundance Visualization</h3>
                    <p className="text-white/80">15 minutes of guided prosperity imagery</p>
                  </div>
                  
                  <div className="space-y-4">
                    <Button
                      size="lg"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="w-full bg-white text-purple-600 hover:bg-white/90 shadow-xl"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-5 h-5 mr-2" />
                          Pause Session
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5 mr-2" />
                          Start Session
                        </>
                      )}
                    </Button>

                    <div className="space-y-2 bg-white/10 backdrop-blur-xl rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm flex items-center gap-2">
                          <Volume2 className="w-4 h-4" />
                          Background Music
                        </span>
                        <span className="text-sm font-medium">{volume[0]}%</span>
                      </div>
                      <Slider
                        value={volume}
                        onValueChange={setVolume}
                        max={100}
                        step={1}
                        className="cursor-pointer"
                      />
                    </div>

                    <Button variant="outline" className="w-full border-white text-white hover:bg-white/10">
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Your Images
                    </Button>
                  </div>
                </div>

                <div className="aspect-video rounded-xl overflow-hidden bg-white/10 backdrop-blur-xl flex items-center justify-center ring-2 ring-white/20">
                  <div className="text-center space-y-3">
                    <Sparkles className="w-16 h-16 text-white/50 mx-auto" />
                    <p className="text-sm text-white/60">Visual Journey Preview</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                Visual Journeys
              </h3>
              <Button variant="outline">
                <ImageIcon className="w-4 h-4 mr-2" />
                Create Custom
              </Button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {sessions.map((session) => (
                <Card key={session.id} className="group hover:shadow-xl transition-all bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm overflow-hidden">
                  <div className="aspect-video relative overflow-hidden">
                    <img
                      src={session.image}
                      alt={session.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                    <div className="absolute top-4 right-4 flex gap-2">
                      <Button
                        size="icon"
                        className="bg-white/90 hover:bg-white shadow-lg"
                        onClick={() => toggleFavorite(session.id)}
                      >
                        <Heart
                          className={`w-5 h-5 transition-all ${
                            favorites.includes(session.id)
                              ? "fill-rose-500 text-rose-500"
                              : "text-slate-600"
                          }`}
                        />
                      </Button>
                    </div>
                    <div className="absolute bottom-4 left-4">
                      <div className={`px-3 py-1 rounded-full bg-gradient-to-r ${session.gradient} text-white text-xs font-medium shadow-lg`}>
                        {session.category}
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xl font-semibold text-slate-900 dark:text-white">
                        {session.title}
                      </h4>
                      <span className="text-sm text-slate-500">{session.duration}</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {session.description}
                    </p>
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 shadow-lg">
                      <Play className="w-4 h-4 mr-2" />
                      Start Journey
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
