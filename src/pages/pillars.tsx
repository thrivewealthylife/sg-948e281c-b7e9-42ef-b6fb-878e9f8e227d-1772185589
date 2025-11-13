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
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);

  const currentPillar = pillars[currentIndex];
  const Icon = currentPillar.icon;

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

  const swipeConfidenceThreshold = 10000;
  const swipePower = (offset: number, velocity: number) => {
    return Math.abs(offset) * velocity;
  };

  const paginate = (newDirection: number) => {
    setDirection(newDirection);
    setCurrentIndex((prevIndex) => {
      let nextIndex = prevIndex + newDirection;
      if (nextIndex < 0) nextIndex = pillars.length - 1;
      if (nextIndex >= pillars.length) nextIndex = 0;
      return nextIndex;
    });
  };

  // Keyboard navigation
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
      {/* Full-Screen Immersive Pillar Experience */}
      <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-black">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 }
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={1}
            onDragEnd={(e, { offset, velocity }) => {
              const swipe = swipePower(offset.x, velocity.x);

              if (swipe < -swipeConfidenceThreshold) {
                paginate(1);
              } else if (swipe > swipeConfidenceThreshold) {
                paginate(-1);
              }
            }}
            className="absolute inset-0 w-full h-full"
          >
            {/* Background Image with Overlay */}
            <div className="absolute inset-0 w-full h-full">
              <div className="absolute inset-0 w-full h-1/2">
                <Image
                  src={currentPillar.coverImage}
                  alt={currentPillar.name}
                  fill
                  className="object-cover object-top"
                  priority
                  quality={100}
                />
                {/* Fade to cream at the bottom of image */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F5F0E8]" />
              </div>
              {/* Solid cream background for lower half */}
              <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#F5F0E8]" />
            </div>

            {/* Content Overlay - Title at top of image, Text starts at middle */}
            <div className="relative z-10 h-full w-full flex flex-col">
              {/* Top Section - Title and Badge on the image */}
              <motion.div
                initial={{ opacity: 0, y: -30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="pt-20 px-6 md:px-12 space-y-4 max-w-4xl"
              >
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <Badge className="bg-white/10 backdrop-blur-md text-white border-white/20 text-base px-4 py-1.5">
                    {currentPillar.emoji} Pillar {currentPillar.number} of 6
                  </Badge>
                </div>
                
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-tight drop-shadow-2xl">
                  {currentPillar.name}
                </h1>
              </motion.div>

              {/* Middle/Lower Section - Text on cream background starting from middle */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.6 }}
                className="flex-1 flex flex-col justify-start pt-8 md:pt-12 px-6 md:px-12 space-y-6 max-w-4xl"
              >
                <div className="space-y-4">
                  <p className="text-xl md:text-2xl font-semibold text-gray-900 leading-relaxed">
                    {currentPillar.tagline}
                  </p>
                  <p className="text-base md:text-lg text-gray-700 leading-relaxed">
                    {currentPillar.description}
                  </p>
                </div>

                {/* Navigation Dots */}
                <div className="flex items-center justify-center gap-2 pt-6">
                  {pillars.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setDirection(index > currentIndex ? 1 : -1);
                        setCurrentIndex(index);
                      }}
                      className={cn(
                        "h-2 rounded-full transition-all duration-300",
                        index === currentIndex
                          ? "w-12 bg-gray-800"
                          : "w-2 bg-gray-400 hover:bg-gray-600"
                      )}
                      aria-label={`Go to pillar ${index + 1}`}
                    />
                  ))}
                </div>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation Arrows - Fixed Position */}
        <div className="fixed left-6 top-1/2 -translate-y-1/2 z-20">
          <Button
            variant="outline"
            size="icon"
            onClick={() => paginate(-1)}
            className="h-12 w-12 rounded-full bg-gray-800/90 hover:bg-gray-700 text-white border-gray-700 shadow-xl transition-all hover:scale-110"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
        </div>

        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-20">
          <Button
            variant="outline"
            size="icon"
            onClick={() => paginate(1)}
            className="h-12 w-12 rounded-full bg-gray-800/90 hover:bg-gray-700 text-white border-gray-700 shadow-xl transition-all hover:scale-110"
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </div>

        {/* Progress Indicator - Top Right */}
        <div className="fixed top-6 right-6 z-20">
          <div className="px-5 py-2 rounded-full bg-gray-800/90 text-white text-sm font-medium shadow-xl">
            {currentIndex + 1} / {pillars.length}
          </div>
        </div>

        {/* Exit Button - Top Left */}
        <div className="fixed top-6 left-6 z-20">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            className="rounded-full bg-gray-800/90 hover:bg-gray-700 text-white border-gray-700 shadow-xl px-6"
          >
            ← Back
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
