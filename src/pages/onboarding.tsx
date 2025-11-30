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
    <div className="fixed inset-0 overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.0 }}
          className={`absolute inset-0 bg-gradient-to-t ${details.color}`}
        >
          {details.image && (
             <Image
                src={details.image}
                alt={currentPillar?.name || "Onboarding"}
                fill
                className="object-cover object-top opacity-30"
                priority
              />
          )}
        </motion.div>
      </AnimatePresence>
      
      <div className="relative z-10 flex flex-col h-full text-white">
        {/* Top Section - Brand Logo and Title */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex-shrink-0 pt-8 pb-4 text-center"
        >
          <div className="flex items-center justify-center gap-3 mb-2">
            <Image src="/TWL-Favicon.svg" alt="TWL Logo" width={48} height={48} />
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Thrive Wealthy Life
            </h1>
          </div>
        </motion.div>

        {/* Middle Section - Main Content */}
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <motion.div
            key={`content-${currentSlide}`}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-md"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              {currentPillar?.name || "Welcome"}
            </h2>
            <p className="text-lg md:text-xl text-white/90 mb-8">
              {details.subtitle}
            </p>
          </motion.div>
        </div>

        {/* Bottom Section - Buttons and Login */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex-shrink-0 px-6 pb-8 md:pb-12 text-center"
        >
          {/* Dot Indicators */}
          <div className="flex items-center justify-center gap-2 mb-8">
            {pillars.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`transition-all duration-300 rounded-full ${
                  index === currentSlide
                    ? "w-8 h-2 bg-white"
                    : "w-2 h-2 bg-white/50 hover:bg-white/80"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          <Button
            size="lg"
            className="w-full max-w-sm mx-auto h-14 bg-white hover:bg-gray-100 text-gray-900 font-bold text-lg shadow-xl transition-all duration-300 hover:scale-105"
            onClick={() => router.push("/register")}
          >
            Get Started
          </Button>
          
          <p className="mt-6 text-base text-white/90">
            Already have an account?{" "}
            <Link href="/login" className="font-bold underline hover:text-white transition-colors">
              Login
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}