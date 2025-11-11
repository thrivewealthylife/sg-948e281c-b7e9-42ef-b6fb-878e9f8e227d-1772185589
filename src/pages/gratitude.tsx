import { useState, useEffect } from "react";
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
import {
  gratitudeLibraryService,
  GratitudeItem
} from "@/services/contentLibraryService";

export default function GratitudePage() {
  const router = useRouter();
  const { collection } = router.query;
  const [gratitudeEntry, setGratitudeEntry] = useState("");
  const [gratitudePrompts, setGratitudePrompts] = useState<GratitudeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadGratitudePrompts();
  }, []);

  const loadGratitudePrompts = async () => {
    try {
      setIsLoading(true);
      const data = await gratitudeLibraryService.getAll();
      setGratitudePrompts(data);
    } catch (error) {
      console.error("Error loading gratitude prompts:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Group gratitude prompts by category for collections
  const gratitudeCollections: Collection[] = Array.from(
    new Set(gratitudePrompts.map(g => g.category))
  ).map(category => {
    const categoryItems = gratitudePrompts.filter(g => g.category === category);
    const icons: Record<string, string> = {
      daily: "🌅",
      relationships: "👥",
      abundance: "💎",
      health: "🌿",
      challenges: "🌱",
      simple: "☀️"
    };
    const colors: Record<string, string> = {
      daily: "from-orange-400 to-amber-500",
      relationships: "from-pink-400 to-rose-500",
      abundance: "from-emerald-400 to-green-500",
      health: "from-teal-400 to-cyan-500",
      challenges: "from-indigo-400 to-purple-500",
      simple: "from-yellow-400 to-orange-500"
    };
    
    return {
      id: category.toLowerCase(),
      title: category.charAt(0).toUpperCase() + category.slice(1),
      description: categoryItems[0]?.prompt?.substring(0, 100) || "Gratitude practice prompts",
      icon: icons[category.toLowerCase()] || "🙏",
      itemCount: categoryItems.length,
      duration: "2-5 min",
      category: "Gratitude",
      color: colors[category.toLowerCase()] || "from-orange-400 to-amber-500",
      href: `/gratitude?collection=${category.toLowerCase()}`
    };
  });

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
        {/* Enhanced Hero Section with Mobile-First Design */}
        <div className="relative h-[40vh] md:h-[45vh] overflow-hidden">
          {/* Soft Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-rose-400 via-pink-500 to-purple-600"></div>
          
          {/* Organic Blob Shapes */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
            <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-rose-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
          </div>
          
          {/* Sparkle Pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)`,
              backgroundSize: '60px 60px',
              backgroundPosition: '0 0, 30px 30px'
            }}></div>
          </div>
          
          {/* Subtle Vignette */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/20"></div>
          
          {/* Content Container */}
          <div className="relative h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-4 sm:space-y-6 max-w-4xl mx-auto z-10">
              {/* Badge */}
              <Badge className="bg-white/25 text-white border-0 backdrop-blur-md hover:bg-white/35 transition-all text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 shadow-lg">
                <Star className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 fill-current" />
                Gratitude Library
              </Badge>
              
              {/* Main Heading - Mobile Responsive */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight px-4 drop-shadow-xl">
                Gratitude Practice
              </h1>
              
              {/* Subtitle - Mobile Responsive */}
              <p className="text-base sm:text-lg md:text-xl text-white/95 max-w-2xl mx-auto leading-relaxed px-4 drop-shadow-lg">
                Cultivate appreciation and abundance through the power of gratitude
              </p>
              
              {/* Feature Pills */}
              <div className="flex flex-wrap justify-center gap-3 pt-4 px-4">
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 border border-white/30 text-white text-sm">
                  <Calendar className="w-4 h-4" />
                  <span>Daily Prompts</span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 border border-white/30 text-white text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>Guided Journaling</span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 border border-white/30 text-white text-sm">
                  <Heart className="w-4 h-4 fill-current" />
                  <span>Track Progress</span>
                </div>
              </div>
              
              {/* CTA Button */}
              <div className="pt-4 sm:pt-6 px-4">
                <Button 
                  size="lg" 
                  className="bg-white text-pink-600 hover:bg-white/90 font-semibold shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 group w-full sm:w-auto"
                >
                  Start Journaling Today
                  <Sparkles className="w-4 h-4 ml-2 group-hover:rotate-12 transition-transform" />
                </Button>
              </div>
            </div>
          </div>
          
          {/* Bottom Wave Divider */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 100L48 95C96 90 192 80 288 75C384 70 480 70 576 72.5C672 75 768 80 864 77.5C960 75 1056 65 1152 62.5C1248 60 1344 65 1392 67.5L1440 70V100H1392C1344 100 1248 100 1152 100C1056 100 960 100 864 100C768 100 672 100 576 100C480 100 384 100 288 100C192 100 96 100 48 100H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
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
