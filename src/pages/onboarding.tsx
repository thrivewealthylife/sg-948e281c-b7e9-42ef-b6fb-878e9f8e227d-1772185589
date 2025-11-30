import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { Button } from "@/components/ui/button";
import { pillarsService } from "@/services/pillarsService";
import type { Pillar } from "@/services/pillarsService";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GoogleIcon } from "@/components/ui/google-icon";
import { authService } from "@/services/authService";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/router";

const pillarImages: { [key: string]: string } = {
  "Master Your Mind": "/1._Master_Your_Mind.webp",
  "Energy Mastery": "/2._Align_with_Opportunity.webp",
  "Emotional Liberation": "/3._Emotional_Liberation.webp",
  "Belief Transformation": "/4._Belief_System_Reprogramming.webp",
  "Vibrational Alignment": "/5._Vibrational_Alignment.webp",
  "Manifestation Mastery": "/6._Quantum_Manifestation.webp",
};

export default function OnboardingPage() {
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setIsLoading(true);
    pillarsService.getAllPillars()
      .then((data) => {
        setPillars(data);
        setIsLoading(false);
      })
      .catch((error) => {
        console.error("Failed to load pillars:", error);
        setIsLoading(false);
      });
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      await authService.signInWithGoogle("/");
    } catch (error) {
      console.error("Google Sign-In failed:", error);
      toast({
        title: "Sign-In Failed",
        description: "Could not sign in with Google. Please try again.",
        variant: "destructive",
      });
    }
  };

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && currentSlide < pillars.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
    if (isRightSwipe && currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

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

  const slideVariants: Variants = {
    enter: { opacity: 0, x: 100 },
    center: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.5,
        ease: [0.32, 0.72, 0, 1],
      },
    },
    exit: {
      opacity: 0,
      x: -100,
      transition: {
        duration: 0.3,
      },
    },
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-brand-primary/5 via-background to-brand-secondary/10 overflow-hidden">
      {/* Logo Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
        className="absolute top-0 left-0 right-0 z-20 p-6 md:p-8"
      >
        <div className="flex items-center justify-center gap-3">
          <Image src="/TWL-Favicon.svg" alt="TWL Logo" width={40} height={40} className="drop-shadow-lg" />
          <h1 className="text-2xl md:text-3xl font-black tracking-tight bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent">
            Thrive Wealthy Life
          </h1>
        </div>
      </motion.div>

      {/* Main Content Area */}
      <div className="absolute inset-0 pt-24 pb-56 md:pb-48">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <div className="relative w-full max-w-2xl mx-auto px-6 h-[70vh]">
              <div className="absolute inset-0 bg-gradient-to-b from-muted/50 to-muted/20 rounded-3xl animate-pulse" />
            </div>
          </div>
        ) : pillars.length > 0 ? (
          <div
            className="relative h-full px-4 md:px-8"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="h-full flex items-center justify-center"
              >
                <div className="relative w-full max-w-2xl mx-auto h-[70vh] md:h-[75vh]">
                  {/* Background Image with Overlay */}
                  <div className="absolute inset-0 rounded-3xl overflow-hidden shadow-2xl">
                    {pillarImages[pillars[currentSlide].name] ? (
                      <>
                        <Image
                          src={pillarImages[pillars[currentSlide].name]}
                          alt={pillars[currentSlide].name}
                          fill
                          className="object-cover"
                          priority={currentSlide === 0}
                        />
                        {/* Gradient Overlay for Text Readability */}
                        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />
                      </>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-primary/30 to-brand-secondary/30 flex items-center justify-center">
                        <span className="text-9xl opacity-20">✨</span>
                      </div>
                    )}
                  </div>

                  {/* Pillar Number Badge */}
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 260, damping: 20 }}
                    className="absolute top-6 left-6 md:top-8 md:left-8 z-10 bg-white/95 backdrop-blur-sm rounded-full w-14 h-14 md:w-16 md:h-16 flex items-center justify-center shadow-2xl border-2 border-white/50"
                  >
                    <span className="text-brand-primary font-black text-2xl md:text-3xl">{currentSlide + 1}</span>
                  </motion.div>

                  {/* Text Content Overlay */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-8 md:px-12 text-center z-10">
                    <motion.h2
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15, duration: 0.6 }}
                      className="text-4xl md:text-6xl lg:text-7xl font-black text-white mb-6 md:mb-8 leading-tight tracking-tight drop-shadow-2xl"
                    >
                      {pillars[currentSlide].name}
                    </motion.h2>
                    <motion.p
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3, duration: 0.6 }}
                      className="text-lg md:text-xl lg:text-2xl text-white/95 max-w-xl leading-relaxed font-medium drop-shadow-lg"
                    >
                      {pillars[currentSlide].description}
                    </motion.p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Navigation Arrows (Desktop) */}
            {currentSlide > 0 && (
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={prevSlide}
                className="hidden md:flex absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white backdrop-blur-sm rounded-full w-14 h-14 items-center justify-center shadow-2xl transition-all hover:scale-110 border-2 border-white/50 z-10"
                aria-label="Previous pillar"
              >
                <ChevronLeft className="w-7 h-7 text-brand-primary" />
              </motion.button>
            )}
            {currentSlide < pillars.length - 1 && (
              <motion.button
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={nextSlide}
                className="hidden md:flex absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white backdrop-blur-sm rounded-full w-14 h-14 items-center justify-center shadow-2xl transition-all hover:scale-110 border-2 border-white/50 z-10"
                aria-label="Next pillar"
              >
                <ChevronRight className="w-7 h-7 text-brand-primary" />
              </motion.button>
            )}

            {/* Dot Indicators */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-2.5 z-10"
            >
              {pillars.map((_, index) => (
                <motion.button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  whileHover={{ scale: 1.3 }}
                  whileTap={{ scale: 0.9 }}
                  className={`transition-all duration-300 rounded-full shadow-lg ${
                    index === currentSlide
                      ? "w-10 h-3 bg-white"
                      : "w-3 h-3 bg-white/40 hover:bg-white/60"
                  }`}
                  aria-label={`Go to pillar ${index + 1}`}
                />
              ))}
            </motion.div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <p className="text-muted-foreground text-lg">No pillars available</p>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
        className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background/98 to-background/95 backdrop-blur-xl border-t border-border/50 shadow-2xl z-30"
      >
        <div className="max-w-md mx-auto px-6 py-6 space-y-4">
          {/* Welcome Message */}
          <div className="text-center mb-2">
            <h3 className="text-xl md:text-2xl font-bold text-foreground mb-2">
              Welcome to Your Transformation
            </h3>
            <p className="text-sm md:text-base text-muted-foreground">
              Start your journey to abundance and clarity
            </p>
          </div>

          {/* Primary CTA: Continue with Google */}
          <Button
            size="lg"
            className="w-full h-14 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 shadow-lg hover:shadow-xl transition-all text-base font-semibold"
            onClick={handleGoogleSignIn}
          >
            <GoogleIcon className="w-5 h-5 mr-3" />
            Continue with Google
          </Button>

          {/* Secondary Actions: Sign Up / Sign In */}
          <div className="flex items-center gap-3">
            <Button
              size="lg"
              className="flex-1 h-14 bg-gradient-to-r from-brand-primary to-brand-primary/90 hover:from-brand-primary/90 hover:to-brand-primary/80 text-white shadow-lg hover:shadow-xl transition-all font-semibold"
              onClick={() => router.push("/register")}
            >
              Sign Up
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="flex-1 h-14 border-2 border-border hover:bg-accent transition-all font-semibold"
              onClick={() => router.push("/login")}
            >
              Sign In
            </Button>
          </div>

          {/* Footer Links */}
          <p className="text-center text-xs text-muted-foreground pt-2">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="underline hover:text-foreground transition-colors">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
