
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  Sparkles, 
  Brain, 
  Eye, 
  Heart, 
  BookOpen, 
  ImageIcon, 
  Target,
  ArrowRight,
  Star,
  Zap,
  TrendingUp
} from "lucide-react";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("home");

  const features = [
    {
      icon: Sparkles,
      title: "Affirmations",
      description: "Daily positive affirmations with AI voice playback",
      color: "from-amber-400 to-orange-500",
      href: "/affirmations"
    },
    {
      icon: Brain,
      title: "Meditation",
      description: "Guided meditation sessions with progress tracking",
      color: "from-blue-400 to-indigo-500",
      href: "/meditation"
    },
    {
      icon: Eye,
      title: "Visualization",
      description: "Interactive visualization journeys with audio",
      color: "from-purple-400 to-pink-500",
      href: "/visualization"
    },
    {
      icon: Heart,
      title: "Gratitude",
      description: "Daily gratitude journaling with AI insights",
      color: "from-rose-400 to-red-500",
      href: "/gratitude"
    },
    {
      icon: BookOpen,
      title: "Journaling",
      description: "Free-flow journaling with AI reflection",
      color: "from-teal-400 to-cyan-500",
      href: "/journaling"
    },
    {
      icon: ImageIcon,
      title: "Vision Board",
      description: "Create inspiring digital vision boards",
      color: "from-violet-400 to-purple-500",
      href: "/vision-board"
    },
    {
      icon: Target,
      title: "Habit Tracker",
      description: "Monitor daily habits with streak visualization",
      color: "from-green-400 to-emerald-500",
      href: "/habits"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900">
      {/* Header */}
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
              <Star className="w-6 h-6 text-white" fill="white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 dark:from-amber-400 dark:to-orange-400 bg-clip-text text-transparent">
                Thrive Wealthy Life
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">Your Digital Sanctuary</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeSwitch />
            <Button variant="outline" size="sm" className="hidden sm:flex">
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20">
            <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="text-sm font-medium text-amber-900 dark:text-amber-200">
              Holistic Self-Development Platform
            </span>
          </div>

          <h2 className="text-4xl md:text-6xl font-bold text-slate-900 dark:text-white leading-tight">
            Align Your Mind, Energy,
            <br />
            <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 dark:from-amber-400 dark:via-orange-400 dark:to-rose-400 bg-clip-text text-transparent">
              and Wealth
            </span>
          </h2>

          <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
            A complete digital sanctuary integrating affirmations, meditation, visualization, 
            journaling, gratitude, and habit tracking in one beautiful platform.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Button size="lg" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-xl hover:shadow-2xl transition-all">
              Start Your Journey
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button size="lg" variant="outline">
              Explore Features
            </Button>
          </div>

          <div className="flex items-center justify-center gap-8 pt-8 text-sm text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-600" />
              <span>Track Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-blue-600" />
              <span>AI-Powered</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-600" />
              <span>Holistic Growth</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h3 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Everything You Need to Thrive
            </h3>
            <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Seven powerful modules designed to transform your mindset and manifest your dreams
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Link key={index} href={feature.href}>
                  <Card className="group cursor-pointer hover:shadow-2xl transition-all duration-300 border-slate-200/50 dark:border-slate-700/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm hover:-translate-y-1">
                    <CardContent className="p-6 space-y-4">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h4 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                          {feature.title}
                        </h4>
                        <p className="text-slate-600 dark:text-slate-400 text-sm">
                          {feature.description}
                        </p>
                      </div>
                      <div className="flex items-center text-sm font-medium text-amber-600 dark:text-amber-400 group-hover:gap-2 gap-1 transition-all">
                        <span>Get Started</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Card className="border-0 bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white shadow-2xl">
            <CardContent className="p-8 md:p-12 text-center space-y-6">
              <h3 className="text-3xl md:text-4xl font-bold">
                Ready to Transform Your Life?
              </h3>
              <p className="text-lg text-white/90 max-w-2xl mx-auto">
                Join thousands of others on their journey to personal growth, mindset mastery, and manifestation.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
                <Button size="lg" variant="secondary" className="bg-white text-amber-600 hover:bg-white/90">
                  Start Free Trial
                </Button>
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                  View Pricing
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                <Star className="w-5 h-5 text-white" fill="white" />
              </div>
              <span className="font-semibold text-slate-900 dark:text-white">Thrive Wealthy Life</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              © 2025 Thrive Wealthy Life. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
