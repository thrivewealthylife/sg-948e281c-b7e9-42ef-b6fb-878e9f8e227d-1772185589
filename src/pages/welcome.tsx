
import { useState } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Brain, 
  Zap, 
  Heart, 
  Sparkles,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import Link from "next/link";

const pillars = [
  {
    id: 1,
    icon: Brain,
    title: "Master Your Mind",
    description: "Reprogram beliefs, reclaim clarity, and take conscious control. When you run your mind, you run your life.",
    gradient: "from-indigo-500 via-purple-500 to-pink-500",
    bgPattern: "from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30"
  },
  {
    id: 2,
    icon: Zap,
    title: "Energy Mastery",
    description: "Elevate, protect, and direct your energy for peak performance—without burnout.",
    gradient: "from-amber-500 via-orange-500 to-red-500",
    bgPattern: "from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30"
  },
  {
    id: 3,
    icon: Heart,
    title: "Emotional Liberation",
    description: "Release triggers and old emotional blocks. Live lighter, clearer, and free.",
    gradient: "from-rose-500 via-pink-500 to-fuchsia-500",
    bgPattern: "from-rose-50 to-pink-50 dark:from-rose-950/30 dark:to-pink-950/30"
  },
  {
    id: 4,
    icon: Sparkles,
    title: "Quantum Manifestation",
    description: "Create from infinite possibilities with intention and action—where vision meets reality.",
    gradient: "from-cyan-500 via-blue-500 to-indigo-500",
    bgPattern: "from-cyan-50 to-blue-50 dark:from-cyan-950/30 dark:to-blue-950/30"
  }
];

export default function WelcomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const router = useRouter();

  const nextSlide = () => {
    if (currentSlide < pillars.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const currentPillar = pillars[currentSlide];
  const Icon = currentPillar.icon;

  return (
    <div className={`min-h-screen bg-gradient-to-br ${currentPillar.bgPattern} transition-all duration-700 flex flex-col`}>
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Card className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl border-0 overflow-hidden">
            <div className="relative">
              <div className={`absolute inset-0 bg-gradient-to-br ${currentPillar.gradient} opacity-10`}></div>
              
              <div className="relative p-8 md:p-12 space-y-8">
                <div className="text-center space-y-6">
                  <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary shadow-2xl animate-pulse">
                    <Icon className="w-10 h-10 text-white" />
                  </div>

                  <div className="space-y-3">
                    <div className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-brand-primary/20 to-brand-secondary/20 border border-brand-primary/30">
                      <p className="text-sm font-semibold text-brand-primary">
                        Pillar {currentPillar.id} of 4
                      </p>
                    </div>
                    <h2 className="text-3xl md:text-4xl font-bold text-foreground">
                      {currentPillar.title}
                    </h2>
                  </div>

                  <p className="text-lg text-muted-foreground leading-relaxed px-4">
                    {currentPillar.description}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2">
                  {pillars.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => goToSlide(index)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        index === currentSlide
                          ? "w-8 bg-gradient-to-r from-brand-primary to-brand-secondary"
                          : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                      }`}
                      aria-label={`Go to slide ${index + 1}`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between gap-4 pt-4">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={prevSlide}
                    disabled={currentSlide === 0}
                    className="flex-1"
                  >
                    <ChevronLeft className="w-5 h-5 mr-2" />
                    Previous
                  </Button>
                  
                  {currentSlide < pillars.length - 1 ? (
                    <Button
                      size="lg"
                      onClick={nextSlide}
                      className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
                    >
                      Next
                      <ChevronRight className="w-5 h-5 ml-2" />
                    </Button>
                  ) : (
                    <Link href="/login" className="flex-1">
                      <Button
                        size="lg"
                        className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
                      >
                        Get Started
                        <ChevronRight className="w-5 h-5 ml-2" />
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </Card>

          <div className="mt-8 space-y-4">
            <div className="text-center space-y-3">
              <p className="text-sm font-medium text-foreground">
                Already have an account?
              </p>
              <Link href="/login">
                <Button variant="outline" size="lg" className="w-full md:w-auto px-8">
                  Login
                </Button>
              </Link>
            </div>

            <div className="text-center space-y-3">
              <p className="text-sm font-medium text-foreground">
                New to Thrive Wealthy Life?
              </p>
              <Link href="/register">
                <Button size="lg" className="w-full md:w-auto px-8 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg">
                  Create Free Account
                </Button>
              </Link>
            </div>

            <div className="pt-4 space-y-3">
              <p className="text-center text-sm text-muted-foreground">Or continue with</p>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" size="lg">
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Google
                </Button>
                <Button variant="outline" className="flex-1" size="lg">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  Facebook
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            Thrive Wealthy Life
          </h1>
          <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto">
            Master Your Mind and Build Wealth That Lasts a Lifetime
          </p>
        </div>
      </div>
    </div>
  );
}
