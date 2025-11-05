
import { useState } from "react";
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

export default function AffirmationsPage() {
  const router = useRouter();
  const { collection } = router.query;
  const [isPlaying, setIsPlaying] = useState(false);

  const affirmationCollections: Collection[] = [
    {
      id: "love",
      title: "Love & Relationships",
      description: "Attract healthy, loving relationships and deepen your capacity for unconditional love",
      icon: "💕",
      itemCount: 25,
      duration: "3-5 min",
      category: "Affirmations",
      color: "from-rose-400 to-pink-500",
      href: "/affirmations?collection=love"
    },
    {
      id: "success",
      title: "Success & Achievement",
      description: "Reprogram your mind for success, abundance, and achieving your biggest goals",
      icon: "🏆",
      itemCount: 30,
      duration: "5-7 min",
      category: "Affirmations",
      color: "from-amber-400 to-orange-500",
      href: "/affirmations?collection=success"
    },
    {
      id: "happiness",
      title: "Joy & Happiness",
      description: "Cultivate lasting happiness, positivity, and an optimistic mindset",
      icon: "😊",
      itemCount: 20,
      duration: "3-5 min",
      category: "Affirmations",
      color: "from-yellow-400 to-amber-500",
      href: "/affirmations?collection=happiness"
    },
    {
      id: "abundance",
      title: "Wealth & Abundance",
      description: "Open yourself to financial prosperity and limitless abundance in all areas",
      icon: "💰",
      itemCount: 28,
      duration: "5-8 min",
      category: "Affirmations",
      color: "from-green-400 to-emerald-500",
      href: "/affirmations?collection=abundance"
    },
    {
      id: "confidence",
      title: "Confidence & Self-Worth",
      description: "Build unshakeable self-confidence and recognize your inherent worth",
      icon: "⚡",
      itemCount: 22,
      duration: "4-6 min",
      category: "Affirmations",
      color: "from-orange-400 to-red-500",
      href: "/affirmations?collection=confidence"
    },
    {
      id: "health",
      title: "Health & Vitality",
      description: "Affirm your body's natural ability to heal, thrive, and radiate wellness",
      icon: "🌿",
      itemCount: 18,
      duration: "3-5 min",
      category: "Affirmations",
      color: "from-teal-400 to-cyan-500",
      href: "/affirmations?collection=health"
    }
  ];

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
