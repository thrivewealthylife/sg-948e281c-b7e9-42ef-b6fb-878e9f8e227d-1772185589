import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/ui/stat-card";
import { SectionHeader } from "@/components/ui/section-header";
import { FeatureCard } from "@/components/ui/feature-card";
import { AnimatedBadge } from "@/components/ui/animated-badge";
import { ProgressRing } from "@/components/ui/progress-ring";
import Link from "next/link";
import { 
  Sparkles, 
  Brain, 
  Heart,
  Clock,
  Play,
  Star,
  TrendingUp,
  Flame,
  Crown,
  ArrowRight,
  Zap,
  Home,
  BookOpen,
  MessageSquare,
  PenTool,
  Wrench,
  Send,
  X,
  ChevronRight,
  Target,
  Lightbulb,
  Shield,
  Smile,
  Rocket,
  Eye,
  LucideIcon
} from "lucide-react";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { pillarsService } from "@/services/pillarsService";
import type { Database } from "@/integrations/supabase/types";

type UserGoal = Database["public"]["Tables"]["user_goals"]["Row"];
type Pillar = Database["public"]["Tables"]["pillars"]["Row"];
type Section = "today" | "program" | "ai-coach" | "journal" | "quick-fix";

export default function HomePage() {
  const { user, profile, isAuthenticated, hasAccess } = useAuth();
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<Section>("today");
  const [userGoals, setUserGoals] = useState<UserGoal | null>(null);
  const [primaryPillar, setPrimaryPillar] = useState<Pillar | null>(null);
  const [allPillars, setAllPillars] = useState<Pillar[]>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [aiInput, setAiInput] = useState("");
  const [showAiChat, setShowAiChat] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/welcome");
      return;
    }

    loadData();
  }, [isAuthenticated, router]);

  const loadData = async () => {
    if (!user) return;

    try {
      const [goals, streak, pillars] = await Promise.all([
        userGoalsService.getUserGoals(user.id),
        progressService.calculateStreak(user.id),
        pillarsService.getAllPillars()
      ]);

      setUserGoals(goals);
      setCurrentStreak(streak);
      setAllPillars(pillars);

      if (goals?.primary_focus_pillar_id) {
        const pillar = pillars.find(p => p.id === goals.primary_focus_pillar_id);
        setPrimaryPillar(pillar || null);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const handleSendAiMessage = (message?: string) => {
    const messageToSend = message || aiInput;
    if (!messageToSend.trim()) return;

    setShowAiChat(true);
    setMessages([...messages, { role: "user", content: messageToSend }]);
    setAiInput("");

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I understand your request. This is where the Noem.ai integration will provide personalized coaching responses based on your current program, progress, and goals."
        }
      ]);
    }, 1000);
  };

  const handleQuickAction = (action: string) => {
    handleSendAiMessage(action);
  };

  const handleCloseAiChat = () => {
    setShowAiChat(false);
    setMessages([]);
    setAiInput("");
  };

  if (!user || !isAuthenticated) return null;

  const today = new Date().toLocaleDateString("en-US", { 
    weekday: "long", 
    month: "long", 
    day: "numeric" 
  });

  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? "Good morning" : currentHour < 18 ? "Good afternoon" : "Good evening";
  const firstName = profile?.full_name?.split(" ")[0] || "Friend";

  const meditationDurations = [
    {
      duration: "Under 5 min",
      title: "Quick Reset",
      description: "Perfect for a busy day",
      icon: Zap,
      color: "from-blue-400 to-cyan-500"
    },
    {
      duration: "Under 10 min",
      title: "Deep Breath",
      description: "Find your center",
      icon: Brain,
      color: "from-indigo-400 to-purple-500"
    },
    {
      duration: "Under 20 min",
      title: "Full Journey",
      description: "Complete transformation",
      icon: Sparkles,
      color: "from-violet-400 to-fuchsia-500"
    }
  ];

  const aiRecommendations = [
    {
      title: "Morning Abundance Affirmation",
      description: "Start your day with powerful intentions",
      type: "Affirmation",
      icon: Sparkles
    },
    {
      title: "Gratitude Practice",
      description: "Reflect on what you're grateful for today",
      type: "Gratitude",
      icon: Heart
    },
    {
      title: "Success Visualization",
      description: "See yourself achieving your goals",
      type: "Visualization",
      icon: Star
    }
  ];

  const dailyShorts = [
    {
      message: "Your thoughts create your reality. Choose them wisely.",
      author: "TWL Wisdom"
    },
    {
      message: "Abundance is not something we acquire, it is something we tune into.",
      author: "Wayne Dyer"
    },
    {
      message: "The only impossible journey is the one you never begin.",
      author: "Tony Robbins"
    }
  ];

  const quickFixTools = [
    {
      title: "5-Minute Energy Boost",
      description: "Quick exercises to revitalize your energy",
      icon: Zap,
      color: "from-yellow-400 to-orange-500"
    },
    {
      title: "Instant Calm",
      description: "Breathing techniques for immediate peace",
      icon: Heart,
      color: "from-blue-400 to-cyan-500"
    },
    {
      title: "Focus Enhancer",
      description: "Sharpen your mental clarity instantly",
      icon: Target,
      color: "from-purple-400 to-pink-500"
    },
    {
      title: "Mood Lifter",
      description: "Quick practices to elevate your spirits",
      icon: Smile,
      color: "from-green-400 to-emerald-500"
    }
  ];

  const aiQuickActions = [
    "Help me master my mindset and overcome limiting thoughts.",
    "How can I increase my energy and vitality?",
    "What beliefs are holding me back from abundance?",
    "Guide me to manifest my goals and desires."
  ];

  const pillarIcons: Record<string, LucideIcon> = {
    "Master Your Mind": Brain,
    "Energy Mastery": Zap,
    "Emotional Liberation": Heart,
    "Belief Breakthrough": Lightbulb,
    "Vibrational Alignment": Target,
    "Manifestation Mastery": Rocket
  };

  const renderTodaySection = () => (
    <div className="space-y-10">
      {/* Hero Greeting Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-primary/10 via-background to-brand-secondary/10 p-8 border-2 border-brand-primary/20">
        <div className="absolute inset-0 shimmer opacity-30"></div>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <AnimatedBadge variant="glow">
              <Sparkles className="w-4 h-4 mr-2" />
              Welcome Back
            </AnimatedBadge>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground">
              {greeting}, {firstName}! ✨
            </h1>
            <p className="text-lg text-muted-foreground">{today}</p>
          </div>
          
          {/* Streak Display with Progress Ring */}
          <div className="flex items-center gap-6">
            <StatCard
              value={currentStreak}
              label="Day Streak"
              icon={Flame}
              trend={{ value: 1, isPositive: true }}
              variant="accent"
            />
            <ProgressRing 
              progress={(currentStreak % 30) / 30 * 100} 
              size="lg"
              label={`${30 - (currentStreak % 30)} days`}
            />
          </div>
        </div>
      </div>

      {/* Primary Focus Pillar Card */}
      {primaryPillar && (
        <FeatureCard
          title={primaryPillar.name}
          description="Your personalized transformation program"
          icon={pillarIcons[primaryPillar.name] || Brain}
          badge="Today's Focus"
          action={{
            label: "Start Session",
            onClick: () => setActiveSection("ai-coach"),
            icon: Play
          }}
          variant="primary"
        />
      )}

      {/* Meditation Section */}
      <div className="space-y-6">
        <SectionHeader
          title="Your Meditation for Today"
          description="Choose your practice duration"
          icon={Brain}
        />
        <div className="grid md:grid-cols-3 gap-6">
          {meditationDurations.map((meditation, index) => {
            const Icon = meditation.icon;
            return (
              <Card 
                key={index} 
                className="group relative overflow-hidden border-2 border-border hover:border-brand-primary/50 transition-all duration-300 card-interactive"
              >
                {/* Animated Background Gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/5 via-transparent to-brand-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                {/* Shimmer Effect */}
                <div className="absolute inset-0 shimmer opacity-0 group-hover:opacity-100"></div>
                
                <CardContent className="relative p-6 space-y-5">
                  {/* Icon with Animated Container */}
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className={`relative w-16 h-16 rounded-2xl bg-gradient-to-br ${meditation.color} flex items-center justify-center shadow-brand group-hover:shadow-brand-lg group-hover:scale-110 group-hover:-rotate-3 transition-all duration-300`}>
                      <Icon className="w-8 h-8 text-white animate-float" />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="space-y-3">
                    <Badge variant="outline" className="text-xs font-medium border-brand-primary/30 bg-brand-primary/5">
                      <Clock className="w-3 h-3 mr-1.5" />
                      {meditation.duration}
                    </Badge>
                    <h3 className="font-bold text-xl text-foreground group-hover:text-brand-primary transition-colors duration-300">
                      {meditation.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {meditation.description}
                    </p>
                  </div>

                  {/* Action Button */}
                  <div className="pt-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full justify-between group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-all duration-300"
                    >
                      <span>Begin Session</span>
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* AI Recommendations Section */}
      <div className="space-y-6">
        <SectionHeader
          title={`TWL-AI's Recommendations for ${firstName}`}
          description="Personalized practices for your journey"
          icon={Sparkles}
          badge="AI Powered"
        />
        <div className="grid md:grid-cols-3 gap-6">
          {aiRecommendations.map((rec, index) => {
            const Icon = rec.icon;
            return (
              <Card 
                key={index} 
                className="group relative overflow-hidden border-2 border-border hover:border-brand-primary/50 transition-all duration-300 card-interactive"
              >
                {/* Shimmer Effect */}
                <div className="absolute inset-0 shimmer opacity-0 group-hover:opacity-100"></div>
                
                <CardContent className="relative p-6 space-y-4">
                  {/* Header with Icon and Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="relative">
                      <div className="absolute inset-0 bg-brand-primary/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="relative w-14 h-14 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center shadow-soft group-hover:shadow-brand transition-all duration-300">
                        <Icon className="w-7 h-7 text-brand-primary group-hover:scale-110 transition-transform duration-300" />
                      </div>
                    </div>
                    <Badge 
                      variant="outline" 
                      className="text-xs border-brand-primary/30 bg-brand-primary/5 group-hover:bg-brand-primary/10 transition-colors duration-300"
                    >
                      {rec.type}
                    </Badge>
                  </div>

                  {/* Content */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-lg text-foreground group-hover:text-brand-primary transition-colors duration-300">
                      {rec.title}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {rec.description}
                    </p>
                  </div>

                  {/* Action Button */}
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full justify-between group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-all duration-300 mt-2"
                  >
                    <span>Start Practice</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Daily Wisdom Section */}
      <div className="space-y-6">
        <SectionHeader
          title="Daily Wisdom"
          description="Inspiration for your transformation"
          icon={TrendingUp}
        />
        <div className="grid md:grid-cols-3 gap-6">
          {dailyShorts.map((short, index) => (
            <Card 
              key={index} 
              className="group relative overflow-hidden bg-gradient-to-br from-muted/80 to-muted border-2 border-border hover:border-brand-primary/30 transition-all duration-300 card-interactive"
            >
              {/* Animated Background */}
              <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardContent className="relative p-6 space-y-5">
                {/* Icon */}
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center shadow-soft group-hover:shadow-brand transition-all duration-300">
                  <Sparkles className="w-7 h-7 text-brand-primary group-hover:rotate-12 transition-transform duration-300" />
                </div>

                {/* Quote */}
                <blockquote className="text-base font-medium text-foreground leading-relaxed italic group-hover:text-brand-primary/90 transition-colors duration-300">
                  "{short.message}"
                </blockquote>

                {/* Author */}
                <div className="pt-2 border-t border-border/50">
                  <p className="text-xs text-muted-foreground font-semibold">
                    — {short.author}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Premium Upgrade CTA */}
      {profile?.plan === "free" && (
        <Card className="relative overflow-hidden border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 via-background to-brand-secondary/5">
          <div className="absolute inset-0 shimmer opacity-20"></div>
          <CardContent className="relative p-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-brand">
                <Crown className="w-8 h-8 text-white animate-float" />
              </div>
              <div className="flex-1 text-center md:text-left space-y-2">
                <h3 className="text-2xl font-bold text-foreground">Unlock Premium Features</h3>
                <p className="text-muted-foreground">Access unlimited content, advanced features, and personalized coaching</p>
              </div>
              <Link href="/settings">
                <Button className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-brand hover:shadow-brand-lg transition-all px-8 py-6 text-lg">
                  Upgrade Now
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const renderProgramSection = () => (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">6 Pillars Program</h1>
        <p className="text-muted-foreground mt-1">Your journey to wealth and fulfillment</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {allPillars.map((pillar) => {
          const IconComponent = pillarIcons[pillar.name] || Brain;
          return (
            <Card key={pillar.id} className="group hover:shadow-lg transition-all cursor-pointer border-2 hover:border-brand-primary/50">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center flex-shrink-0">
                    <IconComponent className="w-7 h-7 text-brand-primary" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h3 className="text-lg font-bold text-foreground group-hover:text-brand-primary transition-colors">
                      {pillar.name}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {pillar.description}
                    </p>
                    <Button variant="ghost" size="sm" className="mt-2 group-hover:bg-muted">
                      Explore
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );

  const renderAiCoachSection = () => {
    if (showAiChat) {
      return (
        <div className="h-[calc(100vh-12rem)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-brand-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">TWL AI Coach</h2>
                <p className="text-xs text-muted-foreground">Always here to help</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleCloseAiChat}
              className="rounded-full hover:bg-muted"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 mb-4">
            {messages.map((message, index) => (
              <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl p-4 ${
                  message.role === "user"
                    ? "bg-gradient-to-r from-brand-primary to-brand-secondary text-white"
                    : "bg-muted text-foreground"
                }`}>
                  {message.role === "assistant" && (
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-brand-primary" />
                      <span className="text-xs font-semibold">TWL AI</span>
                    </div>
                  )}
                  <p className="text-sm">{message.content}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSendAiMessage()}
              placeholder="Ask TWL AI..."
              className="flex-1 bg-muted/50"
            />
            <Button onClick={() => handleSendAiMessage()} disabled={!aiInput.trim()} className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-primary/30 to-brand-secondary/30 flex items-center justify-center">
          <Sparkles className="w-10 h-10 text-brand-primary" />
        </div>

        <div className="text-center space-y-3 max-w-xl">
          <h1 className="text-3xl font-bold text-foreground">Hi, {firstName}</h1>
          <p className="text-lg text-muted-foreground">
            I'm here to guide you through the 6 Pillars of Wealth & Fulfillment. Which area would you like to explore today?
          </p>
        </div>

        <div className="w-full max-w-xl space-y-3">
          {aiQuickActions.map((action, index) => (
            <button
              key={index}
              onClick={() => handleQuickAction(action)}
              className="w-full text-left p-4 rounded-2xl border-2 border-brand-primary/30 bg-background hover:bg-muted/50 hover:border-brand-primary/60 transition-all text-foreground"
            >
              {action}
            </button>
          ))}
        </div>

        <div className="w-full max-w-xl relative">
          <Input
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendAiMessage()}
            placeholder="Ask TWL AI"
            className="h-14 bg-muted/50 pr-12"
          />
          {aiInput.trim() && (
            <Button
              onClick={() => handleSendAiMessage()}
              size="icon"
              className="absolute right-2 top-2 h-10 w-10 rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary"
            >
              <Send className="w-5 h-5 text-white" />
            </Button>
          )}
        </div>

        <p className="text-xs text-center text-muted-foreground max-w-xl">
          TWL AI provides general information only. It is not medical, financial, therapeutic, or professional advice.
        </p>
      </div>
    );
  };

  const renderJournalSection = () => (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Journal</h1>
        <p className="text-muted-foreground mt-1">Reflect on your journey and track your progress</p>
      </div>

      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <PenTool className="w-12 h-12 text-brand-primary mx-auto" />
          <h3 className="text-xl font-bold text-foreground">Start Your Daily Journal</h3>
          <p className="text-muted-foreground">
            Document your thoughts, insights, and transformations
          </p>
          <Button className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
            Begin Writing
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const renderQuickFixSection = () => (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Quick Fix Tools</h1>
        <p className="text-muted-foreground mt-1">Instant support when you need it most</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {quickFixTools.map((tool, index) => {
          const Icon = tool.icon;
          return (
            <Card key={index} className="group hover:shadow-lg transition-all cursor-pointer border-2 hover:border-brand-primary/50">
              <CardContent className="p-6 space-y-4">
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-foreground group-hover:text-brand-primary transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{tool.description}</p>
                </div>
                <Button className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
                  Start Now
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className={showAiChat || activeSection === "ai-coach" ? "pb-6" : "pb-20 lg:pb-6"}>
        <div className="p-6">
          {activeSection === "today" && renderTodaySection()}
          {activeSection === "program" && renderProgramSection()}
          {activeSection === "ai-coach" && renderAiCoachSection()}
          {activeSection === "journal" && renderJournalSection()}
          {activeSection === "quick-fix" && renderQuickFixSection()}
        </div>
      </div>

      {!showAiChat && activeSection !== ("ai-coach" as Section) && (
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border lg:hidden">
          <div className="flex items-center justify-around py-3 px-4">
            <button
              onClick={() => setActiveSection("today" as Section)}
              className={`flex flex-col items-center gap-1 transition-colors ${
                activeSection === "today" ? "text-brand-primary" : "text-muted-foreground"
              }`}
            >
              <Home className="w-6 h-6" />
              <span className="text-xs font-medium">Today</span>
            </button>

            <button
              onClick={() => setActiveSection("program" as Section)}
              className={`flex flex-col items-center gap-1 transition-colors ${
                activeSection === "program" ? "text-brand-primary" : "text-muted-foreground"
              }`}
            >
              <BookOpen className="w-6 h-6" />
              <span className="text-xs font-medium">Program</span>
            </button>

            <button
              onClick={() => setActiveSection("ai-coach" as Section)}
              className={`flex flex-col items-center gap-1 transition-colors ${
                activeSection === ("ai-coach" as Section) ? "text-brand-primary" : "text-muted-foreground"
              }`}
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center -mt-2 ${
                activeSection === ("ai-coach" as Section)
                  ? "bg-gradient-to-r from-brand-primary to-brand-secondary" 
                  : "bg-muted"
              }`}>
                <MessageSquare className={`w-6 h-6 ${activeSection === ("ai-coach" as Section) ? "text-white" : "text-muted-foreground"}`} />
              </div>
              <span className="text-xs font-medium">TWL AI</span>
            </button>

            <button
              onClick={() => setActiveSection("journal" as Section)}
              className={`flex flex-col items-center gap-1 transition-colors ${
                activeSection === "journal" ? "text-brand-primary" : "text-muted-foreground"
              }`}
            >
              <PenTool className="w-6 h-6" />
              <span className="text-xs font-medium">Journal</span>
            </button>

            <button
              onClick={() => setActiveSection("quick-fix" as Section)}
              className={`flex flex-col items-center gap-1 transition-colors ${
                activeSection === "quick-fix" ? "text-brand-primary" : "text-muted-foreground"
              }`}
            >
              <Wrench className="w-6 h-6" />
              <span className="text-xs font-medium">Quick Fix</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
