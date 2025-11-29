import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Brain, 
  Zap, 
  Heart, 
  Sparkles,
  AlertCircle,
  ChevronRight
} from "lucide-react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";

const onboardingSlides = [
  {
    id: 1,
    icon: Brain,
    title: "Master Your Mind",
    subtitle: "Pillar 1 of 4",
    description: "Reprogram limiting beliefs, reclaim mental clarity, and take conscious control of your thoughts. When you master your mind, you master your life.",
    gradient: "from-indigo-600 via-purple-600 to-pink-600",
    bgPattern: "from-indigo-950 via-purple-950 to-pink-950"
  },
  {
    id: 2,
    icon: Zap,
    title: "Align with Opportunity",
    subtitle: "Pillar 2 of 4",
    description: "Elevate your energy, protect your frequency, and magnetize the opportunities aligned with your highest potential—without burnout.",
    gradient: "from-violet-600 via-purple-600 to-indigo-600",
    bgPattern: "from-violet-950 via-purple-950 to-indigo-950"
  },
  {
    id: 3,
    icon: Heart,
    title: "Emotional Liberation",
    subtitle: "Pillar 3 of 4",
    description: "Release old emotional blocks, heal past triggers, and step into emotional freedom. Live lighter, clearer, and more authentically.",
    gradient: "from-rose-600 via-pink-600 to-fuchsia-600",
    bgPattern: "from-rose-950 via-pink-950 to-fuchsia-950"
  },
  {
    id: 4,
    icon: Sparkles,
    title: "Quantum Manifestation",
    subtitle: "Pillar 4 of 4",
    description: "Co-create your reality from infinite possibilities. Where focused intention meets inspired action—transform vision into tangible results.",
    gradient: "from-cyan-600 via-blue-600 to-indigo-600",
    bgPattern: "from-cyan-950 via-blue-950 to-indigo-950"
  }
];

export default function WelcomePage() {
  const router = useRouter();
  const { isAuthenticated, loading } = useUniversalAuth();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [showSessionExpiredMessage, setShowSessionExpiredMessage] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const sessionExpired = sessionStorage.getItem("sessionExpired");
    if (sessionExpired === "true") {
      setShowSessionExpiredMessage(true);
      sessionStorage.removeItem("sessionExpired");
      
      const timer = setTimeout(() => {
        setShowSessionExpiredMessage(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!isTransitioning) {
        handleNextSlide();
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [currentSlide, isTransitioning]);

  const currentSlideData = onboardingSlides[currentSlide];
  const Icon = currentSlideData.icon;

  const handleNextSlide = () => {
    setIsTransitioning(true);
    setCurrentSlide((prev) => (prev + 1) % onboardingSlides.length);
    setTimeout(() => setIsTransitioning(false), 500);
  };

  const handlePrevSlide = () => {
    setIsTransitioning(true);
    setCurrentSlide((prev) => (prev - 1 + onboardingSlides.length) % onboardingSlides.length);
    setTimeout(() => setIsTransitioning(false), 500);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 75;
    const isRightSwipe = distance < -75;

    if (isLeftSwipe) {
      handleNextSlide();
    }
    if (isRightSwipe) {
      handlePrevSlide();
    }

    setTouchStart(0);
    setTouchEnd(0);
  };

  const handleLoginClick = () => {
    router.push("/login");
  };

  const handleCreateAccountClick = () => {
    router.push("/register");
  };

  const handleSkip = () => {
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="relative h-screen overflow-hidden bg-black flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-900/20 via-purple-900/10 to-transparent"></div>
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
      className="relative min-h-screen overflow-hidden bg-black"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dynamic animated background based on current slide */}
      <div 
        className={`absolute inset-0 bg-gradient-to-br ${currentSlideData.bgPattern} transition-all duration-1000 ease-in-out`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/5 via-transparent to-black/50"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70"></div>
        
        {/* Animated gradient orbs */}
        <div className={`absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br ${currentSlideData.gradient} rounded-full opacity-20 blur-3xl animate-pulse`}></div>
        <div className={`absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br ${currentSlideData.gradient} rounded-full opacity-20 blur-3xl animate-pulse`} style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Skip button - top right */}
      <button
        onClick={handleSkip}
        className="absolute top-6 right-6 z-50 px-4 py-2 text-sm font-medium text-white/70 hover:text-white transition-colors"
      >
        Skip
      </button>

      {/* Session expired alert */}
      {showSessionExpiredMessage && (
        <div className="absolute top-6 left-6 right-20 z-50 animate-in fade-in slide-in-from-top-4 duration-500">
          <Alert className="bg-amber-500/20 border-amber-500/50 backdrop-blur-xl">
            <AlertCircle className="h-4 w-4 text-amber-400" />
            <AlertDescription className="text-white/90 text-sm">
              Your session has expired. Please sign in again.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Main content container - FIXED LAYOUT */}
      <div className="relative z-10 h-screen flex flex-col justify-between px-6 pt-6 pb-8 safe-area-inset-bottom">
        
        {/* Top section - Logo/Brand - MORE COMPACT */}
        <div className="text-center animate-in fade-in slide-in-from-top duration-700 flex-shrink-0">
          <h1 className="text-xl sm:text-2xl font-bold text-white mb-0.5">
            Thrive Wealthy Life
          </h1>
          <p className="text-xs sm:text-sm text-white/60">
            Transform Your Mindset, Transform Your Wealth
          </p>
        </div>

        {/* Middle section - Pillar content - FLEXIBLE WITH MAX HEIGHT */}
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 sm:space-y-6 animate-in fade-in zoom-in duration-700 overflow-y-auto py-4">
          
          {/* Icon with animated gradient border - SMALLER */}
          <div className="relative flex-shrink-0">
            <div className={`absolute -inset-3 bg-gradient-to-r ${currentSlideData.gradient} rounded-full opacity-30 blur-xl animate-pulse`}></div>
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center border-2 border-white/20 shadow-2xl">
              <Icon className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
            </div>
          </div>

          {/* Pillar subtitle badge - SMALLER */}
          <div className="inline-flex items-center px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 flex-shrink-0">
            <span className="text-[10px] sm:text-xs font-semibold text-white tracking-wide uppercase">
              {currentSlideData.subtitle}
            </span>
          </div>

          {/* Title - RESPONSIVE SIZE */}
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white text-center leading-tight max-w-md px-2 flex-shrink-0">
            {currentSlideData.title}
          </h2>

          {/* Description - RESPONSIVE SIZE */}
          <p className="text-sm sm:text-base md:text-lg text-white/80 text-center leading-relaxed max-w-lg px-4 flex-shrink-0">
            {currentSlideData.description}
          </p>

          {/* Progress dots - SMALLER */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 pt-2 sm:pt-4 flex-shrink-0">
            {onboardingSlides.map((slide, index) => (
              <button
                key={slide.id}
                onClick={() => {
                  setIsTransitioning(true);
                  setCurrentSlide(index);
                  setTimeout(() => setIsTransitioning(false), 500);
                }}
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-500 ${
                  index === currentSlide
                    ? "w-6 sm:w-8 bg-white shadow-lg"
                    : "w-1.5 sm:w-2 bg-white/30 hover:bg-white/50"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Bottom section - CTA buttons - FIXED HEIGHT WITH PROPER SPACING */}
        <div className="space-y-3 sm:space-y-4 animate-in fade-in slide-in-from-bottom duration-700 delay-300 flex-shrink-0">
          
          {/* Primary CTA - Login - TOUCH-FRIENDLY SIZE */}
          <Button
            type="button"
            size="lg"
            onClick={handleLoginClick}
            className={`w-full h-12 sm:h-14 bg-gradient-to-r ${currentSlideData.gradient} hover:opacity-90 text-white font-semibold text-sm sm:text-base shadow-2xl rounded-xl sm:rounded-2xl transition-all transform hover:scale-105 active:scale-95`}
          >
            Log In
            <ChevronRight className="ml-2 w-4 h-4 sm:w-5 sm:h-5" />
          </Button>

          {/* Secondary section - Create account - COMPACT */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex-1 h-px bg-white/20"></div>
              <span className="text-[10px] sm:text-xs font-medium text-white/60 uppercase tracking-wide">
                New User?
              </span>
              <div className="flex-1 h-px bg-white/20"></div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleCreateAccountClick}
              className="w-full h-12 sm:h-14 bg-white/10 hover:bg-white/20 text-white border-2 border-white/30 hover:border-white/50 font-semibold text-sm sm:text-base backdrop-blur-xl rounded-xl sm:rounded-2xl transition-all transform hover:scale-105 active:scale-95"
            >
              Create a free account
            </Button>
          </div>

          {/* Privacy note - SMALLER TEXT */}
          <p className="text-[10px] sm:text-xs text-center text-white/50 px-2 sm:px-4 leading-relaxed">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}
