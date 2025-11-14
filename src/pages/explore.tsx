import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  Sparkles, 
  Brain, 
  Heart, 
  Eye,
  Target,
  BookOpen,
  TrendingUp,
  Clock,
  Crown,
  Play,
  Lock
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";
import { useRouter } from "next/router";
import { Alert, AlertDescription } from "@/components/ui/alert";

const categories = [
  { id: "all", name: "All", icon: Sparkles },
  { id: "affirmations", name: "Affirmations", icon: Sparkles },
  { id: "meditation", name: "Meditation", icon: Brain },
  { id: "gratitude", name: "Gratitude", icon: Heart },
  { id: "visualization", name: "Visualization", icon: Eye },
  { id: "habits", name: "Habits", icon: Target },
  { id: "journaling", name: "Journaling", icon: BookOpen }
];

const programs = [
  {
    id: 1,
    title: "Wealth Mindset Mastery",
    description: "Transform limiting beliefs about money and abundance",
    duration: "8 weeks",
    level: "Beginner",
    category: "affirmations",
    premium: false,
    enrolled: 1234,
    rating: 4.9,
    image: "from-emerald-400 to-teal-500"
  },
  {
    id: 2,
    title: "Morning Energy Ritual",
    description: "Start your day with powerful energy practices",
    duration: "21 days",
    level: "All Levels",
    category: "meditation",
    premium: false,
    enrolled: 892,
    rating: 4.8,
    image: "from-indigo-400 to-purple-500"
  },
  {
    id: 3,
    title: "Emotional Freedom Course",
    description: "Release emotional blocks and find inner peace",
    duration: "6 weeks",
    level: "Intermediate",
    category: "meditation",
    premium: true,
    enrolled: 567,
    rating: 5.0,
    image: "from-rose-400 to-pink-500"
  },
  {
    id: 4,
    title: "Gratitude Practice Challenge",
    description: "30 days to transform your mindset through gratitude",
    duration: "30 days",
    level: "Beginner",
    category: "gratitude",
    premium: false,
    enrolled: 2341,
    rating: 4.7,
    image: "from-purple-400 to-indigo-500"
  },
  {
    id: 5,
    title: "Vision Board Manifestation",
    description: "Create powerful vision boards that work",
    duration: "4 weeks",
    level: "All Levels",
    category: "visualization",
    premium: true,
    enrolled: 445,
    rating: 4.9,
    image: "from-blue-400 to-cyan-500"
  },
  {
    id: 6,
    title: "Habit Stacking System",
    description: "Build lasting habits with proven techniques",
    duration: "12 weeks",
    level: "Advanced",
    category: "habits",
    premium: true,
    enrolled: 789,
    rating: 4.8,
    image: "from-green-400 to-emerald-500"
  }
];

export default function ExplorePage() {
  const { hasAccess } = useAuth();
  const router = useRouter();
  const pillarParam = typeof router.query.pillar === "string" ? router.query.pillar : undefined;
  const pillarMeta: Record<string, { number: number; name: string }> = {
    "mind-mastery": { number: 1, name: "Master Your Mind" },
    "energy-alignment": { number: 2, name: "Align with Opportunity" },
    "emotional-resilience": { number: 3, name: "Emotional Liberation" },
    "belief-identity": { number: 4, name: "Belief System Reprogramming" },
    "vibration-quantum": { number: 5, name: "Vibrational Alignment" },
    "quantum-manifestation": { number: 6, name: "Quantum Manifestation" },
  };

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Explore</h1>
            <p className="text-muted-foreground mt-1">Discover transformational programs and practices</p>
          </div>
        </div>

        {pillarParam && pillarMeta[pillarParam] && (
          <Alert className="border-brand-primary/30 bg-brand-primary/5">
            <AlertDescription>
              Exploring Pillar {pillarMeta[pillarParam].number}: {pillarMeta[pillarParam].name}. Content suggestions are tuned to this pillar.
            </AlertDescription>
          </Alert>
        )}

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search programs, practices, topics..."
            className="pl-10 h-12 bg-background"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <Button
                key={category.id}
                variant="outline"
                className="flex items-center gap-2 whitespace-nowrap"
              >
                <Icon className="w-4 h-4" />
                {category.name}
              </Button>
            );
          })}
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-foreground">Featured Programs</h2>
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {programs.map((program) => {
              const canAccess = !program.premium || hasAccess("premium");
              
              return (
                <Card key={program.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className={`h-32 bg-gradient-to-br ${program.image} relative`}>
                    {program.premium && (
                      <Badge className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm border-0">
                        <Crown className="w-3 h-3 mr-1" />
                        Premium
                      </Badge>
                    )}
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                        {canAccess ? (
                          <Play className="w-6 h-6 text-foreground ml-0.5" />
                        ) : (
                          <Lock className="w-6 h-6 text-foreground" />
                        )}
                      </div>
                    </div>
                  </div>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg">{program.title}</CardTitle>
                      <div className="flex items-center gap-1 text-sm">
                        <span className="text-yellow-500">★</span>
                        <span className="font-semibold">{program.rating}</span>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{program.description}</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {program.duration}
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {program.level}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <TrendingUp className="w-4 h-4" />
                      {program.enrolled.toLocaleString()} enrolled
                    </div>
                    {canAccess ? (
                      <Button className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                        Start Program
                      </Button>
                    ) : (
                      <Link href="/settings">
                        <Button variant="outline" className="w-full">
                          <Crown className="w-4 h-4 mr-2" />
                          Upgrade to Access
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
