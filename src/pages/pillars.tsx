import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Brain,
  Zap,
  Heart,
  Lightbulb,
  Radio,
  Coins,
  ChevronRight,
  Sparkles,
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
  name: string;
  icon: React.ElementType;
  color: string;
  gradient: string;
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
    name: "Master Your Mind",
    icon: Brain,
    color: "text-purple-600 dark:text-purple-400",
    gradient: "from-purple-600 to-purple-400",
    coverImage: "/1. Master Your Mind.webp",
    description: "Rewire your thoughts, dissolve limiting beliefs, and align your conscious and subconscious mind",
    longDescription: "Mind Mastery is the foundation of transformation. When you master your mind, you gain the power to reshape your reality. This pillar teaches you to identify and dissolve limiting beliefs, rewire neural pathways, and align your conscious desires with your subconscious programming.",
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
    name: "Align with Opportunity",
    icon: Zap,
    color: "text-yellow-600 dark:text-yellow-400",
    gradient: "from-yellow-600 to-yellow-400",
    coverImage: "/2. Align with Opportunity.webp",
    description: "Master your energy field, activate your chakras, and strengthen your vitality and flow",
    longDescription: "Energy is the foundation of all creation. When your energy flows freely and is properly aligned, you become magnetic to opportunities, health, and abundance. This pillar teaches you to recognize, manage, and elevate your energetic state.",
    keyPrinciples: [
      "Energy flows where attention goes",
      "Your energetic state determines what you attract",
      "Chakra alignment creates harmony and vitality",
      "High vibration attracts high experiences"
    ],
    relatedTools: [
      { name: "Meditation", href: "/meditation", description: "Balance and activate your energy centers" },
      { name: "Quick Fix", href: "/quick-reset", description: "Rapidly shift your energetic state" },
      { name: "Visualization", href: "/visualization", description: "Direct energy toward your desired reality" }
    ],
    coreQuestion: "What is my current energetic state, and how can I elevate it?"
  },
  {
    id: "emotional-resilience",
    number: 3,
    name: "Emotional Liberation",
    icon: Heart,
    color: "text-rose-600 dark:text-rose-400",
    gradient: "from-rose-600 to-rose-400",
    coverImage: "/3. Emotional Liberation.webp",
    description: "Transform your relationship with emotions, heal past wounds, and build strength through challenges",
    longDescription: "Emotions are messengers, not masters. Emotional Resilience means developing the capacity to feel deeply while remaining centered. This pillar teaches you to transform emotional wounds into wisdom and challenges into stepping stones.",
    keyPrinciples: [
      "Every emotion has wisdom to share",
      "Resilience comes from feeling, not suppressing",
      "Past wounds can become sources of power",
      "Emotional mastery creates unshakeable peace"
    ],
    relatedTools: [
      { name: "Gratitude Journal", href: "/gratitude", description: "Shift emotions through appreciation" },
      { name: "TWL AI Coach", href: "/ai-coach", description: "Process emotions with guided support" },
      { name: "Journaling", href: "/journaling", description: "Explore and release emotional patterns" }
    ],
    coreQuestion: "What are my emotions teaching me, and how can I use them as fuel?"
  },
  {
    id: "belief-identity",
    number: 4,
    name: "Belief System Reprogramming",
    icon: Lightbulb,
    color: "text-blue-600 dark:text-blue-400",
    gradient: "from-blue-600 to-blue-400",
    coverImage: "/4. Belief System Reprogramming.webp",
    description: "Rewrite hidden scripts, step into empowering identities, and align actions with your truth",
    longDescription: "You become what you believe you are. This pillar focuses on identifying the hidden beliefs that shape your identity and consciously choosing who you want to become. Your identity is the architect of your reality.",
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
    name: "Vibrational Alignment",
    icon: Radio,
    color: "text-teal-600 dark:text-teal-400",
    gradient: "from-teal-600 to-teal-400",
    coverImage: "/5. Vibrational Alignment.webp",
    description: "Match the frequency of your desired reality and become a magnet for opportunities",
    longDescription: "At the quantum level, everything is energy and vibration. This pillar teaches you to consciously align with the frequency of your desires, making you a powerful magnet for synchronicities, opportunities, and abundance.",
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
    id: "wealth-abundance",
    number: 6,
    name: "Wealth & Abundance Creation",
    icon: Coins,
    color: "text-green-600 dark:text-green-400",
    gradient: "from-green-600 to-green-400",
    coverImage: "/favicon.ico",
    description: "Dissolve scarcity programs, align with infinite supply, and create sustainable financial flow",
    longDescription: "True wealth is a mindset before it becomes a reality. This pillar dissolves scarcity programming and teaches you to align with the infinite abundance of the universe. Prosperity becomes a natural expression of who you are.",
    keyPrinciples: [
      "Abundance is a lifestyle, not a destination",
      "Scarcity is a learned belief that can be unlearned",
      "Financial flow follows energetic alignment",
      "Wealth consciousness attracts material wealth"
    ],
    relatedTools: [
      { name: "Habits Tracker", href: "/habits", description: "Build wealth-creating behaviors" },
      { name: "Vision Board", href: "/vision-board", description: "Visualize your abundant life" },
      { name: "Affirmations", href: "/affirmations", description: "Reprogram abundance beliefs" }
    ],
    coreQuestion: "Am I living from abundance or scarcity, and what would change if I fully believed in infinite supply?"
  }
];

export default function PillarsPage() {
  const [selectedPillar, setSelectedPillar] = useState<Pillar>(pillars[0]);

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

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {pillars.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card
                    className={cn(
                      "group cursor-pointer transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] border-2 overflow-hidden h-full",
                      selectedPillar.id === pillar.id
                        ? "border-brand-primary shadow-lg shadow-brand-primary/20 ring-2 ring-brand-primary/20"
                        : "border-border/50 hover:border-brand-primary/50"
                    )}
                    onClick={() => setSelectedPillar(pillar)}
                  >
                    <div className="relative h-48 w-full overflow-hidden">
                      <Image
                        src={pillar.coverImage}
                        alt={pillar.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        priority={index < 3}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                      <div className="absolute top-4 left-4 flex items-center gap-2">
                        <div className={cn("p-2.5 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 shadow-xl")}>
                          <Icon className="w-5 h-5 text-white drop-shadow-lg" />
                        </div>
                        <Badge className="bg-white/20 backdrop-blur-md text-white border-white/30">
                          Pillar {pillar.number}
                        </Badge>
                      </div>
                      <div className="absolute bottom-4 left-4 right-4">
                        <h3 className="text-xl font-bold text-white drop-shadow-lg mb-1">
                          {pillar.name}
                        </h3>
                      </div>
                    </div>
                    <CardContent className="p-5">
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                        {pillar.description}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-between group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-colors"
                      >
                        <span className="text-sm font-medium">Explore Pillar</span>
                        <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          <Card className="border-2 border-brand-primary/20 shadow-xl overflow-hidden">
            <div className="relative h-64 w-full">
              <Image
                src={selectedPillar.coverImage}
                alt={selectedPillar.name}
                fill
                className="object-cover"
                sizes="100vw"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-8">
                <div className="flex items-center gap-4 mb-3">
                  <div className={cn("p-3 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 shadow-xl")}>
                    {(() => {
                      const Icon = selectedPillar.icon;
                      return <Icon className="w-7 h-7 text-white drop-shadow-lg" />;
                    })()}
                  </div>
                  <Badge className="bg-white/20 backdrop-blur-md text-white border-white/30">
                    Pillar {selectedPillar.number} of 6
                  </Badge>
                </div>
                <h2 className="text-3xl font-bold text-white drop-shadow-lg mb-2">
                  {selectedPillar.name}
                </h2>
                <p className="text-white/90 drop-shadow-md text-base max-w-3xl">
                  {selectedPillar.description}
                </p>
              </div>
            </div>

            <CardContent className="p-8 space-y-6">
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