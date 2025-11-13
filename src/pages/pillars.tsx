import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
    <AppLayout>
      <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#F5F0E8]">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-6">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            className="rounded-full bg-gray-800/90 hover:bg-gray-700 text-white border-gray-700 shadow-xl px-6"
          >
            ← Back
          </Button>
          <div className="px-5 py-2 rounded-full bg-gray-800/90 text-white text-sm font-medium shadow-xl">
            {startIndex + 1}-{Math.min(startIndex + cardsPerPage, pillars.length)} / {pillars.length}
          </div>
        </div>

        {/* Cards Container */}
        <div className="relative h-full w-full pt-24 pb-32">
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
              className="absolute inset-0 flex items-center justify-center px-6 lg:px-12"
            >
              <div className={cn(
                "grid gap-6 w-full max-w-7xl",
                isMobile ? "grid-cols-1" : "grid-cols-3"
              )}>
                {visiblePillars.map((pillar, index) => {
                  const Icon = pillar.icon;
                  return (
                    <motion.div
                      key={pillar.id}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1, duration: 0.5 }}
                      className="group relative bg-white rounded-3xl overflow-hidden shadow-2xl hover:shadow-3xl transition-all duration-500 hover:-translate-y-2"
                    >
                      {/* Card Image */}
                      <div className="relative h-64 lg:h-80 w-full overflow-hidden">
                        <Image
                          src={pillar.coverImage}
                          alt={pillar.name}
                          fill
                          className="object-cover object-top transition-transform duration-700 group-hover:scale-110"
                          priority
                          quality={100}
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white/90" />
                      </div>

                      {/* Card Content */}
                      <div className="relative p-6 lg:p-8 space-y-4">
                        {/* Badge and Icon */}
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-gray-100 border border-gray-200">
                            <Icon className="w-5 h-5 text-gray-900" />
                          </div>
                          <Badge className="bg-gray-100 text-gray-900 border-gray-200 text-sm px-3 py-1">
                            {pillar.emoji} Pillar {pillar.number}
                          </Badge>
                        </div>
                        
                        {/* Title */}
                        <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 leading-tight">
                          {pillar.name}
                        </h2>

                        {/* Description */}
                        <div className="space-y-2">
                          <p className="text-lg font-semibold text-gray-800 leading-relaxed">
                            {pillar.tagline}
                          </p>
                          <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 lg:line-clamp-4">
                            {pillar.description}
                          </p>
                        </div>

                        {/* Learn More Button */}
                        <Button 
                          className="w-full mt-4 bg-gray-900 hover:bg-gray-800 text-white rounded-xl py-6 text-base font-medium transition-all duration-300 group-hover:bg-gray-800"
                        >
                          Explore Pillar {pillar.number}
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation - Bottom */}
        <div className="absolute bottom-0 left-0 right-0 z-20 pb-8">
          {/* Navigation Dots */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {Array.from({ length: totalPages }).map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  setDirection(index > currentPage ? 1 : -1);
                  setCurrentPage(index);
                }}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  index === currentPage
                    ? "w-12 bg-gray-800"
                    : "w-2 bg-gray-400 hover:bg-gray-600"
                )}
                aria-label={`Go to page ${index + 1}`}
              />
            ))}
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => paginate(-1)}
              className="h-12 w-12 rounded-full bg-gray-800/90 hover:bg-gray-700 text-white border-gray-700 shadow-xl transition-all hover:scale-110"
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={() => paginate(1)}
              className="h-12 w-12 rounded-full bg-gray-800/90 hover:bg-gray-700 text-white border-gray-700 shadow-xl transition-all hover:scale-110"
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
