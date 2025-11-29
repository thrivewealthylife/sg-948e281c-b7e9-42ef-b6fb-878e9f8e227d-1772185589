
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { pillarsService } from "@/services/pillarsService";
import type { Pillar } from "@/services/pillarsService";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { GoogleIcon } from "@/components/ui/google-icon";
import { authService } from "@/services/authService";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/router";

const pillarImages: { [key: string]: string } = {
  "Master Your Mind": "/1._Master_Your_Mind.webp",
  "Align with Opportunity": "/2._Align_with_Opportunity.webp",
  "Emotional Liberation": "/3._Emotional_Liberation.webp",
  "Belief System Reprogramming": "/4._Belief_System_Reprogramming.webp",
  "Vibrational Alignment": "/5._Vibrational_Alignment.webp",
  "Quantum Manifestation": "/6._Quantum_Manifestation.webp",
};

export default function OnboardingPage() {
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    pillarsService.getAllPillars().then(setPillars);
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

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-background via-brand-secondary/5 to-background overflow-hidden">
      {/* Mobile-First Header */}
      <div className="absolute top-0 left-0 right-0 z-10 p-4 bg-gradient-to-b from-background/95 to-transparent backdrop-blur-sm">
        <div className="flex items-center justify-center">
          <Image src="/TWL-Favicon.svg" alt="TWL Logo" width={32} height={32} />
          <h1 className="ml-2 text-xl font-bold">Thrive Wealthy Life</h1>
        </div>
      </div>

      {/* Welcome Message */}
      <div className="pt-20 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-2xl md:text-3xl font-extrabold text-foreground">
            Welcome to Your Transformation
          </h2>
          <p className="mt-3 text-muted-foreground text-sm md:text-base max-w-md mx-auto">
            Discover the 6 pillars that will guide you to abundance, clarity, and a life you love.
          </p>
        </motion.div>
      </div>

      {/* Swipeable Pillar Cards Carousel */}
      <div className="relative mt-8 px-4" style={{ height: "calc(100vh - 320px)" }}>
        {pillars.length > 0 && (
          <>
            <div
              className="relative h-full overflow-hidden"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide}
                  initial={{ opacity: 0, x: 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ duration: 0.3 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <Card className="w-full max-w-md h-full max-h-[500px] overflow-hidden shadow-2xl border-2 border-brand-primary/30">
                    <CardContent className="p-0 h-full flex flex-col">
                      {/* Pillar Image */}
                      <div className="relative h-2/3 overflow-hidden">
                        <Image
                          src={pillarImages[pillars[currentSlide].name] || "/4._Belief_System_Reprogramming.webp"}
                          alt={pillars[currentSlide].name}
                          layout="fill"
                          objectFit="cover"
                          className="transition-transform duration-500 hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                        
                        {/* Pillar Number Badge */}
                        <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm rounded-full w-10 h-10 flex items-center justify-center shadow-lg">
                          <span className="text-brand-primary font-bold text-lg">{currentSlide + 1}</span>
                        </div>
                      </div>

                      {/* Pillar Info */}
                      <div className="p-6 flex-1 flex flex-col justify-center bg-background">
                        <h3 className="text-xl md:text-2xl font-bold text-foreground mb-3">
                          {pillars[currentSlide].name}
                        </h3>
                        <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
                          {pillars[currentSlide].description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Navigation Arrows (Desktop) */}
            <div className="hidden md:block">
              {currentSlide > 0 && (
                <button
                  onClick={prevSlide}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white backdrop-blur-sm rounded-full p-3 shadow-lg transition-all"
                  aria-label="Previous pillar"
                >
                  <ChevronLeft className="w-6 h-6 text-brand-primary" />
                </button>
              )}
              {currentSlide < pillars.length - 1 && (
                <button
                  onClick={nextSlide}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white backdrop-blur-sm rounded-full p-3 shadow-lg transition-all"
                  aria-label="Next pillar"
                >
                  <ChevronRight className="w-6 h-6 text-brand-primary" />
                </button>
              )}
            </div>

            {/* Dot Indicators */}
            <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-2">
              {pillars.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`transition-all rounded-full ${
                    index === currentSlide
                      ? "w-8 h-2 bg-brand-primary"
                      : "w-2 h-2 bg-muted-foreground/30"
                  }`}
                  aria-label={`Go to pillar ${index + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Sticky Bottom Action Bar (3-Button System) */}
      <div className="fixed bottom-0 left-0 right-0 bg-background/98 backdrop-blur-md border-t border-border p-4 shadow-2xl">
        <div className="max-w-md mx-auto space-y-3">
          {/* Primary CTA: Continue with Google */}
          <Button
            size="lg"
            className="w-full bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 shadow-md"
            onClick={handleGoogleSignIn}
          >
            <GoogleIcon className="w-5 h-5 mr-3" />
            Continue with Google
          </Button>

          {/* Secondary Actions: Sign Up / Sign In */}
          <div className="flex items-center gap-3">
            <Button
              size="lg"
              className="flex-1 bg-brand-primary hover:bg-brand-primary/90 text-white shadow-md"
              onClick={() => router.push("/register")}
            >
              Sign Up
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="flex-1 border-2"
              onClick={() => router.push("/login")}
            >
              Sign In
            </Button>
          </div>

          {/* Footer Links */}
          <p className="text-center text-xs text-muted-foreground pt-2">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="underline hover:text-foreground">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline hover:text-foreground">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
