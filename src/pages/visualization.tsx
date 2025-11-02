
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  Eye, 
  Home,
  Play,
  Pause,
  Volume2,
  Heart,
  Image as ImageIcon,
  Sparkles
} from "lucide-react";

export default function VisualizationPage() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState([70]);
  const [favorites, setFavorites] = useState<string[]>([]);

  const sessions = [
    {
      id: "1",
      title: "Abundance Visualization",
      duration: "15 min",
      description: "Visualize your ideal wealthy life with guided imagery",
      image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
      category: "Wealth"
    },
    {
      id: "2",
      title: "Perfect Health Vision",
      duration: "12 min",
      description: "See yourself in vibrant health and vitality",
      image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400",
      category: "Health"
    },
    {
      id: "3",
      title: "Dream Life Journey",
      duration: "20 min",
      description: "Walk through your ideal day in vivid detail",
      image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
      category: "Purpose"
    },
    {
      id: "4",
      title: "Success Meditation",
      duration: "18 min",
      description: "Visualize achieving your biggest goals",
      image: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=400",
      category: "Success"
    }
  ];

  const toggleFavorite = (id: string) => {
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-violet-50 dark:from-slate-950 dark:via-purple-950 dark:to-slate-900">
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Eye className="w-6 h-6 text-purple-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Visualization</h1>
            </div>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20">
              <Eye className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-900 dark:text-purple-200">
                Visual Journey
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              See Your Dreams Come Alive
            </h2>
          </div>

          <Card className="bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-2xl">
            <CardContent className="p-8">
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold">Current Session</h3>
                    <p className="text-white/80">Abundance Visualization</p>
                  </div>
                  
                  <div className="space-y-4">
                    <Button
                      size="lg"
                      variant="secondary"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="w-full bg-white text-purple-600 hover:bg-white/90"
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

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm flex items-center gap-2">
                          <Volume2 className="w-4 h-4" />
                          Background Music
                        </span>
                        <span className="text-sm">{volume[0]}%</span>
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

                <div className="aspect-video rounded-xl overflow-hidden bg-white/10 backdrop-blur-xl flex items-center justify-center">
                  <Sparkles className="w-16 h-16 text-white/50" />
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
                Upload Images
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <Button
                      size="icon"
                      className="absolute top-4 right-4 bg-white/90 hover:bg-white"
                      onClick={() => toggleFavorite(session.id)}
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          favorites.includes(session.id)
                            ? "fill-rose-500 text-rose-500"
                            : "text-slate-600"
                        }`}
                      />
                    </Button>
                  </div>
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary">{session.category}</Badge>
                      <span className="text-sm text-slate-500">{session.duration}</span>
                    </div>
                    <h4 className="text-xl font-semibold text-slate-900 dark:text-white">
                      {session.title}
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {session.description}
                    </p>
                    <Button className="w-full bg-purple-600 hover:bg-purple-700">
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
