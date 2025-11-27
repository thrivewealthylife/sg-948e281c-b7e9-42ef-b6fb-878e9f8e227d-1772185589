import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Brain, 
  Zap, 
  Heart, 
  Sparkles,
  AlertCircle
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";

const pillars = [
  {
    id: 1,
    icon: Brain,
    title: "Master Your Mind",
    description: "Reprogram beliefs, reclaim clarity, and take conscious control. When you run your mind, you run your life.",
    gradient: "from-indigo-500 via-purple-500 to-pink-500"
  },
  {
    id: 2,
    icon: Zap,
    title: "Energy Mastery",
    description: "Elevate, protect, and direct your energy for peak performance—without burnout.",
    gradient: "from-violet-500 via-purple-500 to-indigo-500"
  },
  {
    id: 3,
    icon: Heart,
    title: "Emotional Liberation",
    description: "Release triggers and old emotional blocks. Live lighter, clearer, and free.",
    gradient: "from-rose-500 via-pink-500 to-fuchsia-500"
  },
  {
    id: 4,
    icon: Sparkles,
    title: "Quantum Manifestation",
    description: "Create from infinite possibilities with intention and action—where vision meets reality.",
    gradient: "from-cyan-500 via-blue-500 to-indigo-500"
  }
];

export default function WelcomePage() {
  const router = useRouter();
  const { isAuthenticated, profile, isLoading } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [showSessionExpiredMessage, setShowSessionExpiredMessage] = useState(false);
  const hasRedirected = useRef(false);

  // Check for session expiration on mount
  useEffect(() => {
    const sessionExpired = sessionStorage.getItem('sessionExpired');
    if (sessionExpired === 'true') {
      setShowSessionExpiredMessage(true);
      sessionStorage.removeItem('sessionExpired');
      
      const timer = setTimeout(() => {
        setShowSessionExpiredMessage(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, []);

  // Handle authenticated user redirect with guards to prevent loops
  useEffect(() => {
    // Prevent multiple redirects
    if (hasRedirected.current) return;
    
    // Only redirect if:
    // 1. We're done loading
    // 2. User is authenticated
    // 3. We haven't already redirected
    if (!isLoading && isAuthenticated) {
      hasRedirected.current = true;
      
      // Small delay to ensure auth state is stable
      const redirectTimer = setTimeout(() => {
        if (!profile?.full_name || !profile?.plan) {
          router.replace("/onboarding");
        } else {
          router.replace("/today");
        }
      }, 100);
      
      return () => clearTimeout(redirectTimer);
    }
  }, [isAuthenticated, profile, isLoading, router]);

  const currentPillar = pillars[currentSlide];
  const Icon = currentPillar.icon;

  // Auto-advance slides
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

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="relative h-screen overflow-hidden bg-black flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 opacity-90">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-purple-900/10 to-transparent"></div>
        </div>
        <div className="relative z-10 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center animate-pulse">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <p className="text-white/70 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="relative h-screen overflow-hidden bg-black"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 opacity-90">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-purple-900/10 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80"></div>
      </div>

      <div className="relative z-10 h-full flex flex-col justify-between">
        {/* Session Expired Alert */}
        {showSessionExpiredMessage && (
          <div className="absolute top-4 left-4 right-4 z-50 animate-in fade-in slide-in-from-top-4 duration-500">
            <Alert className="bg-amber-500/20 border-amber-500/50 backdrop-blur-xl">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <AlertDescription className="text-white/90 text-sm">
                Your session has expired. Please sign in again to continue.
              </AlertDescription>
            </Alert>
          </div>
        )}

        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center space-y-5 py-8">
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
              Thrive Wealthy Life
            </h1>
            <p className="text-base md:text-lg text-white/80 max-w-xl mx-auto font-light">
              Master Your Mind and Build Wealth That Lasts a Lifetime
            </p>
          </div>

          <div className="w-16 h-16 rounded-full bg-white/5 backdrop-blur-xl flex items-center justify-center animate-pulse shadow-2xl border border-white/10">
            <Icon className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-3 max-w-md mx-auto animate-in fade-in slide-in-from-bottom-6 duration-700 delay-300">
            <div className="inline-block px-3 py-1.5 rounded-full bg-white/5 backdrop-blur-xl border border-white/10">
              <p className="text-xs font-semibold text-white/80">
                Pillar {currentPillar.id} of 4
              </p>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              {currentPillar.title}
            </h2>
            <p className="text-sm md:text-base text-white/70 leading-relaxed px-4">
              {currentPillar.description}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2">
            {pillars.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  index === currentSlide
                    ? "w-6 bg-white"
                    : "w-1.5 bg-white/20 hover:bg-white/40"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="relative z-20 px-6 pb-8 space-y-3 flex flex-col items-center">
          <Link href="/login" className="w-full max-w-sm">
            <Button
              size="lg"
              className="w-full h-12 bg-white hover:bg-white/90 text-slate-900 font-semibold text-base shadow-2xl rounded-2xl transition-all"
            >
              Log In
            </Button>
          </Link>

          <div className="w-full max-w-sm space-y-2">
            <p className="text-xs font-medium text-white/70 text-center">
              New to Thrive Wealthy Life?
            </p>
            <Link href="/register" className="block">
              <Button
                variant="outline"
                size="lg"
                className="w-full h-12 bg-transparent hover:bg-white/10 text-white hover:text-white border-2 border-white/20 hover:border-white/40 font-semibold text-base backdrop-blur-xl rounded-2xl transition-all"
              >
                Create a free account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
