import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import {
  Brain,
  Zap,
  Heart,
  Lightbulb,
  Radio,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Target,
  TrendingUp
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Pillar {
  id: string;
  number: number;
  emoji: string;
  name: string;
  icon: React.ElementType;
  color: string;
  gradient: string;
  bgGradient: string;
  tagline: string;
  description: string;
  longDescription: string;
  keyPrinciples: string[];
  relatedTools: Array<{
    name: string;
    href: string;
    description: string;
  }>;
  coreQuestion: string;
  coverImage: string;
}

const pillars: Pillar[] = [
  {
    id: "mind-mastery",
    number: 1,
    emoji: "🌟",
    name: "Master Your Mind",
    icon: Brain,
    color: "text-amber-800 dark:text-amber-600",
    gradient: "from-amber-800 to-amber-600",
    bgGradient: "from-stone-100/95 via-amber-50/90 to-stone-200/95",
    coverImage: "/1._Master_Your_Mind.webp",
    tagline: "Unlock the limitless potential within you.",
    description: "Through mental clarity, focus, and resilience, we help you rewire your thoughts to align with your highest vision.",
    longDescription: "Mind Mastery is the foundation of transformation. When you master your mind, you gain the power to reshape your reality. This pillar teaches you to identify and dissolve limiting beliefs, rewire neural pathways, and align your conscious desires with your subconscious programming. Through clarity, focus, and resilience, you'll learn to break unconscious patterns and create from intention — not reaction.",
    keyPrinciples: [
      "Thoughts create reality - your mindset shapes outcomes",
      "Limiting beliefs can be identified and transformed",
      "Conscious and subconscious alignment creates power",
      "Mental clarity leads to inspired action"
    ],
    relatedTools: [
      { name: "Affirmations", href: "/affirmations", description: "Reprogram your mind with powerful statements" },
      { name: "Journaling", href: "/journaling", description: "Explore and transform your thought patterns" },
      { name: "Meditation", href: "/meditation", description: "Quiet the mind and access deeper awareness" }
    ],
    coreQuestion: "What stories am I telling myself, and are they serving my highest vision?"
  },
  {
    id: "energy-alignment",
    number: 2,
    emoji: "⚡",
    name: "Align with Opportunity",
    icon: Zap,
    color: "text-slate-800 dark:text-slate-600",
    gradient: "from-slate-800 to-slate-600",
    bgGradient: "from-stone-100/95 via-slate-100/90 to-stone-200/95",
    coverImage: "/2._Align_with_Opportunity.webp",
    tagline: "When your energy and beliefs move in harmony, life begins to flow in your favor.",
    description: "Opportunities appear not by chance, but by alignment. We help you tune your inner frequency so that the right people, paths, and possibilities naturally find you.",
    longDescription: "Energy is the foundation of all creation. When your energy flows freely and is properly aligned, you become magnetic to opportunities, health, and abundance. This pillar teaches you to recognize, manage, and elevate your energetic state. When your energy and beliefs move in harmony, life begins to flow in your favor — opportunities appear not by chance, but by alignment.",
    keyPrinciples: [
      "Energy flows where attention goes",
      "Your energetic state determines what you attract",
      "Alignment creates magnetic pull for opportunities",
      "High vibration attracts high experiences"
    ],
    relatedTools: [
      { name: "Meditation", href: "/meditation", description: "Balance and activate your energy centers" },
      { name: "Quick Reset", href: "/quick-reset", description: "Rapidly shift your energetic state" },
      { name: "Visualization", href: "/visualization", description: "Direct energy toward your desired reality" }
    ],
    coreQuestion: "What is my current energetic state, and how can I elevate it?"
  },
  {
    id: "emotional-resilience",
    number: 3,
    emoji: "💫",
    name: "Emotional Liberation",
    icon: Heart,
    color: "text-stone-800 dark:text-stone-600",
    gradient: "from-stone-800 to-stone-600",
    bgGradient: "from-amber-50/95 via-stone-100/90 to-neutral-100/95",
    coverImage: "/3._Emotional_Liberation.webp",
    tagline: "Release the weight you've carried for too long.",
    description: "Learn to free yourself from emotional triggers, old wounds, and hidden resistance. When you let go of what no longer serves you, you make space for peace, clarity, and joy.",
    longDescription: "Emotions are messengers, not masters. Emotional Liberation means developing the capacity to feel deeply while remaining centered. This pillar teaches you to transform emotional wounds into wisdom and challenges into stepping stones. Release the weight you've carried for too long, free yourself from emotional triggers and old wounds, and make space for peace, clarity, and joy.",
    keyPrinciples: [
      "Every emotion has wisdom to share",
      "Liberation comes from feeling, not suppressing",
      "Past wounds can become sources of power",
      "Emotional mastery creates unshakeable peace"
    ],
    relatedTools: [
      { name: "Gratitude Journal", href: "/gratitude", description: "Shift emotions through appreciation" },
      { name: "AI Coach", href: "/ai-coach", description: "Process emotions with guided support" },
      { name: "Journaling", href: "/journaling", description: "Explore and release emotional patterns" }
    ],
    coreQuestion: "What are my emotions teaching me, and how can I use them as fuel?"
  },
  {
    id: "belief-identity",
    number: 4,
    emoji: "🔑",
    name: "Belief System Reprogramming",
    icon: Lightbulb,
    color: "text-neutral-800 dark:text-neutral-600",
    gradient: "from-neutral-800 to-neutral-600",
    bgGradient: "from-stone-100/95 via-neutral-100/90 to-stone-200/95",
    coverImage: "/4._Belief_System_Reprogramming.webp",
    tagline: "Your beliefs are the blueprint of your reality.",
    description: "We'll help you identify and dissolve limiting stories, then install empowering truths that align with your vision. Recode your mind — and watch your outer world transform.",
    longDescription: "You become what you believe you are. This pillar focuses on identifying the hidden beliefs that shape your identity and consciously choosing who you want to become. Your beliefs are the blueprint of your reality. We'll help you identify and dissolve limiting stories, then install empowering truths that align with your vision. Your identity is the architect of your reality.",
    keyPrinciples: [
      "Identity precedes results - be before you do",
      "Hidden beliefs control visible outcomes",
      "You can consciously design your identity",
      "Aligned identity creates effortless action"
    ],
    relatedTools: [
      { name: "Vision Board", href: "/vision-board", description: "Visualize your future identity" },
      { name: "Affirmations", href: "/affirmations", description: "Reinforce your new identity" },
      { name: "Journaling", href: "/journaling", description: "Explore and refine your self-concept" }
    ],
    coreQuestion: "Who am I becoming, and does my current identity support that vision?"
  },
  {
    id: "vibration-quantum",
    number: 5,
    emoji: "🌈",
    name: "Vibrational Alignment",
    icon: Radio,
    color: "text-zinc-800 dark:text-zinc-600",
    gradient: "from-zinc-800 to-zinc-600",
    bgGradient: "from-neutral-100/95 via-stone-100/90 to-zinc-100/95",
    coverImage: "/5._Vibrational_Alignment.webp",
    tagline: "Everything is energy — and you are a transmitter of frequency.",
    description: "By aligning your thoughts and emotions with the life you desire, you become magnetic to abundance, love, and success. You don't chase your dreams. You tune in to them.",
    longDescription: "At the quantum level, everything is energy and vibration. This pillar teaches you to consciously align with the frequency of your desires, making you a powerful magnet for synchronicities, opportunities, and abundance. Everything is energy — and you are a transmitter of frequency. By aligning your thoughts and emotions with the life you desire, you become magnetic to what you seek.",
    keyPrinciples: [
      "Like attracts like - frequency determines reality",
      "You attract what you are, not what you want",
      "Quantum principles govern manifestation",
      "Consistent vibration creates consistent results"
    ],
    relatedTools: [
      { name: "Visualization", href: "/visualization", description: "Embody the frequency of your desires" },
      { name: "Meditation", href: "/meditation", description: "Access quantum field states" },
      { name: "Gratitude Journal", href: "/gratitude", description: "Elevate your vibration daily" }
    ],
    coreQuestion: "What frequency am I broadcasting, and does it match my desired reality?"
  },
  {
    id: "quantum-manifestation",
    number: 6,
    emoji: "🌌",
    name: "Quantum Manifestation",
    icon: Sparkles,
    color: "text-gray-800 dark:text-gray-600",
    gradient: "from-gray-800 to-gray-600",
    bgGradient: "from-stone-100/95 via-gray-100/90 to-neutral-100/95",
    coverImage: "/6._Quantum_Manifestation.webp",
    tagline: "Step beyond logic into the field of infinite possibilities.",
    description: "Here, intention becomes creation. Energy becomes matter. Vision becomes reality. When you combine clarity, emotion, and action — you don't just manifest… you co-create with the universe.",
    longDescription: "Step beyond logic into the field of infinite possibilities. This pillar teaches you to work with quantum principles to manifest your desires. Here, intention becomes creation. Energy becomes matter. Vision becomes reality. When you combine clarity, emotion, and action — you don't just manifest… you co-create with the universe.",
    keyPrinciples: [
      "Intention is the starting point of all creation",
      "Energy precedes physical manifestation",
      "Vision must be felt before it is seen",
      "Co-creation requires alignment with universal flow"
    ],
    relatedTools: [
      { name: "Vision Board", href: "/vision-board", description: "Visualize your quantum reality" },
      { name: "Visualization", href: "/visualization", description: "Step into your desired timeline" },
      { name: "Meditation", href: "/meditation", description: "Connect with infinite possibilities" }
    ],
    coreQuestion: "Am I creating from limitation or infinite possibility?"
  }
];

export default function PillarsPage() {
  const [selectedPillar, setSelectedPillar] = useState<Pillar>(pillars[0]);
  const [api, setApi] = useState<any>();

  return (
    <AppLayout>
      <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-4"
          >
            <Badge className="mb-2 gap-1.5 bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
              <Sparkles className="w-3.5 h-3.5" />
              The 6 Pillars of Transformation
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-brand-primary via-brand-accent to-brand-secondary">
              Your Journey to Wealth & Fulfillment
            </h1>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              A transformational system that aligns mind, energy, emotions, and actions to create a life of abundance, fulfillment, and growth.
            </p>
          </motion.div>

          <div className="space-y-4">
            <Carousel
              opts={{
                align: "start",
                loop: true,
              }}
              setApi={setApi}
              className="w-full"
            >
              <CarouselContent className="-ml-2 md:-ml-4">
                {pillars.map((pillar, index) => {
                  const Icon = pillar.icon;
                  return (
                    <CarouselItem key={pillar.id} className="pl-2 md:pl-4 basis-full md:basis-1/2">
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="h-full"
                      >
                        <Card
                          className={cn(
                            "group cursor-pointer transition-all duration-300 hover:shadow-2xl overflow-hidden h-[85vh] flex flex-col",
                            selectedPillar.id === pillar.id
                              ? "ring-2 ring-brand-primary shadow-lg shadow-brand-primary/20"
                              : "hover:ring-2 hover:ring-brand-primary/50"
                          )}
                          onClick={() => setSelectedPillar(pillar)}
                        >
                          {/* Image Section - 50% height */}
                          <div className="relative w-full h-[50%] overflow-hidden rounded-t-lg">
                            <Image
                              src={pillar.coverImage}
                              alt={pillar.name}
                              fill
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                              sizes="(max-width: 768px) 100vw, 50vw"
                              priority={index < 2}
                            />
                            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/40" />
                          </div>

                          {/* Content Section - 50% height with soft gradient background */}
                          <div className={cn(
                            "relative h-[50%] bg-gradient-to-b dark:from-stone-900/95 dark:via-neutral-900/90 dark:to-stone-950/95 p-6 flex flex-col",
                            pillar.bgGradient
                          )}>
                            {/* Top badge and title */}
                            <div className="space-y-3 mb-4">
                              <div className="flex items-center gap-2">
                                <div className="p-2 rounded-lg bg-stone-200/50 dark:bg-stone-800/50 backdrop-blur-sm border border-stone-300/30 dark:border-stone-700/30">
                                  <Icon className="w-5 h-5 text-stone-700 dark:text-stone-300" />
                                </div>
                                <Badge className="bg-stone-200/50 dark:bg-stone-800/50 backdrop-blur-sm text-stone-800 dark:text-stone-200 border-stone-300/30 dark:border-stone-700/30">
                                  {pillar.emoji} Pillar {pillar.number}
                                </Badge>
                              </div>
                              
                              <h3 className="text-2xl md:text-3xl font-bold text-stone-900 dark:text-stone-100 leading-tight">
                                {pillar.name}
                              </h3>
                            </div>

                            {/* Description text with more space */}
                            <div className="flex-1 flex flex-col justify-center space-y-3">
                              <p className="text-stone-800 dark:text-stone-200 font-medium text-base md:text-lg leading-relaxed">
                                {pillar.tagline}
                              </p>
                              <p className="text-stone-700 dark:text-stone-300 text-sm md:text-base leading-relaxed">
                                {pillar.description}
                              </p>
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
            </Carousel>

            {/* Navigation Arrows Below Cards */}
            <div className="flex items-center justify-center gap-4 pt-2">
              <Button
                variant="outline"
                size="icon"
                className="rounded-full h-12 w-12 bg-background border-2 border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 hover:border-brand-primary transition-all shadow-lg"
                onClick={() => api?.scrollPrev()}
              >
                <ChevronLeft className="h-6 w-6 text-stone-700 dark:text-stone-300" />
              </Button>
              <div className="flex items-center gap-2">
                {pillars.map((_, index) => (
                  <div
                    key={index}
                    className={cn(
                      "h-2 rounded-full transition-all duration-300",
                      index === (api?.selectedScrollSnap() || 0)
                        ? "w-8 bg-brand-primary"
                        : "w-2 bg-stone-300 dark:bg-stone-700"
                    )}
                  />
                ))}
              </div>
              <Button
                variant="outline"
                size="icon"
                className="rounded-full h-12 w-12 bg-background border-2 border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 hover:border-brand-primary transition-all shadow-lg"
                onClick={() => api?.scrollNext()}
              >
                <ChevronRight className="h-6 w-6 text-stone-700 dark:text-stone-300" />
              </Button>
            </div>
          </div>

          <Card className="border-2 border-brand-primary/20 shadow-xl overflow-hidden">
            <div className="relative h-64 md:h-80 w-full">
              <Image
                src={selectedPillar.coverImage}
                alt={selectedPillar.name}
                fill
                className="object-cover"
                sizes="100vw"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                <div className="flex items-center gap-4 mb-3">
                  <div className={cn("p-3 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 shadow-xl")}>
                    {(() => {
                      const Icon = selectedPillar.icon;
                      return <Icon className="w-7 h-7 text-white drop-shadow-lg" />;
                    })()}
                  </div>
                  <Badge className="bg-white/20 backdrop-blur-md text-white border-white/30 text-base">
                    {selectedPillar.emoji} Pillar {selectedPillar.number} of 6
                  </Badge>
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-lg mb-2">
                  {selectedPillar.name}
                </h2>
                <p className="text-white/90 drop-shadow-md text-base max-w-3xl font-medium">
                  {selectedPillar.tagline}
                </p>
              </div>
            </div>

            <CardContent className="p-6 md:p-8 space-y-6">
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="principles">Principles</TabsTrigger>
                  <TabsTrigger value="tools">Tools</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4 mt-6">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <p className="text-base leading-relaxed text-foreground">
                      {selectedPillar.longDescription}
                    </p>
                  </div>

                  <Card className="bg-muted/50 border-brand-primary/20">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Target className="w-5 h-5 text-brand-primary" />
                        Core Reflection Question
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm italic text-muted-foreground">
                        &ldquo;{selectedPillar.coreQuestion}&rdquo;
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="principles" className="space-y-4 mt-6">
                  <h3 className="text-lg font-semibold">Key Principles</h3>
                  <div className="space-y-3">
                    {selectedPillar.keyPrinciples.map((principle, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-start gap-3 p-4 rounded-lg bg-muted/30 border border-border/50"
                      >
                        <div className={cn("p-2 rounded-lg bg-gradient-to-br", selectedPillar.gradient, "text-white flex-shrink-0")}>
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        <p className="text-sm leading-relaxed">{principle}</p>
                      </motion.div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="tools" className="space-y-4 mt-6">
                  <h3 className="text-lg font-semibold">Related Tools & Practices</h3>
                  <p className="text-sm text-muted-foreground">
                    Use these tools to develop mastery in {selectedPillar.name}
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {selectedPillar.relatedTools.map((tool) => (
                      <Link key={tool.href} href={tool.href}>
                        <Card className="group hover:shadow-lg hover:border-brand-primary/50 transition-all duration-300 cursor-pointer h-full">
                          <CardHeader>
                            <CardTitle className="text-base flex items-center justify-between">
                              <span>{tool.name}</span>
                              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-brand-primary group-hover:translate-x-1 transition-all" />
                            </CardTitle>
                            <CardDescription className="text-sm">
                              {tool.description}
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>

                  <div className="mt-6 p-4 rounded-lg bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                    <p className="text-sm text-center">
                      <strong>Tip:</strong> Integrate multiple tools for deeper transformation. Consistency across pillars creates exponential growth.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-brand-primary/10 via-brand-accent/10 to-brand-secondary/10 border-2 border-brand-primary/30">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Ready to Begin Your Transformation?</CardTitle>
              <CardDescription className="text-base">
                Start applying these principles today and watch your life transform
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/today">
                <Button size="lg" className="w-full sm:w-auto gap-2">
                  <Sparkles className="w-5 h-5" />
                  Start Today&apos;s Journey
                </Button>
              </Link>
              <Link href="/ai-coach">
                <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2">
                  <Brain className="w-5 h-5" />
                  Get AI Guidance
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
