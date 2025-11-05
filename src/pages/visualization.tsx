
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { 
  Eye, 
  Play,
  Pause,
  Volume2,
  Heart,
  Image as ImageIcon,
  Sparkles,
  Upload,
  Clock,
  ArrowLeft
} from "lucide-react";
import { useRouter } from "next/router";

interface VisualizationSession {
  id: string;
  title: string;
  duration: string;
  description: string;
  image: string;
  category: string;
  gradient: string;
}

export default function VisualizationPage() {
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState([70]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedSession, setSelectedSession] = useState<VisualizationSession | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("visualizationFavorites");
    if (saved) setFavorites(JSON.parse(saved));
  }, []);

  const sessions: VisualizationSession[] = [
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

  const startSession = (session: VisualizationSession) => {
    setSelectedSession(session);
    setIsPlaying(true);
  };

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        {/* Back button */}
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-muted"
          onClick={() => router.back()}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Visualization Sessions</h1>
            <p className="text-muted-foreground mt-1">Immerse yourself in guided visual journeys</p>
          </div>
          <Button variant="outline" className="gap-2">
            <Upload className="w-4 h-4" />
            Upload Images
          </Button>
        </div>

        {selectedSession && (
          <Card className="bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-6 md:p-8 relative">
              <div className="grid md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Badge className="bg-white/20 hover:bg-white/30">Now Playing</Badge>
                    <h3 className="text-2xl font-bold">{selectedSession.title}</h3>
                    <p className="text-white/80 flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      {selectedSession.duration} session
                    </p>
                  </div>
                  
                  <div className="space-y-3">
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
                          Resume Session
                        </>
                      )}
                    </Button>

                    <div className="space-y-2 bg-white/10 backdrop-blur-xl rounded-xl p-4">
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
                  </div>
                </div>

                <div className="aspect-video rounded-xl overflow-hidden bg-white/10 backdrop-blur-xl flex items-center justify-center ring-2 ring-white/20">
                  <div className="text-center space-y-3">
                    <Sparkles className="w-16 h-16 text-white/50 mx-auto animate-pulse" />
                    <p className="text-sm text-white/60">Visual Journey in Progress</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground">Available Sessions</h3>
            <Button variant="outline" size="sm" className="gap-2">
              <Heart className="w-4 h-4" />
              Favorites ({favorites.length})
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {sessions.map((session) => (
              <Card key={session.id} className="group hover:shadow-xl transition-all overflow-hidden">
                <div className="aspect-video relative overflow-hidden">
                  <img
                    src={session.image}
                    alt={session.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute top-3 right-3 flex gap-2">
                    <Button
                      size="icon"
                      className="bg-white/90 hover:bg-white shadow-lg h-8 w-8"
                      onClick={() => toggleFavorite(session.id)}
                    >
                      <Heart
                        className={`w-4 h-4 transition-all ${
                          favorites.includes(session.id)
                            ? "fill-rose-500 text-rose-500"
                            : "text-slate-600"
                        }`}
                      />
                    </Button>
                  </div>
                  <div className="absolute bottom-3 left-3">
                    <div className={`px-2.5 py-1 rounded-full bg-gradient-to-r ${session.gradient} text-white text-xs font-medium shadow-lg`}>
                      {session.category}
                    </div>
                  </div>
                </div>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-semibold text-foreground">
                      {session.title}
                    </h4>
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {session.duration}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {session.description}
                  </p>
                  <Button 
                    onClick={() => startSession(session)}
                    className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Journey
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Card className="border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
          <CardContent className="p-6 space-y-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground">Visualization Pro Tip</h4>
                <p className="text-sm text-muted-foreground">
                  For maximum impact, practice visualization daily in a quiet space. Engage all your senses and feel the emotions as if your desires are already manifest. The more vivid and emotionally charged your visualizations, the more powerful they become.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
