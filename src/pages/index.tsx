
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
  Check,
  Star,
  Users,
  Shield,
  Rocket,
  Gift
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

  const whyRegisterReasons = [
    {
      icon: Gift,
      title: "Generous Free Content",
      description: "Access core mindset coaching tools including affirmations, meditations, and gratitude journaling at no cost"
    },
    {
      icon: Users,
      title: "Personalized Follow-Up",
      description: "We track your progress and provide personalized insights to help you stay on track with your transformation"
    },
    {
      icon: Shield,
      title: "Secure Progress Tracking",
      description: "Your journey is saved securely, allowing you to build momentum and see your growth over time"
    },
    {
      icon: Rocket,
      title: "Upgrade When Ready",
      description: "Start free, experience the value, then unlock premium tools when you're ready to go deeper"
    }
  ];

  const testimonials = [
    {
      name: "Sarah M.",
      role: "Entrepreneur",
      content: "This platform transformed my morning routine. The affirmations and meditation combo is powerful!",
      rating: 5
    },
    {
      name: "Michael R.",
      role: "Life Coach",
      content: "I recommend Thrive Wealthy Life to all my clients. The habit tracker alone is worth it.",
      rating: 5
    },
    {
      name: "Elena K.",
      role: "Creative Professional",
      content: "The vision board feature helped me manifest my dream career. Absolutely game-changing!",
      rating: 5
    }
  ];

  const pricingPlans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      description: "Start your mindset transformation",
      features: [
        "Daily Affirmations Library",
        "Guided Meditations (5-20min)",
        "Gratitude Journaling",
        "Progress Tracking Dashboard",
        "Community Support"
      ],
      cta: "Start Free",
      highlighted: false,
      badge: "Perfect to Start"
    },
    {
      name: "Premium",
      price: "$9.99",
      period: "per month",
      description: "Unlock your full potential",
      features: [
        "Everything in Free Plan",
        "Advanced Visualization Sessions",
        "AI Journaling Insights",
        "Vision Board Creator",
        "Habit Tracker with Streaks",
        "Priority Support",
        "Ad-Free Experience",
        "Cloud Sync Across Devices"
      ],
      cta: "Go Premium",
      highlighted: true,
      badge: "Most Popular"
    },
    {
      name: "Lifetime",
      price: "$199",
      period: "one-time",
      description: "Invest in your future once",
      features: [
        "Everything in Premium",
        "Lifetime Access Forever",
        "All Future Updates Included",
        "Exclusive Content Library",
        "Early Access to New Features",
        "1-on-1 Coaching Session",
        "Unlimited Everything"
      ],
      cta: "Invest Once",
      highlighted: false,
      badge: "Best Value"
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
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-primary/10 border border-brand-primary/20 backdrop-blur-sm">
            <Zap className="w-4 h-4 text-brand-primary" />
            <span className="text-sm font-medium text-brand-primary">
              Mindset Coaching & Mental Training Platform
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-foreground leading-tight">
            Transform Your Mindset,
            <br />
            <span className="bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent bg-clip-text text-transparent">
              Manifest Your Wealth
            </span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Your complete digital sanctuary for holistic self-development. Integrate affirmations, 
            meditation, visualization, journaling, gratitude, and habit tracking in one powerful platform.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
            {isAuthenticated ? (
              <>
                <Link href="/affirmations">
                  <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-xl text-lg px-8 py-6">
                    Continue Your Journey
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link href="/profile">
                  <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                    View Dashboard
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link href="/register">
                  <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-xl text-lg px-8 py-6">
                    Start Free Today
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline" className="text-lg px-8 py-6">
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

      {!isAuthenticated && (
        <section className="container mx-auto px-4 py-16 bg-gradient-to-br from-slate-100/50 to-orange-50/50 dark:from-slate-900/50 dark:to-slate-800/50 rounded-3xl">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-4">
              <Badge className="bg-brand-primary text-white">Why Register?</Badge>
              <h3 className="text-3xl md:text-4xl font-bold text-foreground">
                Join Our Community of Transformers
              </h3>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Registration is free and unlocks a world of mindset coaching tools designed to help you thrive
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {whyRegisterReasons.map((reason, index) => {
                const Icon = reason.icon;
                return (
                  <Card key={index} className="bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl transition-all">
                    <CardContent className="p-6 space-y-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-lg">
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <h4 className="text-xl font-semibold text-foreground">{reason.title}</h4>
                      <p className="text-muted-foreground">{reason.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="text-center pt-8">
              <Link href="/register">
                <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-xl">
                  Create Your Free Account
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="container mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h3 className="text-3xl md:text-4xl font-bold text-foreground">
              Powerful Tools for Your Journey
            </h3>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Seven integrated modules designed to transform your mindset and manifest your dreams
            </p>
            {!isAuthenticated && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-100 dark:bg-green-900/20 border border-green-300 dark:border-green-700">
                <Gift className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-green-700 dark:text-green-300">
                  3 Tools Free Forever • 4 Premium Tools Available
                </span>
              </div>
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
                    <Card className={`group cursor-pointer hover:shadow-2xl transition-all duration-300 border-2 bg-card/80 backdrop-blur-sm hover:-translate-y-1 h-full ${
                      isLocked ? "opacity-75 border-border/50" : feature.isPremium ? "border-brand-primary/30" : "border-green-500/30"
                    }`}>
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform relative`}>
                            <Icon className="w-7 h-7 text-white" />
                            {isLocked && (
                              <div className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center">
                                <Lock className="w-6 h-6 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {feature.isPremium ? (
                              <Badge className="text-xs bg-brand-primary text-white">
                                Premium
                              </Badge>
                            ) : (
                              <Badge className="text-xs bg-green-600 text-white">
                                Free
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-foreground mb-2 flex items-center gap-2">
                            {feature.title}
                            {isLocked && <Lock className="w-4 h-4 text-muted-foreground" />}
                          </h4>
                          <p className="text-muted-foreground text-sm leading-relaxed">
                            {feature.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-border/50">
                          <span className="text-xs font-medium text-muted-foreground">
                            {feature.stats}
                          </span>
                          <div className="flex items-center text-sm font-medium text-brand-primary group-hover:gap-2 gap-1 transition-all">
                            <span>{isLocked ? "Upgrade" : "Explore"}</span>
                            <ArrowRight className="w-4 h-4" />
                          </div>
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
                Choose Your Transformation Path
              </h3>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Start free with generous content, upgrade when you're ready to unlock advanced tools
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {pricingPlans.map((plan, index) => (
                <Card key={index} className={`relative overflow-hidden ${
                  plan.highlighted 
                    ? "border-2 border-brand-primary shadow-2xl ring-4 ring-brand-primary/10 scale-105" 
                    : "border border-border/50"
                } bg-card/80 backdrop-blur-sm transition-all hover:shadow-xl`}>
                  {plan.badge && (
                    <div className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold ${
                      plan.highlighted 
                        ? "bg-brand-primary text-white" 
                        : "bg-muted text-muted-foreground"
                    }`}>
                      {plan.badge}
                    </div>
                  )}
                  {plan.highlighted && (
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-brand-primary to-brand-secondary"></div>
                  )}
                  <CardContent className="p-6 space-y-6">
                    <div className="space-y-2 pt-8">
                      <h4 className="text-2xl font-bold text-foreground">{plan.name}</h4>
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-5xl font-bold text-foreground">{plan.price}</span>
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
                        className={`w-full ${
                          plan.highlighted 
                            ? "bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg" 
                            : ""
                        }`}
                        variant={plan.highlighted ? "default" : "outline"}
                        size="lg"
                      >
                        {plan.cta}
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {!isAuthenticated && (
        <section className="container mx-auto px-4 py-16">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-4">
              <h3 className="text-3xl md:text-4xl font-bold text-foreground">
                Trusted by Transformation Seekers
              </h3>
              <p className="text-lg text-muted-foreground">
                Join thousands who have transformed their mindset and manifested their dreams
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((testimonial, index) => (
                <Card key={index} className="bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl transition-all">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex gap-1">
                      {Array.from({ length: testimonial.rating }).map((_, i) => (
                        <Star key={i} className="w-5 h-5 fill-brand-primary text-brand-primary" />
                      ))}
                    </div>
                    <p className="text-muted-foreground italic leading-relaxed">
                      "{testimonial.content}"
                    </p>
                    <div className="border-t border-border/50 pt-4">
                      <p className="font-semibold text-foreground">{testimonial.name}</p>
                      <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                    </div>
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
                {isAuthenticated ? "Your Journey Continues" : "Your Transformation Starts Today"}
              </h3>
              <p className="text-lg text-white/90 max-w-2xl mx-auto leading-relaxed">
                {isAuthenticated 
                  ? `Welcome back, ${user?.name}! Continue building the mindset and habits that will transform your life.`
                  : "Join our community of mindset masters. Start with generous free tools, track your progress, and upgrade when you're ready to unlock your full potential."
                }
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
                <Link href={isAuthenticated ? "/affirmations" : "/register"}>
                  <Button size="lg" className="bg-white text-brand-primary hover:bg-white/90 shadow-xl text-lg px-8 py-6">
                    {isAuthenticated ? "Start Today's Practice" : "Get Started Free"}
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link href="/login">
                    <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white/10 text-lg px-8 py-6">
                      Sign In
                    </Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <footer className="border-t border-border bg-card/50 backdrop-blur-xl mt-16">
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
