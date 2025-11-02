
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  Brain, 
  Eye, 
  Heart, 
  BookOpen, 
  ImageIcon, 
  Target,
  ArrowRight,
  Zap,
  TrendingUp,
  Lock,
  Check
} from "lucide-react";

interface Feature {
  icon: typeof Sparkles;
  title: string;
  description: string;
  color: string;
  href: string;
  stats: string;
  requiredPlan: "free" | "premium" | "lifetime";
  isPremium?: boolean;
}

export default function HomePage() {
  const { user, isAuthenticated, hasAccess } = useAuth();

  const features: Feature[] = [
    {
      icon: Sparkles,
      title: "Affirmations",
      description: "Daily positive affirmations with AI voice playback and personalized categories",
      color: "from-brand-primary to-brand-secondary",
      href: "/affirmations",
      stats: "500+ Affirmations",
      requiredPlan: "free"
    },
    {
      icon: Brain,
      title: "Meditation",
      description: "Guided meditation sessions with customizable durations and progress tracking",
      color: "from-blue-400 to-indigo-500",
      href: "/meditation",
      stats: "5-20 Min Sessions",
      requiredPlan: "free"
    },
    {
      icon: Heart,
      title: "Gratitude",
      description: "Daily gratitude journaling with AI prompts and beautiful gallery views",
      color: "from-rose-400 to-red-500",
      href: "/gratitude",
      stats: "AI Insights",
      requiredPlan: "free"
    },
    {
      icon: Eye,
      title: "Visualization",
      description: "Interactive visualization journeys with audio narration and inspiring imagery",
      color: "from-purple-400 to-pink-500",
      href: "/visualization",
      stats: "Slideshow Mode",
      requiredPlan: "premium",
      isPremium: true
    },
    {
      icon: BookOpen,
      title: "Journaling",
      description: "Free-flow journaling with mood tracking and AI-powered reflection features",
      color: "from-teal-400 to-cyan-500",
      href: "/journaling",
      stats: "Auto-Save",
      requiredPlan: "premium",
      isPremium: true
    },
    {
      icon: ImageIcon,
      title: "Vision Board",
      description: "Create inspiring digital vision boards with drag-and-drop manifestation tools",
      color: "from-violet-400 to-purple-500",
      href: "/vision-board",
      stats: "Drag & Drop",
      requiredPlan: "premium",
      isPremium: true
    },
    {
      icon: Target,
      title: "Habit Tracker",
      description: "Monitor daily habits with streak visualization and motivational rewards",
      color: "from-green-400 to-emerald-500",
      href: "/habits",
      stats: "Streak Tracking",
      requiredPlan: "premium",
      isPremium: true
    }
  ];

  const benefits = [
    { icon: TrendingUp, text: "Track Progress" },
    { icon: Brain, text: "AI-Powered" },
    { icon: Heart, text: "Holistic Growth" },
    { icon: Sparkles, text: "Daily Practice" }
  ];

  const pricingPlans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      description: "Start your journey with essential tools",
      features: [
        "Daily Affirmations",
        "Guided Meditations",
        "Gratitude Journaling",
        "Progress Tracking",
        "Community Access"
      ],
      cta: "Get Started",
      highlighted: false
    },
    {
      name: "Premium",
      price: "$9.99",
      period: "per month",
      description: "Unlock your full potential",
      features: [
        "Everything in Free",
        "Advanced Visualization",
        "AI Journaling Insights",
        "Vision Board Creator",
        "Habit Tracker",
        "Priority Support",
        "Ad-Free Experience"
      ],
      cta: "Upgrade Now",
      highlighted: true
    },
    {
      name: "Lifetime",
      price: "$199",
      period: "one-time",
      description: "Lifetime access to everything",
      features: [
        "Everything in Premium",
        "Lifetime Updates",
        "Exclusive Content",
        "Early Feature Access",
        "Personal Growth Coaching",
        "Unlimited Storage"
      ],
      cta: "Invest in Yourself",
      highlighted: false
    }
  ];

  const canAccessFeature = (feature: Feature) => {
    if (!isAuthenticated) return false;
    return hasAccess(feature.requiredPlan);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900">
      <Navigation />

      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-5xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-primary/10 border border-brand-primary/20">
            <Zap className="w-4 h-4 text-brand-primary" />
            <span className="text-sm font-medium text-brand-primary">
              Holistic Self-Development Platform
            </span>
          </div>

          <h2 className="text-4xl md:text-6xl font-bold text-foreground leading-tight">
            Align Your Mind, Energy,
            <br />
            <span className="bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent bg-clip-text text-transparent">
              and Wealth
            </span>
          </h2>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            A complete digital sanctuary integrating affirmations, meditation, visualization, 
            journaling, gratitude, and habit tracking in one beautiful platform.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            {isAuthenticated ? (
              <>
                <Link href="/affirmations">
                  <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-xl">
                    Continue Your Journey
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link href="/profile">
                  <Button size="lg" variant="outline">
                    View Dashboard
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link href="/register">
                  <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-xl">
                    Start Free Today
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline">
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-8 text-sm text-muted-foreground">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <div key={index} className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-brand-primary" />
                  <span>{benefit.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h3 className="text-3xl md:text-4xl font-bold text-foreground">
              Everything You Need to Thrive
            </h3>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Seven powerful modules designed to transform your mindset and manifest your dreams
            </p>
            {!isAuthenticated && (
              <p className="text-sm text-muted-foreground">
                Sign up for free to access core features • Premium unlocks advanced tools
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              const hasFeatureAccess = canAccessFeature(feature);
              const isLocked = isAuthenticated && !hasFeatureAccess;

              return (
                <div key={index} className="relative">
                  <Link href={hasFeatureAccess ? feature.href : (isAuthenticated ? "/settings" : "/register")}>
                    <Card className={`group cursor-pointer hover:shadow-2xl transition-all duration-300 border-border/50 bg-card/80 backdrop-blur-sm hover:-translate-y-1 h-full ${isLocked ? "opacity-75" : ""}`}>
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform relative`}>
                            <Icon className="w-6 h-6 text-white" />
                            {isLocked && (
                              <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center">
                                <Lock className="w-5 h-5 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-xs font-medium px-2 py-1 rounded-full bg-muted text-muted-foreground">
                              {feature.stats}
                            </span>
                            {feature.isPremium && (
                              <Badge variant="secondary" className="text-xs bg-brand-primary/10 text-brand-primary border-0">
                                Premium
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xl font-semibold text-foreground mb-2 flex items-center gap-2">
                            {feature.title}
                            {isLocked && <Lock className="w-4 h-4 text-muted-foreground" />}
                          </h4>
                          <p className="text-muted-foreground text-sm">
                            {feature.description}
                          </p>
                        </div>
                        <div className="flex items-center text-sm font-medium text-brand-primary group-hover:gap-2 gap-1 transition-all pt-2">
                          <span>{isLocked ? "Upgrade to Access" : "Explore"}</span>
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {!isAuthenticated && (
        <section className="container mx-auto px-4 py-16">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-4">
              <h3 className="text-3xl md:text-4xl font-bold text-foreground">
                Choose Your Path
              </h3>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Start free and upgrade anytime to unlock advanced features
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {pricingPlans.map((plan, index) => (
                <Card key={index} className={`relative overflow-hidden ${plan.highlighted ? "border-brand-primary shadow-2xl ring-2 ring-brand-primary/20" : "border-border/50"} bg-card/80 backdrop-blur-sm`}>
                  {plan.highlighted && (
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-brand-primary to-brand-secondary"></div>
                  )}
                  <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                      <h4 className="text-2xl font-bold text-foreground">{plan.name}</h4>
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-bold text-foreground">{plan.price}</span>
                        <span className="text-sm text-muted-foreground">/ {plan.period}</span>
                      </div>
                    </div>
                    <ul className="space-y-3">
                      {plan.features.map((feature, fIndex) => (
                        <li key={fIndex} className="flex items-start gap-2">
                          <Check className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                          <span className="text-sm text-muted-foreground">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href="/register">
                      <Button 
                        className={`w-full ${plan.highlighted ? "bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white" : ""}`}
                        variant={plan.highlighted ? "default" : "outline"}
                      >
                        {plan.cta}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Card className="border-0 bg-gradient-to-br from-brand-primary via-brand-secondary to-brand-accent text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNiIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utb3BhY2l0eT0iLjEiLz48L2c+PC9zdmc+')] opacity-20"></div>
            <CardContent className="p-8 md:p-12 text-center space-y-6 relative">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm mb-4">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-3xl md:text-4xl font-bold">
                {isAuthenticated ? "Ready to Level Up?" : "Ready to Transform Your Life?"}
              </h3>
              <p className="text-lg text-white/90 max-w-2xl mx-auto">
                {isAuthenticated 
                  ? `Welcome back, ${user?.name}! Continue your journey to personal growth and manifestation.`
                  : "Join thousands of others on their journey to personal growth, mindset mastery, and manifestation guidance."
                }
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
                <Link href={isAuthenticated ? "/affirmations" : "/register"}>
                  <Button size="lg" className="bg-white text-brand-primary hover:bg-white/90 shadow-lg">
                    {isAuthenticated ? "Start Today's Practice" : "Begin Your Journey"}
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link href="/login">
                    <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                      Sign In
                    </Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <footer className="border-t border-border bg-card/50 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="font-semibold text-foreground">Thrive Wealthy Life</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              {isAuthenticated && (
                <>
                  <Link href="/profile" className="hover:text-foreground transition-colors">
                    Dashboard
                  </Link>
                  <Link href="/settings" className="hover:text-foreground transition-colors">
                    Settings
                  </Link>
                </>
              )}
              <span>© 2025 Thrive Wealthy Life</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
