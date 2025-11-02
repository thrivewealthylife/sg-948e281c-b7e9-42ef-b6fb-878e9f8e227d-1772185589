
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  Sparkles, 
  Play, 
  Pause, 
  Heart, 
  Star, 
  Mic,
  Bell,
  Volume2,
  Plus
} from "lucide-react";

interface Affirmation {
  id: string;
  text: string;
  category: string;
}

export default function AffirmationsPage() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    const savedFavorites = localStorage.getItem("affirmationFavorites");
    if (savedFavorites) setFavorites(JSON.parse(savedFavorites));
  }, []);

  const affirmations = {
    wealth: [
      "I am a magnet for wealth and abundance",
      "Money flows to me easily and effortlessly",
      "I deserve to be financially free and prosperous",
      "Every day, my wealth grows exponentially",
      "I attract opportunities that create lasting prosperity"
    ],
    health: [
      "I am healthy, strong, and full of energy",
      "My body is a temple of wellness and vitality",
      "I make choices that honor my health",
      "Every cell in my body vibrates with energy",
      "I am grateful for my body's natural healing power"
    ],
    relationships: [
      "I attract loving and supportive relationships",
      "I communicate with clarity and compassion",
      "I am worthy of deep, meaningful connections",
      "Love flows freely to and from me",
      "I nurture relationships that uplift and inspire me"
    ],
    purpose: [
      "I am aligned with my life's purpose",
      "My unique gifts serve the world beautifully",
      "I take inspired action toward my dreams",
      "I trust the journey of becoming who I'm meant to be",
      "Every day, I grow closer to my highest potential"
    ]
  };

  const toggleFavorite = (affirmation: string) => {
    const updated = favorites.includes(affirmation) 
      ? favorites.filter(a => a !== affirmation)
      : [...favorites, affirmation];
    setFavorites(updated);
    localStorage.setItem("affirmationFavorites", JSON.stringify(updated));
  };

  const togglePlay = (affirmation: string) => {
    setPlaying(prev => prev === affirmation ? null : affirmation);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 dark:from-slate-950 dark:via-orange-950 dark:to-slate-900">
      <Navigation 
        title="Affirmations" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
          <Sparkles className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="text-sm font-medium text-amber-900 dark:text-amber-200">
                Daily Affirmations
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Transform Your Mindset
            </h2>
            <p className="text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Choose from curated affirmations or create your own personalized messages
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 hover:bg-amber-50 dark:hover:bg-amber-950/20 hover:border-amber-300">
              <Mic className="w-6 h-6 text-amber-600" />
              <span className="text-sm">Record</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 hover:bg-orange-50 dark:hover:bg-orange-950/20 hover:border-orange-300">
              <Bell className="w-6 h-6 text-orange-600" />
              <span className="text-sm">Schedule</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/20 hover:border-rose-300">
              <Heart className="w-6 h-6 text-rose-600" />
              <span className="text-sm">Favorites ({favorites.length})</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 hover:bg-violet-50 dark:hover:bg-violet-950/20 hover:border-violet-300">
              <Plus className="w-6 h-6 text-violet-600" />
              <span className="text-sm">Create New</span>
            </Button>
          </div>

          <Tabs defaultValue="wealth" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-white/50 dark:bg-slate-900/50">
              <TabsTrigger value="wealth">Wealth</TabsTrigger>
              <TabsTrigger value="health">Health</TabsTrigger>
              <TabsTrigger value="relationships">Love</TabsTrigger>
              <TabsTrigger value="purpose">Purpose</TabsTrigger>
            </TabsList>

            {Object.entries(affirmations).map(([category, items]) => (
              <TabsContent key={category} value={category} className="space-y-4 mt-6">
                {items.map((affirmation, index) => (
                  <Card key={index} className="group hover:shadow-xl transition-all duration-300 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-slate-200/50 dark:border-slate-700/50">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-3">
                          <p className="text-lg font-medium text-slate-900 dark:text-white leading-relaxed">
                            {affirmation}
                          </p>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs capitalize">
                              {category}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              <Star className="w-3 h-3 mr-1 text-amber-500" />
                              Popular
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => togglePlay(affirmation)}
                            className="hover:bg-amber-100 dark:hover:bg-amber-900/20 transition-colors"
                          >
                            {playing === affirmation ? (
                              <Pause className="w-5 h-5 text-amber-600" />
                            ) : (
                              <Play className="w-5 h-5 text-amber-600" />
                            )}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => toggleFavorite(affirmation)}
                            className="hover:bg-rose-100 dark:hover:bg-rose-900/20 transition-colors"
                          >
                            <Heart 
                              className={`w-5 h-5 transition-all ${favorites.includes(affirmation) ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} 
                            />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="hover:bg-blue-100 dark:hover:bg-blue-900/20 transition-colors"
                          >
                            <Volume2 className="w-5 h-5 text-blue-600" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
            ))}
          </Tabs>

          <Card className="border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/50 dark:to-orange-950/50">
            <CardHeader>
              <CardTitle className="text-amber-900 dark:text-amber-100 flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                Pro Tip
              </CardTitle>
            </CardHeader>
            <CardContent className="text-amber-800 dark:text-amber-200">
              <p>
                For best results, listen to your affirmations first thing in the morning and before bed. 
                Repeat them with feeling and visualize them as already true. Consistency is key to rewiring your mindset.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
