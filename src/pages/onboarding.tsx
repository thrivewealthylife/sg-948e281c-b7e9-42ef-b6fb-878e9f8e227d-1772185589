import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { pillarsService } from "@/services/pillarsService";
import type { Pillar } from "@/services/pillarsService";
import { useRouter } from "next/router";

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

export default function OnboardingPage() {
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const router = useRouter();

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
      setCurrentSlide((prev) => (prev + 1) % (pillars.length || 1));
    }, 5000); // Change slide every 5 seconds
    return () => clearInterval(interval);
  }, [pillars.length]);


  if (isLoading) {
    return <div className="fixed inset-0 bg-background flex items-center justify-center"><div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-brand-primary"></div></div>;
  }

  const currentPillar = pillars[currentSlide];
  const details = pillarDetails[currentPillar?.name] || Object.values(pillarDetails)[0];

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
          {details.image && (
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
          )}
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
        <div className="flex-1 flex flex-col items-center justify-center text-center max-w-3xl">
          <AnimatePresence mode="wait">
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
                {details.subtitle}
              </p>
            </motion.div>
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
            {pillars.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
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
              onClick={() => router.push("/register")}
            >
              Get Started
            </Button>
            
            <p className="text-lg text-white/90 text-center">
              Already have an account?{" "}
              <Link 
                href="/login" 
                className="font-bold text-white underline decoration-2 underline-offset-4 hover:text-white/80 transition-colors"
              >
                Login
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}