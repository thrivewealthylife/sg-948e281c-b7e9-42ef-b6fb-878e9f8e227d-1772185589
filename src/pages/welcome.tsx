import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Brain, 
  Zap, 
  Heart, 
  Sparkles,
  AlertCircle,
  ChevronRight,
  Mail,
  Lock,
  User,
  Loader2,
  X
} from "lucide-react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { loginWithGoogle, loginWithEmail, signUpWithEmail } from "@/lib/universal-auth";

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
  const { isAuthenticated, loading: authLoading } = useUniversalAuth();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [showSessionExpiredMessage, setShowSessionExpiredMessage] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  // Auth modal state
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  // CRITICAL: Instant redirect for authenticated users - BEFORE any content renders
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      console.log("[Welcome] Authenticated user detected - redirecting to /today immediately");
      router.replace("/today");
    }
  }, [isAuthenticated, authLoading, router]);

  // Session expired message check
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
      if (!isTransitioning && !showAuthModal) {
        handleNextSlide();
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [currentSlide, isTransitioning, showAuthModal]);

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

  const handleGoogleSignIn = async () => {
    setAuthError("");
    setIsSubmitting(true);
    
    const { error } = await loginWithGoogle();
    
    if (error) {
      setIsSubmitting(false);
      setAuthError(error.message || "Failed to sign in with Google. Please try again.");
    }
    // CRITICAL: OAuth redirect happens automatically to /auth/callback
    // The callback page handles onboarding checks and redirects to /today → /
    // Users will NEVER return to /welcome after Google sign-in
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setIsSubmitting(true);

    try {
      if (authMode === "login") {
        const { error } = await loginWithEmail(email, password);
        if (error) throw error;
        router.push("/today");
      } else {
        if (!fullName.trim()) {
          throw new Error("Please enter your full name");
        }
        const { error } = await signUpWithEmail(email, password, fullName);
        if (error) throw error;
        router.push("/onboarding");
      }
    } catch (error: any) {
      setAuthError(error.message || "Authentication failed. Please try again.");
      setIsSubmitting(false);
    }
  };

  const openAuthModal = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setShowAuthModal(true);
    setAuthError("");
    setEmail("");
    setPassword("");
    setFullName("");
  };

  const closeAuthModal = () => {
    setShowAuthModal(false);
    setAuthError("");
    setEmail("");
    setPassword("");
    setFullName("");
  };

  // CRITICAL: Don't render welcome page content for authenticated users
  if (authLoading) {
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

  // CRITICAL: If user is authenticated, show nothing while redirecting
  if (isAuthenticated) {
    return null;
  }

  return (
    <div 
      className="relative min-h-screen overflow-hidden bg-black"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dynamic animated background */}
      <div 
        className={`absolute inset-0 bg-gradient-to-br ${currentSlideData.bgPattern} transition-all duration-1000 ease-in-out`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/5 via-transparent to-black/50"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70"></div>
        
        {/* Animated gradient orbs */}
        <div className={`absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br ${currentSlideData.gradient} rounded-full opacity-20 blur-3xl animate-pulse`}></div>
        <div className={`absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br ${currentSlideData.gradient} rounded-full opacity-20 blur-3xl animate-pulse`} style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Session expired alert */}
      {showSessionExpiredMessage && (
        <div className="absolute top-6 left-6 right-6 z-50 animate-in fade-in slide-in-from-top-4 duration-500">
          <Alert className="bg-amber-500/20 border-amber-500/50 backdrop-blur-xl">
            <AlertCircle className="h-4 w-4 text-amber-400" />
            <AlertDescription className="text-white/90 text-sm">
              Your session has expired. Please sign in again.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Main content container */}
      <div className="relative z-10 h-screen flex flex-col justify-between px-6 pt-6 pb-8 safe-area-inset-bottom">
        
        {/* Top section - Logo/Brand */}
        <div className="text-center animate-in fade-in slide-in-from-top duration-700 flex-shrink-0">
          <h1 className="text-xl sm:text-2xl font-bold text-white mb-0.5">
            Thrive Wealthy Life
          </h1>
          <p className="text-xs sm:text-sm text-white/60">
            Transform Your Mindset, Transform Your Wealth
          </p>
        </div>

        {/* Middle section - Pillar content */}
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 sm:space-y-6 animate-in fade-in zoom-in duration-700 overflow-y-auto py-4">
          
          {/* Icon with animated gradient border */}
          <div className="relative flex-shrink-0">
            <div className={`absolute -inset-3 bg-gradient-to-r ${currentSlideData.gradient} rounded-full opacity-30 blur-xl animate-pulse`}></div>
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center border-2 border-white/20 shadow-2xl">
              <Icon className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
            </div>
          </div>

          {/* Pillar subtitle badge */}
          <div className="inline-flex items-center px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 flex-shrink-0">
            <span className="text-[10px] sm:text-xs font-semibold text-white tracking-wide uppercase">
              {currentSlideData.subtitle}
            </span>
          </div>

          {/* Title */}
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white text-center leading-tight max-w-md px-2 flex-shrink-0">
            {currentSlideData.title}
          </h2>

          {/* Description */}
          <p className="text-sm sm:text-base md:text-lg text-white/80 text-center leading-relaxed max-w-lg px-4 flex-shrink-0">
            {currentSlideData.description}
          </p>

          {/* Progress dots */}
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

        {/* Bottom section - CTA buttons */}
        <div className="space-y-3 sm:space-y-4 animate-in fade-in slide-in-from-bottom duration-700 delay-300 flex-shrink-0">
          
          {/* All Auth Buttons in single container with proper ordering */}
          <div className="max-w-md mx-auto space-y-3">
            {/* Google Sign In - Primary CTA */}
            <Button
              type="button"
              size="lg"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className={`w-full h-12 sm:h-14 bg-white hover:bg-white/90 text-gray-900 font-semibold text-sm sm:text-base shadow-2xl rounded-xl sm:rounded-2xl transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-3`}
            >
              {isSubmitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Continue with Google
                </>
              )}
            </Button>

            {/* Divider - NOW between Google and email buttons */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/20"></div>
              <span className="text-[10px] sm:text-xs font-medium text-white/60 uppercase tracking-wide">
                Or
              </span>
              <div className="flex-1 h-px bg-white/20"></div>
            </div>

            {/* Email Auth Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => openAuthModal("login")}
                className="h-12 sm:h-14 bg-white/10 hover:bg-white/20 text-white border-2 border-white/30 hover:border-white/50 font-semibold text-sm sm:text-base backdrop-blur-xl rounded-xl sm:rounded-2xl transition-all transform hover:scale-105 active:scale-95"
              >
                Log In
              </Button>
              
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => openAuthModal("signup")}
                className="h-12 sm:h-14 bg-white/10 hover:bg-white/20 text-white border-2 border-white/30 hover:border-white/50 font-semibold text-sm sm:text-base backdrop-blur-xl rounded-xl sm:rounded-2xl transition-all transform hover:scale-105 active:scale-95"
              >
                Sign Up
              </Button>
            </div>
          </div>

          {/* Privacy note */}
          <p className="text-[10px] sm:text-xs text-center text-white/50 px-2 sm:px-4 leading-relaxed">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div 
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-4 duration-500"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div>
                <h3 className="text-xl font-bold text-foreground">
                  {authMode === "login" ? "Welcome Back" : "Create Account"}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {authMode === "login" 
                    ? "Sign in to continue your journey" 
                    : "Start your transformation today"}
                </p>
              </div>
              <button
                onClick={closeAuthModal}
                className="w-10 h-10 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleEmailAuth} className="p-6 space-y-4">
              {authError && (
                <Alert className="bg-red-500/10 border-red-500/50">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <AlertDescription className="text-red-600 dark:text-red-400 text-sm">
                    {authError}
                  </AlertDescription>
                </Alert>
              )}

              {authMode === "signup" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    Full Name
                  </label>
                  <Input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                    className="h-12"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="h-12"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Lock className="w-4 h-4 text-muted-foreground" />
                  Password
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  minLength={6}
                  className="h-12"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className={`w-full h-12 bg-gradient-to-r ${currentSlideData.gradient} hover:opacity-90 text-white font-semibold shadow-lg`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    {authMode === "login" ? "Signing in..." : "Creating account..."}
                  </>
                ) : (
                  <>
                    {authMode === "login" ? "Sign In" : "Create Account"}
                    <ChevronRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {authMode === "login" 
                    ? "Don't have an account? Sign up" 
                    : "Already have an account? Log in"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}