import { useState, useEffect } from "react";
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
import {
  meditationLibraryService,
  MeditationItem
} from "@/services/contentLibraryService";

export default function MeditationPage() {
  const router = useRouter();
  const { collection, duration } = router.query;
  const [isPlaying, setIsPlaying] = useState(false);
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMeditations();
  }, []);

  const loadMeditations = async () => {
    try {
      setIsLoading(true);
      const data = await meditationLibraryService.getAll();
      setMeditations(data);
    } catch (error) {
      console.error("Error loading meditations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Group meditations by category for collections
  const meditationCollections: Collection[] = Array.from(
    new Set(meditations.map(m => m.category))
  ).map(category => {
    const categoryItems = meditations.filter(m => m.category === category);
    const icons: Record<string, string> = {
      love: "❤️",
      success: "💰",
      happiness: "😊",
      healing: "🌿",
      confidence: "⚡",
      peace: "☮️"
    };
    const colors: Record<string, string> = {
      love: "from-rose-400 to-pink-500",
      success: "from-amber-400 to-yellow-500",
      happiness: "from-cyan-400 to-blue-500",
      healing: "from-green-400 to-emerald-500",
      confidence: "from-orange-400 to-red-500",
      peace: "from-indigo-400 to-purple-500"
    };
    
    return {
      id: category.toLowerCase(),
      title: category.charAt(0).toUpperCase() + category.slice(1),
      description: categoryItems[0]?.description || "Guided meditation sessions",
      icon: icons[category.toLowerCase()] || "🧘",
      itemCount: categoryItems.length,
      duration: categoryItems[0]?.duration || "10-20 min",
      category: "Meditation",
      color: colors[category.toLowerCase()] || "from-indigo-400 to-purple-500",
      href: `/meditation?collection=${category.toLowerCase()}`
    };
  });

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
        {/* Enhanced Hero Section with Mobile-First Design */}
        <div className="relative h-[40vh] md:h-[45vh] overflow-hidden">
          {/* Animated Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 animate-gradient-shift"></div>
          
          {/* Subtle Pattern Overlay */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.2) 1px, transparent 1px)`,
              backgroundSize: '50px 50px'
            }}></div>
          </div>
          
          {/* Floating Orbs */}
          <div className="absolute top-10 left-10 w-32 h-32 bg-white/10 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-20 right-20 w-40 h-40 bg-pink-400/20 rounded-full blur-3xl animate-float-delayed"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-purple-400/10 rounded-full blur-3xl"></div>
          
          {/* Dark Overlay for Text Contrast */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/30"></div>
          
          {/* Content Container */}
          <div className="relative h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-4 sm:space-y-6 max-w-4xl mx-auto z-10">
              {/* Badge */}
              <Badge className="bg-white/20 text-white border-0 backdrop-blur-md hover:bg-white/30 transition-colors text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5">
                <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5" />
                Meditation Library
              </Badge>
              
              {/* Main Heading - Mobile Responsive */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight px-4">
                Guided Meditations
              </h1>
              
              {/* Subtitle - Mobile Responsive */}
              <p className="text-base sm:text-lg md:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed px-4">
                Transform your mind, elevate your consciousness, and connect with your inner wisdom
              </p>
              
              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center pt-4 sm:pt-6 px-4">
                <Button 
                  size="lg" 
                  className="bg-white text-purple-900 hover:bg-white/90 font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 w-full sm:w-auto"
                >
                  Start Meditating
                  <Play className="w-4 h-4 ml-2" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-2 border-white/50 text-white hover:bg-white/10 backdrop-blur-sm font-semibold w-full sm:w-auto"
                >
                  Browse Collections
                </Button>
              </div>
            </div>
          </div>
          
          {/* Bottom Wave Divider */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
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
