
import { useState } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { ContentCollection, Collection } from "@/components/ContentCollection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  Heart, 
  ArrowLeft,
  Save,
  Star,
  Sparkles,
  Calendar
} from "lucide-react";

export default function GratitudePage() {
  const router = useRouter();
  const { collection } = router.query;
  const [gratitudeEntry, setGratitudeEntry] = useState("");

  const gratitudeCollections: Collection[] = [
    {
      id: "daily",
      title: "Daily Gratitude",
      description: "Start or end your day with appreciation for life's blessings",
      icon: "🌅",
      itemCount: 365,
      duration: "2-5 min",
      category: "Gratitude",
      color: "from-orange-400 to-amber-500",
      href: "/gratitude?collection=daily"
    },
    {
      id: "relationships",
      title: "Grateful for Relationships",
      description: "Appreciate the people who make your life meaningful",
      icon: "👥",
      itemCount: 50,
      duration: "3-5 min",
      category: "Gratitude",
      color: "from-pink-400 to-rose-500",
      href: "/gratitude?collection=relationships"
    },
    {
      id: "abundance",
      title: "Abundance & Prosperity",
      description: "Recognize and celebrate the wealth already in your life",
      icon: "💎",
      itemCount: 40,
      duration: "3-5 min",
      category: "Gratitude",
      color: "from-emerald-400 to-green-500",
      href: "/gratitude?collection=abundance"
    },
    {
      id: "health",
      title: "Health & Wellness",
      description: "Honor your body and appreciate your vitality",
      icon: "🌿",
      itemCount: 30,
      duration: "2-4 min",
      category: "Gratitude",
      color: "from-teal-400 to-cyan-500",
      href: "/gratitude?collection=health"
    },
    {
      id: "challenges",
      title: "Lessons from Challenges",
      description: "Find gratitude in difficulties and growth opportunities",
      icon: "🌱",
      itemCount: 25,
      duration: "3-5 min",
      category: "Gratitude",
      color: "from-indigo-400 to-purple-500",
      href: "/gratitude?collection=challenges"
    },
    {
      id: "simple",
      title: "Simple Pleasures",
      description: "Appreciate the small, beautiful moments of everyday life",
      icon: "☀️",
      itemCount: 100,
      duration: "2-3 min",
      category: "Gratitude",
      color: "from-yellow-400 to-orange-500",
      href: "/gratitude?collection=simple"
    }
  ];

  const selectedCollection = collection 
    ? gratitudeCollections.find(c => c.id === collection)
    : null;

  const handleSaveEntry = () => {
    // TODO: Save to database
    alert("Gratitude entry saved!");
    setGratitudeEntry("");
  };

  if (selectedCollection) {
    const prompts = [
      "What made you smile today?",
      "Who are you grateful for and why?",
      "What opportunity did you have today?",
      "What challenge helped you grow?",
      "What simple pleasure brought you joy?"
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
              onClick={() => router.push("/gratitude")}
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
                      Today's Gratitude Practice
                    </h2>
                    <p className="text-muted-foreground">
                      Take a moment to reflect and write what you're grateful for
                    </p>
                  </div>
                  <Badge variant="outline" className="gap-2">
                    <Calendar className="w-4 h-4" />
                    {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </Badge>
                </div>

                <div className="bg-muted/50 rounded-2xl p-8 space-y-6">
                  <div className="flex items-center justify-center">
                    <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${selectedCollection.color} flex items-center justify-center shadow-2xl`}>
                      <div className="text-6xl">{selectedCollection.icon}</div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="p-6 bg-background rounded-xl border-2 border-border">
                      <p className="text-lg font-medium text-foreground text-center leading-relaxed mb-4">
                        💭 {prompts[Math.floor(Math.random() * prompts.length)]}
                      </p>
                      <Textarea
                        placeholder="I am grateful for..."
                        value={gratitudeEntry}
                        onChange={(e) => setGratitudeEntry(e.target.value)}
                        className="min-h-[200px] text-base resize-none"
                      />
                    </div>

                    <Button
                      size="lg"
                      className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
                      onClick={handleSaveEntry}
                      disabled={!gratitudeEntry.trim()}
                    >
                      <Save className="w-5 h-5 mr-2" />
                      Save My Gratitude
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">7</p>
                      <p className="text-xs text-muted-foreground">Day Streak</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">28</p>
                      <p className="text-xs text-muted-foreground">Total Entries</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">4</p>
                      <p className="text-xs text-muted-foreground">This Week</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <h3 className="font-bold text-foreground">Benefits of Gratitude Practice</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Increases happiness and positive emotions</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Improves mental and physical health</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Enhances relationships and empathy</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                      <span>Reduces stress and increases resilience</span>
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
        <div className="h-[40vh] bg-gradient-to-br from-rose-500 via-pink-500 to-purple-500 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="relative text-center text-white z-10 space-y-4 px-6">
            <Heart className="w-20 h-20 mx-auto mb-4" />
            <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm">
              Gratitude Library
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold">
              Gratitude Practice
            </h1>
            <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
              Cultivate appreciation and abundance through the power of gratitude
            </p>
          </div>
        </div>

        <div className="container mx-auto p-6 -mt-20 relative z-10">
          <ContentCollection
            collections={gratitudeCollections}
            title="Choose Your Focus"
            description="Select a gratitude theme that resonates with you today"
          />
        </div>
      </div>
    </AppLayout>
  );
}
