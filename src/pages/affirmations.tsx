import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { ContentCollection, Collection } from "@/components/ContentCollection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  Star,
  Heart,
  Zap
} from "lucide-react";
import {
  affirmationLibraryService,
  AffirmationItem
} from "@/services/contentLibraryService";

export default function AffirmationsPage() {
  const router = useRouter();
  const { collection } = router.query;
  const [isPlaying, setIsPlaying] = useState(false);
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAffirmations();
  }, []);

  const loadAffirmations = async () => {
    try {
      setIsLoading(true);
      const data = await affirmationLibraryService.getAll();
      setAffirmations(data);
    } catch (error) {
      console.error("Error loading affirmations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Group affirmations by category for collections
  const affirmationCollections: Collection[] = Array.from(
    new Set(affirmations.map(a => a.category))
  ).map(category => {
    const categoryItems = affirmations.filter(a => a.category === category);
    const icons: Record<string, string> = {
      love: "💕",
      success: "🏆",
      happiness: "😊",
      abundance: "💰",
      confidence: "⚡",
      health: "🌿"
    };
    const colors: Record<string, string> = {
      love: "from-rose-400 to-pink-500",
      success: "from-amber-400 to-orange-500",
      happiness: "from-yellow-400 to-amber-500",
      abundance: "from-green-400 to-emerald-500",
      confidence: "from-orange-400 to-red-500",
      health: "from-teal-400 to-cyan-500"
    };
    
    return {
      id: category.toLowerCase(),
      title: category.charAt(0).toUpperCase() + category.slice(1),
      description: categoryItems[0]?.content?.substring(0, 100) || "Powerful affirmations",
      icon: icons[category.toLowerCase()] || "✨",
      itemCount: categoryItems.length,
      duration: "3-5 min",
      category: "Affirmations",
      color: colors[category.toLowerCase()] || "from-amber-400 to-orange-500",
      href: `/affirmations?collection=${category.toLowerCase()}`
    };
  });

  const selectedCollection = collection 
    ? affirmationCollections.find(c => c.id === collection)
    : null;

  if (selectedCollection) {
    const sampleAffirmations = [
      "I am worthy of all the abundance life has to offer",
      "Every day, in every way, I am becoming better and better",
      "I attract success and prosperity with ease and grace",
      "My potential is limitless, and I choose to expand it daily",
      "I am the creator of my reality and I choose to create magnificently"
    ];

    return (
      <AppLayout>
        <div className="min-h-screen">
          <div 
            className={`h-[40vh] bg-gradient-to-br ${selectedCollection.color} relative flex items-center justify-center`}
          >
            <div className="absolute inset-0 bg-black/20"></div>
            <div className="relative text-center text-white z-10 space-y-4 px-6">
              <div className="text-8xl mb-4">{selectedCollection.icon}</div>
              <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm">
                {selectedCollection.category}
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold">{selectedCollection.title}</h1>
              <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
                {selectedCollection.description}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-6 left-6 text-white hover:bg-white/20"
              onClick={() => router.push("/affirmations")}
            >
              <ArrowLeft className="w-6 h-6" />
            </Button>
          </div>

          <div className="container mx-auto max-w-4xl p-6 space-y-8">
            <Card className="border-2 shadow-xl">
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">
                      Affirmation Practice
                    </h2>
                    <p className="text-muted-foreground">
                      {selectedCollection.itemCount} powerful affirmations to transform your beliefs
                    </p>
                  </div>
                  <Badge variant="outline" className="gap-2">
                    <Volume2 className="w-4 h-4" />
                    Audio & Visual
                  </Badge>
                </div>

                <div className="bg-muted/50 rounded-2xl p-8 space-y-6">
                  <div className="flex items-center justify-center">
                    <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${selectedCollection.color} flex items-center justify-center shadow-2xl`}>
                      <div className="text-6xl animate-pulse">{selectedCollection.icon}</div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="p-6 bg-background rounded-xl border-2 border-border">
                      <p className="text-lg font-medium text-foreground text-center leading-relaxed">
                        "I am worthy of all the abundance life has to offer"
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-4">
                      <Button
                        size="lg"
                        className="w-20 h-20 rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-2xl"
                        onClick={() => setIsPlaying(!isPlaying)}
                      >
                        {isPlaying ? (
                          <Pause className="w-8 h-8" />
                        ) : (
                          <Play className="w-8 h-8" />
                        )}
                      </Button>
                    </div>

                    <div className="flex items-center justify-center gap-3">
                      <Button variant="outline" size="sm">
                        Previous
                      </Button>
                      <span className="text-sm text-muted-foreground">1 / {selectedCollection.itemCount}</span>
                      <Button variant="outline" size="sm">
                        Next
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">{selectedCollection.itemCount}</p>
                      <p className="text-xs text-muted-foreground">Affirmations</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">4.9</p>
                      <p className="text-xs text-muted-foreground">Rating</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">2.5k</p>
                      <p className="text-xs text-muted-foreground">Users</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <h3 className="font-bold text-foreground">Sample Affirmations in this Collection</h3>
                  <ul className="space-y-3">
                    {sampleAffirmations.map((affirmation, index) => (
                      <li key={index} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                        <Star className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-foreground">{affirmation}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen">
        <div className="h-[40vh] bg-gradient-to-br from-amber-500 via-orange-500 to-pink-500 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="relative text-center text-white z-10 space-y-4 px-6">
            <Sparkles className="w-20 h-20 mx-auto mb-4" />
            <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm">
              Affirmation Library
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold">
              Daily Affirmations
            </h1>
            <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
              Reprogram your subconscious mind with powerful positive statements
            </p>
          </div>
        </div>

        <div className="container mx-auto p-6 -mt-20 relative z-10">
          <ContentCollection
            collections={affirmationCollections}
            title="Choose Your Focus"
            description="Select an affirmation collection that aligns with your current intentions"
          />
        </div>
      </div>
    </AppLayout>
  );
}
