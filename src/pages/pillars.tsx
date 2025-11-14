import { useEffect, useMemo, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Sparkles, Brain, Zap, Heart, Lightbulb, Radio, X } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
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
  const router = useRouter();
  const [api, setApi] = useState<CarouselApi | null>(null);
  const [selected, setSelected] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [columns, setColumns] = useState(1);

  // Add robust close handler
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

  // New: force one-at-a-time navigation irrespective of grouping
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
      const mobile = w < 768;
      setIsMobile(mobile);
      setColumns(w < 768 ? 1 : w < 1024 ? 2 : 3);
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

  const visibleCount = columns;
  const headerRange = useMemo(() => {
    const start = selected + 1;
    if (visibleCount <= 1) {
      return `${start} / ${pillars.length}`;
    }
    const end = Math.min(selected + visibleCount, pillars.length);
    return `${start}-${end} / ${pillars.length}`;
  }, [selected, visibleCount]);

  const currentPillar = pillars[selected % pillars.length];

  return (
    <AppLayout hideTopMenu headerBorderless>
      <div className="fixed inset-0 w-screen h-screen bg-background">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 z-50 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between px-4 md:px-6">
            <Button
              variant="outline"
              size="icon"
              aria-label="Close"
              type="button"
              onClick={onClose}
              className="h-10 w-10 rounded-full bg-gray-800/80 hover:bg-gray-700 text-white border-gray-700 shadow-md"
            >
              <X className="h-5 w-5" />
            </Button>
            <div className="px-5 py-2 rounded-full bg-gray-800/70 text-white text-sm font-medium shadow-md">
              {headerRange}
            </div>
          </div>
        </div>

        {/* Carousel */}
        <div className="relative h-full w-full pt-2 overflow-hidden">
          <div className="h-full w-full max-w-7xl mx-auto px-4 md:px-6">
            <Carousel
              className="h-full"
              setApi={setApi}
              opts={{
                loop: true,
                align: "start",
                duration: 18,
                dragFree: false,
                slidesToScroll: 1,
                containScroll: "trimSnaps",
              }}
            >
              <CarouselContent
                className={cn(
                  "h-full px-0 md:px-4",
                  "md:pt-2 md:pb-10"
                )}
              >
                {pillars.map((pillar, index) => {
                  const Icon = pillar.icon;
                  return (
                    <CarouselItem
                      key={pillar.id}
                      className={cn(
                        "basis-full md:basis-1/2 lg:basis-1/3"
                      )}
                    >
                      <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.4, delay: 0.05 * (index % visibleCount) }}
                        className="group relative flex flex-col h-[100svh] md:h-[80vh] rounded-none md:rounded-3xl overflow-hidden shadow-none md:shadow-2xl md:hover:shadow-3xl transition-all duration-500 md:hover:-translate-y-2 bg-transparent"
                      >
                        {/* Image section */}
                        <div
                          className="relative w-full overflow-hidden h-72 sm:h-80 md:flex-[45%] md:min-h-[45%] md:h-auto"
                          style={{
                            WebkitMaskImage: "linear-gradient(to bottom, black 92%, transparent 100%)",
                            maskImage: "linear-gradient(to bottom, black 92%, transparent 100%)"
                          }}
                        >
                          <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full text-xs font-semibold bg-black/60 text-white backdrop-blur-md">
                            Pillar {pillar.number} of {pillars.length}
                          </div>
                          <Image
                            src={pillar.coverImage}
                            alt={pillar.name}
                            fill
                            className="object-cover object-top transition-transform duration-700 group-hover:scale-110"
                            priority={index < 2}
                            quality={100}
                          />
                        </div>

                        {/* Text section */}
                        <div className="relative flex-1 md:flex-[55%] flex flex-col pt-14 sm:pt-16 md:pt-10 pb-4 lg:pb-8 md:pb-24 px-6 lg:px-8 bg-transparent -mt-14 lg:-mt-8">
                          <div className="relative z-10">
                            <h2 className="text-3xl lg:text-3xl font-bold text-gray-900 dark:text-white leading-tight mb-3">
                              {pillar.name}
                            </h2>
                            <p className="text-base lg:text-base text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                              {pillar.description}
                            </p>
                          </div>
                          <div className="hidden md:block absolute bottom-6 lg:bottom-8 left-6 right-6 lg:left-8 lg:right-8 z-10">
                            <Link href={`/explore?pillar=${pillar.id}`} className="block">
                              <Button className="w-full rounded-xl py-4 text-base font-medium bg-gray-900 hover:bg-gray-800 text-white shadow-md">
                                Explore Pillar {pillar.number}
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
            </Carousel>
          </div>
        </div>

        {/* Desktop: bottom-centered arrow controls */}
        {!isMobile && (
          <div className="hidden md:flex fixed left-0 right-0 bottom-10 z-40 justify-center">
            <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={() => scrollByOne("prev")}
                className="h-10 w-10 rounded-full bg-gray-900/90 hover:bg-gray-800 text-white border-white/10 shadow-lg active:scale-95"
                aria-label="Previous"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => scrollByOne("next")}
                className="h-10 w-10 rounded-full bg-gray-900/90 hover:bg-gray-800 text-white border-white/10 shadow-lg active:scale-95"
                aria-label="Next"
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          </div>
        )}

        {/* Mobile fixed Explore CTA */}
        {isMobile && currentPillar && (
          <div className="md:hidden fixed left-0 right-0 bottom-[8rem] z-40 px-6">
            <Link href={`/explore?pillar=${currentPillar.id}`} className="block">
              <Button className="w-full rounded-xl py-4 text-base font-semibold bg-gray-900 hover:bg-gray-800 text-white shadow-xl">
                Explore Pillar {currentPillar.number}
              </Button>
            </Link>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
