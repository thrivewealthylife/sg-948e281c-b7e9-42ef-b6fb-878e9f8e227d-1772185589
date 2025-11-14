import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Sparkles, Brain, Zap, Heart, Lightbulb, Radio } from "lucide-react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Pillar {
  id: string;
  number: number;
  emoji: string;
  name: string;
  icon: React.ElementType;
  coverImage: string;
  tagline: string;
  description: string;
}

const pillars: Pillar[] = [
  {
    id: "mind-mastery",
    number: 1,
    emoji: "🌟",
    name: "Master Your Mind",
    icon: Brain,
    coverImage: "/1._Master_Your_Mind.webp",
    tagline: "Unlock the limitless potential within you.",
    description: "Through mental clarity, focus, and resilience, we help you rewire your thoughts to align with your highest vision."
  },
  {
    id: "energy-alignment",
    number: 2,
    emoji: "⚡",
    name: "Align with Opportunity",
    icon: Zap,
    coverImage: "/2._Align_with_Opportunity.webp",
    tagline: "When your energy and beliefs move in harmony, life begins to flow in your favor.",
    description: "Opportunities appear not by chance, but by alignment. We help you tune your inner frequency so that the right people, paths, and possibilities naturally find you."
  },
  {
    id: "emotional-resilience",
    number: 3,
    emoji: "💫",
    name: "Emotional Liberation",
    icon: Heart,
    coverImage: "/3._Emotional_Liberation.webp",
    tagline: "Release the weight you've carried for too long.",
    description: "Learn to free yourself from emotional triggers, old wounds, and hidden resistance. When you let go of what no longer serves you, you make space for peace, clarity, and joy."
  },
  {
    id: "belief-identity",
    number: 4,
    emoji: "🔑",
    name: "Belief System Reprogramming",
    icon: Lightbulb,
    coverImage: "/4._Belief_System_Reprogramming.webp",
    tagline: "Your beliefs are the blueprint of your reality.",
    description: "We'll help you identify and dissolve limiting stories, then install empowering truths that align with your vision. Recode your mind — and watch your outer world transform."
  },
  {
    id: "vibration-quantum",
    number: 5,
    emoji: "🌈",
    name: "Vibrational Alignment",
    icon: Radio,
    coverImage: "/5._Vibrational_Alignment.webp",
    tagline: "Everything is energy — and you are a transmitter of frequency.",
    description: "By aligning your thoughts and emotions with the life you desire, you become magnetic to abundance, love, and success. You don't chase your dreams. You tune in to them."
  },
  {
    id: "quantum-manifestation",
    number: 6,
    emoji: "🌌",
    name: "Quantum Manifestation",
    icon: Sparkles,
    coverImage: "/6._Quantum_Manifestation.webp",
    tagline: "Step beyond logic into the field of infinite possibilities.",
    description: "Here, intention becomes creation. Energy becomes matter. Vision becomes reality. When you combine clarity, emotion, and action — you don't just manifest… you co-create with the universe."
  }
];

export default function PillarsPage() {
  const [currentPage, setCurrentPage] = useState(0);
  const [direction, setDirection] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const cardsPerPage = isMobile ? 1 : 3;
  const totalPages = Math.ceil(pillars.length / cardsPerPage);
  const startIndex = currentPage * cardsPerPage;
  const visiblePillars = pillars.slice(startIndex, startIndex + cardsPerPage);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0
    })
  };

  const paginate = (newDirection: number) => {
    setDirection(newDirection);
    setCurrentPage((prevPage) => {
      let nextPage = prevPage + newDirection;
      if (nextPage < 0) nextPage = totalPages - 1;
      if (nextPage >= totalPages) nextPage = 0;
      return nextPage;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") paginate(-1);
      if (e.key === "ArrowRight") paginate(1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <AppLayout headerBorderless fullBleed>
      <div className="fixed inset-0 w-screen h-screen bg-background">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-3">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            className="rounded-full bg-gray-800/80 hover:bg-gray-700 text-white border-gray-700 shadow-md px-5"
          >
            ← Back
          </Button>
          <div className="px-5 py-2 rounded-full bg-gray-800/70 text-white text-sm font-medium shadow-md">
            {startIndex + 1}-{Math.min(startIndex + cardsPerPage, pillars.length)} / {pillars.length}
          </div>
        </div>

        {/* Cards Container */}
        <div className="relative h-full w-full pb-[calc(6.25rem+env(safe-area-inset-bottom))] pt-0 overflow-y-auto overflow-x-hidden">
          <AnimatePresence initial={false} custom={direction} mode="wait">
            <motion.div
              key={currentPage}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 }
              }}
              className="absolute inset-0 flex items-start justify-center pt-2 md:pt-4 pb-0 md:pb-20"
            >
              <div
                className={cn(
                  "grid items-stretch gap-6 w-full max-w-7xl mx-auto px-4",
                  isMobile ? "grid-cols-1 h-full" : "grid-cols-3 h-[70vh]"
                )}
              >
                {visiblePillars.map((pillar, index) => {
                  const Icon = pillar.icon;
                  return (
                    <motion.div
                      key={pillar.id}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1, duration: 0.5 }}
                      className="group relative flex flex-col h-full rounded-3xl overflow-hidden shadow-2xl hover:shadow-3xl transition-all duration-500 hover:-translate-y-2 bg-transparent"
                    >
                      {/* Top: Image area (mobile taller, desktop ratio-based) */}
                      <div className="relative w-full overflow-hidden h-56 sm:h-64 md:flex-[45%] md:min-h-[45%] md:h-auto">
                        <Image
                          src={pillar.coverImage}
                          alt={pillar.name}
                          fill
                          className="object-cover object-top transition-transform duration-700 group-hover:scale-110"
                          priority
                          quality={100}
                        />
                        {/* Subtle image-bottom fade (reduced) */}
                        <div className="absolute inset-x-0 bottom-0 h-2 md:h-3 bg-gradient-to-b from-transparent via-background/0 to-background/30 pointer-events-none" />
                      </div>

                      {/* Bottom: Text area on solid white with blend starting at title */}
                      <div className="relative flex-1 md:flex-[55%] flex flex-col pt-20 sm:pt-24 pb-2 lg:pt-8 lg:pb-8 px-6 lg:px-8 bg-background -mt-6 lg:-mt-8">
                        {/* Upward blend from white background into image, aligned to title level */}
                        <div className="pointer-events-none absolute left-0 right-0 -top-6 lg:-top-8 h-6 lg:h-8 bg-gradient-to-t from-background to-transparent" />
                        <h2 className="text-3xl lg:text-3xl font-bold text-gray-900 dark:text-white leading-tight mb-3">
                          {pillar.name}
                        </h2>
                        <p className="text-base lg:text-base text-gray-700 dark:text-gray-300 leading-relaxed mb-4 flex-1 overflow-auto">
                          {pillar.description}
                        </p>
                        <div className="mt-auto pt-5">
                          <Button className="w-full rounded-xl py-4 text-base font-medium bg-gray-900 hover:bg-gray-800 text-white shadow-md">
                            Explore Pillar {pillar.number}
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation Arrows - Desktop only */}
        <div className="hidden md:block fixed bottom-12 left-0 right-0 z-30">
          <div className="flex items-center justify-center gap-6">
            <Button
              variant="outline"
              size="icon"
              onClick={() => paginate(-1)}
              className="h-12 w-12 md:h-10 md:w-10 rounded-full bg-gray-800/95 hover:bg-gray-700 text-white border-gray-700 shadow-2xl transition-all hover:scale-110"
            >
              <ChevronLeft className="h-6 w-6 md:h-5 md:w-5" />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={() => paginate(1)}
              className="h-12 w-12 md:h-10 md:w-10 rounded-full bg-gray-800/95 hover:bg-gray-700 text-white border-gray-700 shadow-2xl transition-all hover:scale-110"
            >
              <ChevronRight className="h-6 w-6 md:h-5 md:w-5" />
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
