import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pillarsService } from "@/services/pillarsService";
import type { Pillar } from "@/services/pillarsService";
import { useRouter } from "next/router";
import { MessageCircle, Brain, Sparkles, Target, Zap, Heart } from "lucide-react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";

const pillarDetails: { [key: string]: { image: string; subtitle: string; color: string } } = {
  "Master Your Mind": {
    image: "/1._Master_Your_Mind.webp",
    subtitle: "500+ visualizations, meditations, and affirmations for unstoppable success.",
    color: "from-green-900/70 to-background",
  },
  "Energy Mastery": {
    image: "/2._Align_with_Opportunity.webp",
    subtitle: "Align your personal frequency with the opportunities you desire.",
    color: "from-purple-900/70 to-background",
  },
  "Emotional Liberation": {
    image: "/3._Emotional_Liberation.webp",
    subtitle: "Let go of the limiting beliefs or fears that hold you back.",
    color: "from-blue-900/70 to-background",
  },
  "Belief Transformation": {
    image: "/4._Belief_System_Reprogramming.webp",
    subtitle: "Reprogram your subconscious mind to create a new reality.",
    color: "from-red-900/70 to-background",
  },
  "Vibrational Alignment": {
    image: "/5._Vibrational_Alignment.webp",
    subtitle: "Tune your energy to attract wealth, health, and love.",
    color: "from-yellow-900/70 to-background",
  },
  "Manifestation Mastery": {
    image: "/6._Quantum_Manifestation.webp",
    subtitle: "Learn the art and science of bringing your desires into reality.",
    color: "from-indigo-900/70 to-background",
  },
};

const aiCoachFeatures = [
  {
    icon: <MessageCircle className="w-5 h-5" />,
    title: "24/7 Personal Guidance",
    description: "Get instant support whenever you need it"
  },
  {
    icon: <Brain className="w-5 h-5" />,
    title: "AI-Powered Insights",
    description: "Personalized recommendations based on your journey"
  },
  {
    icon: <Target className="w-5 h-5" />,
    title: "Goal Tracking",
    description: "Track your progress and celebrate wins"
  },
  {
    icon: <Heart className="w-5 h-5" />,
    title: "Emotional Support",
    description: "Compassionate coaching when you need it most"
  }
];

export default function OnboardingPage() {
  const { user, loading: authLoading } = useUniversalAuth();
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showAICoach, setShowAICoach] = useState(false);
  const router = useRouter();

  // FIXED: Redirect authenticated users to homepage
  useEffect(() => {
    if (authLoading) return;
    
    if (user) {
      router.replace("/");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    setIsLoading(true);
    pillarsService.getAllPillars()
      .then((data) => {
        const orderedPillars = data.sort((a, b) => a.order_index - b.order_index);
        setPillars(orderedPillars);
        setIsLoading(false);
      })
      .catch((error) => {
        console.error("Failed to load pillars:", error);
        setIsLoading(false);
      });
  }, []);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => {
        const nextSlide = (prev + 1) % (pillars.length + 1);
        if (nextSlide === pillars.length) {
          setShowAICoach(true);
        } else {
          setShowAICoach(false);
        }
        return nextSlide;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [pillars.length]);

  const handleGetStarted = () => {
    router.push("/register");
  };

  const handleLogin = () => {
    router.push("/login");
  };

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-brand-primary"></div>
      </div>
    );
  }

  // If user is authenticated, show nothing (redirect happening)
  if (user) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-brand-primary"></div>
      </div>
    );
  }

  const currentPillar = pillars[currentSlide];
  const details = currentPillar ? pillarDetails[currentPillar.name] : null;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      {/* Background Image with Gradient Overlay */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          {showAICoach ? (
            <div className="relative w-full h-full bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
              {/* Animated gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/50" />
              {/* Subtle pattern */}
              <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjEpIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')]" />
            </div>
          ) : details?.image ? (
            <div className="relative w-full h-full">
              <Image
                src={details.image}
                alt={currentPillar?.name || "Onboarding"}
                fill
                className="object-cover object-center"
                priority
                quality={90}
              />
              {/* Multi-layer gradient overlay for better text readability */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black/80" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>
      
      {/* Content Container */}
      <div className="relative z-10 flex flex-col items-center justify-between h-full px-6 py-12 md:py-16">
        
        {/* Brand Header with Logo - Top */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="flex-shrink-0 w-full flex justify-center"
        >
          <div className="flex items-center gap-4">
            <Image
              src="/TWL-Favicon.svg"
              alt="Thrive Wealthy Life Logo"
              width={48}
              height={48}
              className="w-12 h-12 md:w-14 md:h-14"
              priority
            />
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-wide">
              Thrive Wealthy Life
            </h2>
          </div>
        </motion.div>

        {/* Main Content - Centered */}
        <div className="flex-1 flex flex-col items-center justify-center text-center max-w-4xl w-full">
          <AnimatePresence mode="wait">
            {showAICoach ? (
              <motion.div
                key="ai-coach"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -40 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="space-y-8 w-full"
              >
                {/* AI Coach Badge */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="flex justify-center"
                >
                  <Badge className="bg-gradient-to-r from-purple-500 to-blue-500 text-white px-6 py-2 text-lg font-bold border-0 shadow-2xl">
                    <Sparkles className="w-5 h-5 mr-2" />
                    Introducing TWL AI Coach
                  </Badge>
                </motion.div>

                {/* Main Title */}
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white leading-tight tracking-tight">
                  Your Personal AI
                  <br />
                  <span className="bg-gradient-to-r from-purple-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
                    Transformation Coach
                  </span>
                </h1>
                
                {/* Description */}
                <p className="text-lg md:text-xl lg:text-2xl text-white/90 font-light leading-relaxed max-w-2xl mx-auto">
                  Get personalized guidance, instant support, and AI-powered insights
                  tailored to your unique transformation journey.
                </p>

                {/* Features Grid */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto mt-8"
                >
                  {aiCoachFeatures.map((feature, index) => (
                    <motion.div
                      key={feature.title}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + index * 0.1, duration: 0.5 }}
                      className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 hover:bg-white/15 transition-all"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg">
                          {feature.icon}
                        </div>
                        <div className="text-left flex-1">
                          <h3 className="text-white font-bold text-base mb-1">
                            {feature.title}
                          </h3>
                          <p className="text-white/70 text-sm leading-snug">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key={`content-${currentSlide}`}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -40 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="space-y-6"
              >
                {/* Pillar Name - Main Title */}
                <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white leading-tight tracking-tight">
                  {currentPillar?.name || "Welcome"}
                </h1>
                
                {/* Subtitle */}
                <p className="text-xl md:text-2xl lg:text-3xl text-white/95 font-light leading-relaxed max-w-2xl mx-auto">
                  {details?.subtitle}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Section - CTA and Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="flex-shrink-0 w-full max-w-md space-y-8"
        >
          {/* Dot Indicators */}
          <div className="flex items-center justify-center gap-3">
            {[...pillars, { name: "AI Coach" }].map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  setCurrentSlide(index);
                  setShowAICoach(index === pillars.length);
                }}
                className={`transition-all duration-300 rounded-full ${
                  index === currentSlide
                    ? "w-12 h-3 bg-white shadow-lg"
                    : "w-3 h-3 bg-white/40 hover:bg-white/70"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="space-y-4">
            <Button
              size="lg"
              className="w-full h-16 bg-white hover:bg-white/90 text-gray-900 font-bold text-xl shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-white/20"
              onClick={handleGetStarted}
            >
              Get Started
            </Button>
            
            <p className="text-lg text-white/90 text-center">
              Already have an account?{" "}
              <button 
                onClick={handleLogin}
                className="font-bold text-white underline decoration-2 underline-offset-4 hover:text-white/80 transition-colors"
              >
                Login
              </button>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}