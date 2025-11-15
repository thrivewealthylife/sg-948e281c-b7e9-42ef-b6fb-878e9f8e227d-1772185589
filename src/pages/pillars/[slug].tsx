
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Image from "next/image";
import { AppLayout } from "@/components/AppLayout";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pillarsService, type Pillar as DBPillar } from "@/services/pillarsService";
import { cn } from "@/lib/utils";
import { Play, ChevronLeft } from "lucide-react";
import Link from "next/link";

type PillarMeta = {
  slug: string;
  name: string;
  coverImage: string;
  tagline?: string;
  sampleVideoUrl?: string;
};

const LOCAL_PILLAR_META: Record<string, PillarMeta> = {
  "mind-mastery": {
    slug: "mind-mastery",
    name: "Master Your Mind",
    coverImage: "/1._Master_Your_Mind.webp",
    tagline: "Unlock the limitless potential within you."
  },
  "energy-alignment": {
    slug: "energy-alignment",
    name: "Align with Opportunity",
    coverImage: "/2._Align_with_Opportunity.webp",
    tagline: "When your energy and beliefs move in harmony, life begins to flow in your favor."
  },
  "emotional-resilience": {
    slug: "emotional-resilience",
    name: "Emotional Liberation",
    coverImage: "/3._Emotional_Liberation.webp",
    tagline: "Release the weight you've carried for too long."
  },
  "belief-identity": {
    slug: "belief-identity",
    name: "Belief System Reprogramming",
    coverImage: "/4._Belief_System_Reprogramming.webp",
    tagline: "Your beliefs are the blueprint of your reality."
  },
  "vibration-quantum": {
    slug: "vibration-quantum",
    name: "Vibrational Alignment",
    coverImage: "/5._Vibrational_Alignment.webp",
    tagline: "Everything is energy — and you are a transmitter of frequency."
  },
  "quantum-manifestation": {
    slug: "quantum-manifestation",
    name: "Quantum Manifestation",
    coverImage: "/6._Quantum_Manifestation.webp",
    tagline: "Step beyond logic into the field of infinite possibilities."
  }
};

type PillarData = {
  slug: string;
  name: string;
  description?: string;
  coverImage?: string;
  videoUrl?: string;
  tagline?: string;
};

export default function PillarDetailPage() {
  const router = useRouter();
  const slug = typeof router.query.slug === "string" ? router.query.slug : "";

  const [loading, setLoading] = useState(true);
  const [pillar, setPillar] = useState<PillarData | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "course" | "reference">("overview");

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!slug) return;
      try {
        setLoading(true);
        // Try Supabase
        const dbPillar = await pillarsService.getPillarBySlug(slug).catch(() => null as unknown as DBPillar | null);
        const localMeta = LOCAL_PILLAR_META[slug];

        if (!mounted) return;

        const data: PillarData = {
          slug,
          name: dbPillar?.name || localMeta?.name || "Pillar",
          description: dbPillar?.description || undefined,
          coverImage: localMeta?.coverImage,
          videoUrl: localMeta?.sampleVideoUrl,
          tagline: localMeta?.tagline
        };
        setPillar(data);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [slug]);

  const title = pillar?.name || "Pillar";
  const description = pillar?.description || pillar?.tagline || "This pillar guides your transformation journey.";
  const coverImage = pillar?.coverImage;
  const videoUrl = pillar?.videoUrl;

  const PlayZone = useMemo(() => {
    return (
      <Card className="overflow-hidden border-2">
        <div className="relative">
          <AspectRatio ratio={16 / 9}>
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                playsInline
                className="w-full h-full object-cover bg-black"
                poster={coverImage}
              />
            ) : coverImage ? (
              <div className="relative w-full h-full">
                <Image
                  src={coverImage}
                  alt={title}
                  fill
                  className="object-cover will-change-transform"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <Button
                      size="lg"
                      className="rounded-full bg-white text-black hover:bg-white/90 shadow-xl"
                      disabled
                    >
                      <Play className="w-5 h-5 mr-2" />
                      Play
                    </Button>
                    <p className="text-xs text-white/80">Video coming soon</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 animate-pulse" />
            )}
          </AspectRatio>
        </div>
      </Card>
    );
  }, [videoUrl, coverImage, title]);

  return (
    <AppLayout>
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl mx-auto">
        {/* Back */}
        <div className="mb-4">
          <Link href="/pillars" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Pillars
          </Link>
        </div>

        {/* Play zone */}
        {PlayZone}

        {/* Title and meta */}
        <div className="mt-4 md:mt-6">
          {loading ? (
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold leading-tight">{title}</h1>
                {pillar?.tagline && <p className="text-muted-foreground mt-1">{pillar.tagline}</p>}
              </div>
              <Badge className="self-start">Pillar</Badge>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="mt-6 md:mt-8">
          <Tabs value={activeTab} onValueChange={v => setActiveTab(v as typeof activeTab)} className="space-y-4">
            <TabsList className="grid grid-cols-3 md:w-[420px]">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="course">Course</TabsTrigger>
              <TabsTrigger value="reference">Reference</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <Card>
                <CardHeader>
                  <CardTitle>About this pillar</CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-5/6" />
                      <div className="h-4 bg-muted rounded w-4/6" />
                      <div className="h-4 bg-muted rounded w-3/6" />
                    </div>
                  ) : (
                    <p className="leading-relaxed text-sm md:text-base text-muted-foreground">{description}</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="course">
              <Card>
                <CardHeader>
                  <CardTitle>Course</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Structured practices and lessons aligned with the {title} pillar. This section can host modules, sessions,
                    and recommended content.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Card className="border-dashed">
                      <CardHeader>
                        <CardTitle className="text-base">Module 1</CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm text-muted-foreground">
                        Getting started with fundamentals. Content to be configured.
                      </CardContent>
                    </Card>
                    <Card className="border-dashed">
                      <CardHeader>
                        <CardTitle className="text-base">Module 2</CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm text-muted-foreground">
                        Practices and integration. Content to be configured.
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reference">
              <Card>
                <CardHeader>
                  <CardTitle>Reference</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Helpful links and key concepts related to {title}.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">Mindset</Badge>
                    <Badge variant="secondary">Daily practice</Badge>
                    <Badge variant="secondary">Journaling</Badge>
                    <Badge variant="secondary">Breathwork</Badge>
                  </div>
                  <div className="pt-2">
                    <Link href={`/explore?pillar=${encodeURIComponent(slug)}`}>
                      <Button variant="outline">Explore content for this pillar</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}
  