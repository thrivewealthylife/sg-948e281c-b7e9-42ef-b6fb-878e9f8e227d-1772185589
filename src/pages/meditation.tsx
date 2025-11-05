
import { useState } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { ContentCollection, Collection } from "@/components/ContentCollection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, 
  Heart, 
  Star, 
  Sparkles, 
  Zap,
  Moon,
  Sun,
  Cloud,
  ArrowLeft,
  Play,
  Pause,
  Volume2
} from "lucide-react";

export default function MeditationPage() {
  const router = useRouter();
  const { collection, duration } = router.query;
  const [isPlaying, setIsPlaying] = useState(false);

  const meditationCollections: Collection[] = [
    {
      id: "love",
      title: "Love & Compassion",
      description: "Open your heart to unconditional love and deep compassion for yourself and others",
      icon: "❤️",
      itemCount: 12,
      duration: "5-20 min",
      category: "Meditation",
      color: "from-rose-400 to-pink-500",
      href: "/meditation?collection=love"
    },
    {
      id: "success",
      title: "Success & Abundance",
      description: "Align your energy with prosperity, achievement, and limitless possibilities",
      icon: "💰",
      itemCount: 15,
      duration: "10-30 min",
      category: "Meditation",
      color: "from-amber-400 to-yellow-500",
      href: "/meditation?collection=success"
    },
    {
      id: "happiness",
      title: "Joy & Happiness",
      description: "Cultivate inner peace, gratitude, and lasting happiness from within",
      icon: "😊",
      itemCount: 10,
      duration: "5-15 min",
      category: "Meditation",
      color: "from-cyan-400 to-blue-500",
      href: "/meditation?collection=happiness"
    },
    {
      id: "healing",
      title: "Healing & Wellness",
      description: "Restore balance, release tension, and promote holistic well-being",
      icon: "🌿",
      itemCount: 14,
      duration: "15-25 min",
      category: "Meditation",
      color: "from-green-400 to-emerald-500",
      href: "/meditation?collection=healing"
    },
    {
      id: "confidence",
      title: "Confidence & Power",
      description: "Step into your authentic power and unshakeable self-belief",
      icon: "⚡",
      itemCount: 11,
      duration: "10-20 min",
      category: "Meditation",
      color: "from-orange-400 to-red-500",
      href: "/meditation?collection=confidence"
    },
    {
      id: "peace",
      title: "Inner Peace",
      description: "Find stillness, calm your mind, and connect with your center",
      icon: "☮️",
      itemCount: 13,
      duration: "10-30 min",
      category: "Meditation",
      color: "from-indigo-400 to-purple-500",
      href: "/meditation?collection=peace"
    }
  ];

  const selectedCollection = collection 
    ? meditationCollections.find(c => c.id === collection)
    : null;

  if (selectedCollection) {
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
              onClick={() => router.push("/meditation")}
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
                      Guided Meditation Session
                    </h2>
                    <p className="text-muted-foreground">
                      {duration ? `${duration} minute session` : "Full experience"}
                    </p>
                  </div>
                  <Badge variant="outline" className="gap-2">
                    <Volume2 className="w-4 h-4" />
                    Audio Guided
                  </Badge>
                </div>

                <div className="bg-muted/50 rounded-2xl p-8 space-y-6">
                  <div className="flex items-center justify-center">
                    <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${selectedCollection.color} flex items-center justify-center shadow-2xl animate-pulse`}>
                      <div className="text-6xl">{selectedCollection.icon}</div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-center gap-4">
                      <Button
                        size="lg"
                        className="w-24 h-24 rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-2xl"
                        onClick={() => setIsPlaying(!isPlaying)}
                      >
                        {isPlaying ? (
                          <Pause className="w-10 h-10" />
                        ) : (
                          <Play className="w-10 h-10" />
                        )}
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>0:00</span>
                        <span>{duration ? `${duration}:00` : "20:00"}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full bg-gradient-to-r ${selectedCollection.color} transition-all`}
                          style={{ width: isPlaying ? "30%" : "0%" }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">12</p>
                      <p className="text-xs text-muted-foreground">Total Sessions</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">4.8</p>
                      <p className="text-xs text-muted-foreground">Rating</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">1.2k</p>
                      <p className="text-xs text-muted-foreground">Listeners</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <h3 className="font-bold text-foreground">What You'll Experience</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Deep relaxation and stress release</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Enhanced focus and mental clarity</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Connection with your inner wisdom</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Alignment with your highest potential</span>
                    </li>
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
        <div className="h-[40vh] bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30"></div>
          <div className="relative text-center text-white z-10 space-y-4 px-6">
            <Brain className="w-20 h-20 mx-auto mb-4" />
            <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm">
              Meditation Library
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold">
              Guided Meditations
            </h1>
            <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
              Transform your mind, elevate your consciousness, and connect with your inner wisdom
            </p>
          </div>
        </div>

        <div className="container mx-auto p-6 -mt-20 relative z-10">
          <ContentCollection
            collections={meditationCollections}
            title="Choose Your Journey"
            description="Select a meditation collection that resonates with your current intention"
          />
        </div>
      </div>
    </AppLayout>
  );
}
