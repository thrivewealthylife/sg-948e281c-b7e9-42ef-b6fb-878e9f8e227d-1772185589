
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Sparkles, 
  Play, 
  Pause, 
  Heart, 
  Star, 
  Mic,
  Bell,
  Volume2,
  Plus,
  Search,
  Shuffle
} from "lucide-react";

interface Affirmation {
  id: string;
  text: string;
  category: string;
}

export default function AffirmationsPage() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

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
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Daily Affirmations</h1>
            <p className="text-muted-foreground mt-1">Transform your mindset with powerful positive statements</p>
          </div>
          <Button className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
            <Shuffle className="w-4 h-4 mr-2" />
            Random Affirmation
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search affirmations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon">
              <Mic className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon">
              <Bell className="w-4 h-4" />
            </Button>
            <Button variant="outline" className="gap-2">
              <Heart className="w-4 h-4" />
              <span className="hidden sm:inline">Favorites ({favorites.length})</span>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="wealth" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="wealth">Wealth</TabsTrigger>
            <TabsTrigger value="health">Health</TabsTrigger>
            <TabsTrigger value="relationships">Love</TabsTrigger>
            <TabsTrigger value="purpose">Purpose</TabsTrigger>
          </TabsList>

          {Object.entries(affirmations).map(([category, items]) => (
            <TabsContent key={category} value={category} className="space-y-4 mt-6">
              {items.map((affirmation, index) => (
                <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-border hover:border-brand-primary/30">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <p className="text-base font-medium text-foreground leading-relaxed">
                          {affirmation}
                        </p>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs capitalize">
                            {category}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => togglePlay(affirmation)}
                          className="hover:bg-brand-primary/10 transition-colors"
                        >
                          {playing === affirmation ? (
                            <Pause className="w-4 h-4 text-brand-primary" />
                          ) : (
                            <Play className="w-4 h-4 text-brand-primary" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => toggleFavorite(affirmation)}
                          className="hover:bg-rose-100 dark:hover:bg-rose-900/20 transition-colors"
                        >
                          <Heart 
                            className={`w-4 h-4 transition-all ${favorites.includes(affirmation) ? 'fill-rose-500 text-rose-500' : 'text-muted-foreground'}`} 
                          />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          ))}
        </Tabs>

        <Card className="border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-brand-primary">
              <Sparkles className="w-5 h-5" />
              Pro Tip
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            <p>
              For best results, listen to your affirmations first thing in the morning and before bed. 
              Repeat them with feeling and visualize them as already true. Consistency is key to rewiring your mindset.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
