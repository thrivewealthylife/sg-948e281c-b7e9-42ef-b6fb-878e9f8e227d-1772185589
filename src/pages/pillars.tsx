import { useEffect, useMemo, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Sparkles, Brain, Zap, Heart, Lightbulb, Radio } from "lucide-react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import type { CarouselApi } from "@/components/ui/carousel";
import type React from "react";
import { useRouter } from "next/router";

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
    tagline: "500+ visualizations, meditations, and affirmations for unstoppable success.",
    description: "Through mental clarity, focus, and resilience, we help you rewire your thoughts to align with your highest vision."
  },
  {
    id: "energy-alignment",
    number: 2,
    emoji: "⚡",
    name: "Align with Opportunity",
    icon: Zap,
    coverImage: "/2._Align_with_Opportunity.webp",
    tagline: "Align your personal frequency with the opportunities you desire.",
    description: "Opportunities appear not by chance, but by alignment. We help you tune your inner frequency so that the right people, paths, and possibilities naturally find you."
  },
  {
    id: "emotional-resilience",
    number: 3,
    emoji: "💫",
    name: "Emotional Liberation",
    icon: Heart,
    coverImage: "/3._Emotional_Liberation.webp",
    tagline: "Let go of the limiting beliefs or fears that hold you back.",
    description: "Learn to free yourself from emotional triggers, old wounds, and hidden resistance. When you let go of what no longer serves you, you make space for peace, clarity, and joy."
  },
  {
    id: "belief-identity",
    number: 4,
    emoji: "🔑",
    name: "Belief System Reprogramming",
    icon: Lightbulb,
    coverImage: "/4._Belief_System_Reprogramming.webp",
    tagline: "Reprogram your subconscious mind to create a new reality.",
    description: "We'll help you identify and dissolve limiting stories, then install empowering truths that align with your vision. Recode your mind — and watch your outer world transform."
  },
  {
    id: "vibration-quantum",
    number: 5,
    emoji: "🌈",
    name: "Vibrational Alignment",
    icon: Radio,
    coverImage: "/5._Vibrational_Alignment.webp",
    tagline: "Tune your energy to attract wealth, health, and love.",
    description: "By aligning your thoughts and emotions with the life you desire, you become magnetic to abundance, love, and success. You don't chase your dreams. You tune in to them."
  },
  {
    id: "quantum-manifestation",
    number: 6,
    emoji: "🌌",
    name: "Quantum Manifestation",
    icon: Sparkles,
    coverImage: "/6._Quantum_Manifestation.webp",
    tagline: "Learn the art and science of bringing your desires into reality.",
    description: "Here, intention becomes creation. Energy becomes matter. Vision becomes reality. When you combine clarity, emotion, and action — you don't just manifest… you co-create with the universe."
  }
];

export default function PillarsPage() {
  const router = useRouter();
  const [api, setApi] = useState<CarouselApi | null>(null);
  const [selected, setSelected] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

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

  const scrollByOne = useCallback(
    (direction: "prev" | "next") => {
      if (!api) return;
      const inView = api.slidesInView();
      const current = Array.isArray(inView) && inView.length > 0 ? inView[0] : api.selectedScrollSnap();
      const target = direction === "next" ? current + 1 : current - 1;
      api.scrollTo(target);
    },
    [api]
  );

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      setIsMobile(w < 768);
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const inView = api.slidesInView();
      const first = Array.isArray(inView) && inView.length > 0 ? inView[0] : api.selectedScrollSnap();
      setSelected(first);
    };
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    onSelect();
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!api) return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (target.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
          return;
        }
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollByOne("prev");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollByOne("next");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [api, scrollByOne]);

  const currentPillar = pillars[selected % pillars.length];

  return (
    <AppLayout hideTopMenu headerBorderless noBottomSafeArea>
      <div className="fixed inset-0 overflow-hidden bg-black">
        {/* Carousel - Full width, one slide at a time */}
        <Carousel
          className="h-full w-full"
          setApi={setApi}
          opts={{
            loop: true,
            align: "center",
            duration: 18,
            dragFree: false,
            slidesToScroll: 1,
          }}
        >
          <CarouselContent className="h-full">
            {pillars.map((pillar, index) => (
              <CarouselItem key={pillar.id} className="basis-full">
                {/* Background Image with Gradient Overlay */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`pillar-bg-${pillar.id}-${index}`}
                    initial={{ opacity: 0, scale: 1.1 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 1.2, ease: "easeInOut" }}
                    className="absolute inset-0"
                  >
                    <div className="relative w-full h-full">
                      <Image
                        src={pillar.coverImage}
                        alt={pillar.name}
                        fill
                        className="object-cover object-center"
                        priority={index < 2}
                        quality={90}
                      />
                      {/* Multi-layer gradient overlay for better text readability */}
                      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black/80" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Content Container - Exact onboarding layout */}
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
                      <h1 className="text-3xl md:text-4xl font-bold text-white tracking-wide">
                        Thrive Wealthy Life
                      </h1>
                    </div>
                  </motion.div>

                  {/* Main Content - Centered */}
                  <div className="flex-1 flex flex-col items-center justify-center text-center max-w-3xl">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`content-${pillar.id}-${index}`}
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -40 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="space-y-6"
                      >
                        {/* Pillar Name - Main Title */}
                        <h2 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white leading-tight tracking-tight">
                          {pillar.name}
                        </h2>

                        {/* Subtitle */}
                        <p className="text-xl md:text-2xl lg:text-3xl text-white/95 font-light leading-relaxed max-w-2xl mx-auto">
                          {pillar.tagline}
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
                      {pillars.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => api?.scrollTo(i)}
                          className={`transition-all duration-300 rounded-full ${
                            i === selected
                              ? "w-12 h-3 bg-white shadow-lg"
                              : "w-3 h-3 bg-white/40 hover:bg-white/70"
                          }`}
                          aria-label={`Go to pillar ${i + 1}`}
                        />
                      ))}
                    </div>

                    {/* CTA Button */}
                    <div className="space-y-4">
                      <Link href={`/pillars/${pillar.id}`}>
                        <Button
                          size="lg"
                          className="w-full h-16 bg-white hover:bg-white/90 text-gray-900 font-bold text-xl shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-white/20"
                        >
                          Explore Pillar
                        </Button>
                      </Link>
                    </div>
                  </motion.div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        {/* Desktop Navigation Arrows - Bottom Center */}
        {!isMobile && (
          <div className="hidden md:flex fixed left-0 right-0 bottom-32 z-40 justify-center pointer-events-none">
            <div className="flex items-center gap-4 pointer-events-auto">
              <Button
                variant="outline"
                size="icon"
                onClick={() => scrollByOne("prev")}
                className="h-10 w-10 rounded-full bg-gray-900/90 hover:bg-gray-800 text-white border-white/10 shadow-lg active:scale-95"
                aria-label="Previous pillar"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => scrollByOne("next")}
                className="h-10 w-10 rounded-full bg-gray-900/90 hover:bg-gray-800 text-white border-white/10 shadow-lg active:scale-95"
                aria-label="Next pillar"
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          </div>
        )}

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