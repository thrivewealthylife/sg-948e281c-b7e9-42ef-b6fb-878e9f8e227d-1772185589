
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Brain, 
  Zap, 
  Heart, 
  Sparkles
} from "lucide-react";
import Link from "next/link";

const pillars = [
  {
    id: 1,
    icon: Brain,
    title: "Master Your Mind",
    description: "Reprogram beliefs, reclaim clarity, and take conscious control. When you run your mind, you run your life.",
    gradient: "from-indigo-500 via-purple-500 to-pink-500",
    bgImage: "radial-gradient(circle at 20% 50%, rgba(99, 102, 241, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(168, 85, 247, 0.15) 0%, transparent 50%)"
  },
  {
    id: 2,
    icon: Zap,
    title: "Energy Mastery",
    description: "Elevate, protect, and direct your energy for peak performance—without burnout.",
    gradient: "from-amber-500 via-orange-500 to-red-500",
    bgImage: "radial-gradient(circle at 30% 20%, rgba(251, 146, 60, 0.15) 0%, transparent 50%), radial-gradient(circle at 70% 70%, rgba(239, 68, 68, 0.15) 0%, transparent 50%)"
  },
  {
    id: 3,
    icon: Heart,
    title: "Emotional Liberation",
    description: "Release triggers and old emotional blocks. Live lighter, clearer, and free.",
    gradient: "from-rose-500 via-pink-500 to-fuchsia-500",
    bgImage: "radial-gradient(circle at 40% 40%, rgba(244, 114, 182, 0.15) 0%, transparent 50%), radial-gradient(circle at 60% 80%, rgba(232, 121, 249, 0.15) 0%, transparent 50%)"
  },
  {
    id: 4,
    icon: Sparkles,
    title: "Quantum Manifestation",
    description: "Create from infinite possibilities with intention and action—where vision meets reality.",
    gradient: "from-cyan-500 via-blue-500 to-indigo-500",
    bgImage: "radial-gradient(circle at 50% 30%, rgba(59, 130, 246, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(99, 102, 241, 0.15) 0%, transparent 50%)"
  }
];

export default function WelcomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const currentPillar = pillars[currentSlide];
  const Icon = currentPillar.icon;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % pillars.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStart - touchEnd > 75) {
      setCurrentSlide((prev) => (prev + 1) % pillars.length);
    }
    if (touchStart - touchEnd < -75) {
      setCurrentSlide((prev) => (prev - 1 + pillars.length) % pillars.length);
    }
  };

  return (
    <div 
      className="relative min-h-screen overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div 
        className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 transition-all duration-1000"
        style={{ background: currentPillar.bgImage }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/30 to-black/60"></div>
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center space-y-8 pt-20 pb-32">
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
              Thrive Wealthy Life
            </h1>
            <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto font-light">
              Master Your Mind and Build Wealth That Lasts a Lifetime
            </p>
          </div>

          <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center animate-pulse shadow-2xl border border-white/20">
            <Icon className="w-10 h-10 text-white" />
          </div>

          <div className="space-y-4 max-w-md mx-auto animate-in fade-in slide-in-from-bottom-6 duration-700 delay-300">
            <div className="inline-block px-4 py-2 rounded-full bg-white/10 backdrop-blur-xl border border-white/20">
              <p className="text-sm font-semibold text-white/90">
                Pillar {currentPillar.id} of 4
              </p>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white">
              {currentPillar.title}
            </h2>
            <p className="text-base md:text-lg text-white/80 leading-relaxed px-6">
              {currentPillar.description}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-4">
            {pillars.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`h-2 rounded-full transition-all duration-500 ${
                  index === currentSlide
                    ? "w-8 bg-white"
                    : "w-2 bg-white/30 hover:bg-white/50"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="relative z-20 px-6 pb-10 space-y-4">
          <Link href="/login" className="block">
            <Button
              size="lg"
              className="w-full h-14 bg-white hover:bg-white/90 text-slate-900 font-semibold text-lg shadow-2xl rounded-2xl"
            >
              Log In
            </Button>
          </Link>

          <div className="text-center space-y-3">
            <p className="text-sm font-medium text-white/90">
              New to Thrive Wealthy Life?
            </p>
            <Link href="/login" className="block">
              <Button
                variant="outline"
                size="lg"
                className="w-full h-14 bg-transparent hover:bg-white/10 text-white border-2 border-white/30 hover:border-white/50 font-semibold text-lg backdrop-blur-xl rounded-2xl"
              >
                Create a free account
              </Button>
            </Link>
          </div>

          <div className="pt-4 space-y-3">
            <p className="text-center text-sm text-white/70">Or sign up with</p>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1 h-12 bg-white/10 hover:bg-white/20 text-white border-white/20 hover:border-white/30 backdrop-blur-xl rounded-xl"
                size="lg"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 h-12 bg-white/10 hover:bg-white/20 text-white border-white/20 hover:border-white/30 backdrop-blur-xl rounded-xl"
                size="lg"
              >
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
  );
}
