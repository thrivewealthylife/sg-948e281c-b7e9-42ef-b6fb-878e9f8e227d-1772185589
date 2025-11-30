import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/router";

interface Pillar {
  id: string;
  number: number;
  name: string;
  coverImage: string;
  tagline: string;
}

const pillars: Pillar[] = [
  {
    id: "mind-mastery",
    number: 1,
    name: "Master Your Mind",
    coverImage: "/1._Master_Your_Mind.webp",
    tagline: "500+ visualizations, meditations, and affirmations for unstoppable success.",
  },
  {
    id: "energy-alignment",
    number: 2,
    name: "Align with Opportunity",
    coverImage: "/2._Align_with_Opportunity.webp",
    tagline: "Align your personal frequency with the opportunities you desire.",
  },
  {
    id: "emotional-resilience",
    number: 3,
    name: "Emotional Liberation",
    coverImage: "/3._Emotional_Liberation.webp",
    tagline: "Let go of the limiting beliefs or fears that hold you back.",
  },
  {
    id: "belief-identity",
    number: 4,
    name: "Belief System Reprogramming",
    coverImage: "/4._Belief_System_Reprogramming.webp",
    tagline: "Reprogram your subconscious mind to create a new reality.",
  },
  {
    id: "vibration-quantum",
    number: 5,
    name: "Vibrational Alignment",
    coverImage: "/5._Vibrational_Alignment.webp",
    tagline: "Tune your energy to attract wealth, health, and love.",
  },
  {
    id: "quantum-manifestation",
    number: 6,
    name: "Quantum Manifestation",
    coverImage: "/6._Quantum_Manifestation.webp",
    tagline: "Learn the art and science of bringing your desires into reality.",
  }
];

export default function PillarsPage() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);

  const onClose = useCallback(() => {
    try {
      const startPath = typeof window !== "undefined" ? window.location.pathname : "";
      void router.push("/today");
      setTimeout(() => {
        if (typeof window !== "undefined" && window.location.pathname === startPath) {
          window.location.href = "/today";
        }
      }, 400);
    } catch {
      if (typeof window !== "undefined") {
        window.location.href = "/today";
      }
    }
  }, [router]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % pillars.length);
    }, 5000); // Change slide every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const currentPillar = pillars[currentSlide];

  return (
    <AppLayout hideTopMenu headerBorderless noBottomSafeArea>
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
            {currentPillar.coverImage && (
              <div className="relative w-full h-full">
                <Image
                  src={currentPillar.coverImage}
                  alt={currentPillar.name}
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
        <div className="relative z-10 flex flex-col items-center justify-between h-full px-6 py-8 md:py-12">
          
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
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-3xl -mt-8">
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
                  {currentPillar.name}
                </h1>
                
                {/* Subtitle */}
                <p className="text-xl md:text-2xl lg:text-3xl text-white/95 font-light leading-relaxed max-w-2xl mx-auto">
                  {currentPillar.tagline}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Section - CTA and Navigation */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex-shrink-0 w-full max-w-md space-y-6 pb-24"
          >
            {/* Dot Indicators */}
            <div className="flex items-center justify-center gap-2.5">
              {pillars.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`transition-all duration-300 rounded-full ${
                    index === currentSlide
                      ? "w-10 h-3.5 bg-white shadow-lg shadow-white/30"
                      : "w-3.5 h-3.5 bg-white/50 hover:bg-white/80"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>

            {/* CTA Button */}
            <div className="space-y-4">
              <Link href={`/pillars/${currentPillar.id}`}>
                <Button
                  size="lg"
                  className="w-full h-14 bg-white hover:bg-white/90 text-gray-900 font-bold text-lg shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-white/20"
                >
                  Explore Pillar
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Back Button - Top Left */}
        <div className="absolute top-0 left-0 right-0 z-50 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-start px-4 md:px-6">
            <Button
              variant="outline"
              size="icon"
              aria-label="Back"
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-full bg-gray-800/80 hover:bg-gray-700 text-white border-gray-700 shadow-md"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
