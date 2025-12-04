import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent
} from "@/components/ui/tabs";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Search,
  Sparkles,
  Brain,
  Heart,
  Eye,
  Headphones,
  Clock,
  Image as ImageIcon,
  Zap,
  ListChecks,
  BookText,
  Wind
} from "lucide-react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import Link from "next/link";
import { useRouter } from "next/router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  affirmationLibraryService,
  meditationLibraryService,
  gratitudeLibraryService,
  visualizationLibraryService,
  type AffirmationItem,
  type MeditationItem,
  type GratitudeItem,
  type VisualizationItem
} from "@/services/contentLibraryService";
import { DEFAULT_CARD_GRID } from "@/lib/utils";

type TabKey = "tools" | "affirmations" | "meditation" | "gratitude" | "visualization";

export default function ExplorePage() {
  const { user } = useUniversalAuth();
  const router = useRouter();
  const pillarParam = typeof router.query.pillar === "string" ? router.query.pillar : undefined;
  const pillarMeta: Record<string, { number: number; name: string }> = {
    "mind-mastery": { number: 1, name: "Master Your Mind" },
    "energy-alignment": { number: 2, name: "Align with Opportunity" },
    "emotional-resilience": { number: 3, name: "Emotional Liberation" },
    "belief-identity": { number: 4, name: "Belief System Reprogramming" },
    "vibration-quantum": { number: 5, name: "Vibrational Alignment" },
    "quantum-manifestation": { number: 6, name: "Quantum Manifestation" },
  };

  const [activeTab, setActiveTab] = useState<TabKey>("tools");

  const [loading, setLoading] = useState(true);
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [gratitude, setGratitude] = useState<GratitudeItem[]>([]);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);

  // Shared search state
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [durationFilter, setDurationFilter] = useState<string>("all");
  const [audioOnly, setAudioOnly] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const loadAll = async () => {
      try {
        setLoading(true);
        const [a, m, g, v] = await Promise.all([
          affirmationLibraryService.getAll(),
          meditationLibraryService.getAll(),
          gratitudeLibraryService.getAll(),
          visualizationLibraryService.getAll(),
        ]);
        if (!isMounted) return;
        setAffirmations(a || []);
        setMeditations(m || []);
        setGratitude(g || []);
        setVisualizations(v || []);
      } catch (e) {
        console.error("Explore load error:", e);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadAll();
    return () => {
      isMounted = false;
    };
  }, []);

  // Reset filters when switching tab (keep search text to feel natural)
  useEffect(() => {
    if (activeTab === "tools") return;
    setCategoryFilter("all");
    setDurationFilter("all");
    setAudioOnly(false);
  }, [activeTab]);

  const tools = [
    { 
      title: "Meditation", 
      description: "Find inner peace with guided timers and sounds", 
      href: "/meditation", 
      icon: Wind,
      color: "text-blue-500",
      bg: "bg-blue-50 dark:bg-blue-950/30",
      borderColor: "border-blue-200 dark:border-blue-800"
    },
    { 
      title: "Affirmations", 
      description: "Reprogram your mind with positive statements", 
      href: "/affirmations", 
      icon: Sparkles,
      color: "text-purple-500",
      bg: "bg-purple-50 dark:bg-purple-950/30",
      borderColor: "border-purple-200 dark:border-purple-800"
    },
    { 
      title: "Visualization", 
      description: "See your success before it happens", 
      href: "/visualization", 
      icon: Eye,
      color: "text-indigo-500",
      bg: "bg-indigo-50 dark:bg-indigo-950/30",
      borderColor: "border-indigo-200 dark:border-indigo-800"
    },
    { 
      title: "Gratitude", 
      description: "Shift your vibration with appreciation", 
      href: "/gratitude", 
      icon: Heart,
      color: "text-rose-500",
      bg: "bg-rose-50 dark:bg-rose-950/30",
      borderColor: "border-rose-200 dark:border-rose-800"
    },
    { 
      title: "Vision Board", 
      description: "Map out your dreams visually", 
      href: "/vision-board", 
      icon: ImageIcon,
      color: "text-amber-500",
      bg: "bg-amber-50 dark:bg-amber-950/30",
      borderColor: "border-amber-200 dark:border-amber-800"
    },
    { 
      title: "Habits", 
      description: "Build consistency with daily tracking", 
      href: "/habits", 
      icon: ListChecks,
      color: "text-green-500",
      bg: "bg-green-50 dark:bg-green-950/30",
      borderColor: "border-green-200 dark:border-green-800"
    },
    { 
      title: "Journaling", 
      description: "Express your thoughts and clarity", 
      href: "/journaling", 
      icon: BookText,
      color: "text-cyan-500",
      bg: "bg-cyan-50 dark:bg-cyan-950/30",
      borderColor: "border-cyan-200 dark:border-cyan-800"
    },
    { 
      title: "Quick Reset", 
      description: "Get back on track in 5 minutes", 
      href: "/quick-reset", 
      icon: Zap,
      color: "text-orange-500",
      bg: "bg-orange-50 dark:bg-orange-950/30",
      borderColor: "border-orange-200 dark:border-orange-800"
    },
  ];

  // Helpers
  const normalize = (s: unknown) => String(s || "").toLowerCase();
  const includesQuery = (text: string) => {
    const q = normalize(query).trim();
    if (!q) return true;
    return normalize(text).includes(q);
  };

  const uniqueValues = (arr: string[]) => Array.from(new Set(arr.filter(Boolean))).sort((a, b) => a.localeCompare(b));

  // Build filter options per tab
  const categoriesForTab = useMemo(() => {
    switch (activeTab) {
      case "affirmations":
        return uniqueValues(affirmations.map(a => a.category || ""));
      case "meditation":
        return uniqueValues(meditations.map(m => m.category || ""));
      case "gratitude":
        return uniqueValues(gratitude.map(g => g.category || ""));
      case "visualization":
        return uniqueValues(visualizations.map(v => v.category || ""));
      default:
        return [];
    }
  }, [activeTab, affirmations, meditations, gratitude, visualizations]);

  const durationsForTab = useMemo(() => {
    switch (activeTab) {
      case "meditation":
        return uniqueValues(meditations.map(m => m.duration || ""));
      case "visualization":
        return uniqueValues(visualizations.map(v => v.duration || ""));
      default:
        return [];
    }
  }, [activeTab, meditations, visualizations]);

  // Apply filters per tab
  const filteredAffirmations = useMemo(() => {
    return affirmations.filter(a => {
      const matchesQuery = includesQuery(`${a.title} ${a.content} ${a.category}`);
      const matchesCategory = categoryFilter === "all" ? true : normalize(a.category || "") === normalize(categoryFilter);
      const matchesAudio = audioOnly ? !!a.has_audio || !!a.audio_url : true;
      return matchesQuery && matchesCategory && matchesAudio;
    });
  }, [affirmations, query, categoryFilter, audioOnly]);

  // Build subcategory list for Affirmations tab based on current filters
  const affirmationCategories = useMemo(() => {
    const groups: Record<string, { name: string; count: number; imageUrl?: string; hasAudioAny: boolean }> = {};
    for (const a of filteredAffirmations) {
      const name = a.category || "General";
      if (!groups[name]) {
        groups[name] = { name, count: 0, imageUrl: undefined, hasAudioAny: false };
      }
      groups[name].count += 1;
      if (!groups[name].imageUrl && a.image_url) groups[name].imageUrl = a.image_url;
      if (a.has_audio || a.audio_url) groups[name].hasAudioAny = true;
    }
    return Object.values(groups).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredAffirmations]);

  const filteredMeditations = useMemo(() => {
    return meditations.filter(m => {
      const matchesQuery = includesQuery(`${m.title} ${m.description} ${m.category}`);
      const matchesCategory = categoryFilter === "all" ? true : normalize(m.category || "") === normalize(categoryFilter);
      const matchesDuration = durationFilter === "all" ? true : normalize(m.duration || "") === normalize(durationFilter);
      const matchesAudio = audioOnly ? !!m.has_audio || !!m.audio_url : true;
      return matchesQuery && matchesCategory && matchesDuration && matchesAudio;
    });
  }, [meditations, query, categoryFilter, durationFilter, audioOnly]);

  // Grouped categories for Meditation
  const meditationCategories = useMemo(() => {
    const groups: Record<string, { name: string; count: number; imageUrl?: string; hasAudioAny: boolean; sampleDuration?: string }> = {};
    for (const m of filteredMeditations) {
      const name = m.category || "General";
      if (!groups[name]) {
        groups[name] = { name, count: 0, imageUrl: undefined, hasAudioAny: false, sampleDuration: undefined };
      }
      groups[name].count += 1;
      if (!groups[name].imageUrl && m.image_url) groups[name].imageUrl = m.image_url;
      if (m.has_audio || m.audio_url) groups[name].hasAudioAny = true;
      if (!groups[name].sampleDuration && m.duration) groups[name].sampleDuration = m.duration;
    }
    return Object.values(groups).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredMeditations]);

  const filteredGratitude = useMemo(() => {
    return gratitude.filter(g => {
      const matchesQuery = includesQuery(`${g.prompt} ${g.category}`);
      const matchesCategory = categoryFilter === "all" ? true : normalize(g.category || "") === normalize(categoryFilter);
      const matchesAudio = audioOnly ? !!g.has_audio || !!g.audio_url : true;
      return matchesQuery && matchesCategory && matchesAudio;
    });
  }, [gratitude, query, categoryFilter, audioOnly]);

  // Grouped categories for Gratitude
  const gratitudeCategories = useMemo(() => {
    const groups: Record<string, { name: string; count: number; imageUrl?: string; hasAudioAny: boolean }> = {};
    for (const g of filteredGratitude) {
      const name = g.category || "General";
      if (!groups[name]) {
        groups[name] = { name, count: 0, imageUrl: undefined, hasAudioAny: false };
      }
      groups[name].count += 1;
      if (!groups[name].imageUrl && g.image_url) groups[name].imageUrl = g.image_url;
      if (g.has_audio || g.audio_url) groups[name].hasAudioAny = true;
    }
    return Object.values(groups).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredGratitude]);

  const filteredVisualizations = useMemo(() => {
    return visualizations.filter(v => {
      const matchesQuery = includesQuery(`${v.title} ${v.description} ${v.category}`);
      const matchesCategory = categoryFilter === "all" ? true : normalize(v.category || "") === normalize(categoryFilter);
      const matchesDuration = durationFilter === "all" ? true : normalize(v.duration || "") === normalize(durationFilter);
      return matchesQuery && matchesCategory && matchesDuration;
    });
  }, [visualizations, query, categoryFilter, durationFilter]);

  // Grouped categories for Visualization
  const visualizationCategories = useMemo(() => {
    const groups: Record<string, { name: string; count: number; imageUrl?: string; sampleDuration?: string }> = {};
    for (const v of filteredVisualizations) {
      const name = v.category || "General";
      if (!groups[name]) {
        groups[name] = { name, count: 0, imageUrl: undefined, sampleDuration: undefined };
      }
      groups[name].count += 1;
      if (!groups[name].imageUrl && v.image_url) groups[name].imageUrl = v.image_url;
      if (!groups[name].sampleDuration && v.duration) groups[name].sampleDuration = v.duration;
    }
    return Object.values(groups).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredVisualizations]);

  // Render helpers
  const FilterBar = () => {
    return (
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search by title, content, or category..."
            className="pl-10 h-11 bg-background"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="category">Category</Label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger id="category" className="w-44">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {categoriesForTab.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(activeTab === "meditation" || activeTab === "visualization") && (
            <div className="flex items-center gap-2">
              <Label htmlFor="duration">Duration</Label>
              <Select value={durationFilter} onValueChange={setDurationFilter}>
                <SelectTrigger id="duration" className="w-44">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {durationsForTab.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {(activeTab === "affirmations" || activeTab === "meditation" || activeTab === "gratitude") && (
            <div className="flex items-center gap-2">
              <Switch id="audioOnly" checked={audioOnly} onCheckedChange={setAudioOnly} />
              <Label htmlFor="audioOnly" className="flex items-center gap-1">
                <Headphones className="w-4 h-4" />
                Audio only
              </Label>
            </div>
          )}
        </div>
      </div>
    );
  };

  const EmptyState = ({ message }: { message: string }) => (
    <div className="text-sm text-muted-foreground py-8">{message}</div>
  );

  const DefaultCard = ({
    title,
    subtitle,
    imageUrl,
    href,
    badges,
  }: {
    title: string;
    subtitle?: string;
    imageUrl?: string;
    href: string;
    badges?: { label: string; variant?: "outline" | "default" }[];
  }) => {
    const fallback = imageUrl || "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=800&q=80&fit=crop";
    return (
      <Link href={href}>
        <Card className="group relative cursor-pointer overflow-hidden border-2 hover:border-brand-primary/50 hover:shadow-2xl transition-all duration-300 aspect-square">
          {/* Background image */}
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={fallback}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          </div>

          {/* Readability gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

          {/* Floating badges (optional) */}
          {badges && badges.length > 0 && (
            <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start gap-2">
              {badges.map((b, idx) => (
                <Badge
                  key={idx}
                  variant={b.variant || "outline"}
                  className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow"
                >
                  {b.label}
                </Badge>
              ))}
            </div>
          )}

          {/* Floating title/subtitle */}
          <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-10">
            <h3 className="font-semibold text-white text-sm md:text-base leading-tight drop-shadow-lg line-clamp-2">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs md:text-sm text-white/80 mt-1 line-clamp-1">
                {subtitle}
              </p>
            )}
          </div>
        </Card>
      </Link>
    );
  };

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Explore</h1>
            <p className="text-muted-foreground mt-1">Discover transformational content across categories</p>
          </div>
        </div>

        {pillarParam && pillarMeta[pillarParam] && (
          <Alert className="border-brand-primary/30 bg-brand-primary/5">
            <AlertDescription>
              Exploring Pillar {pillarMeta[pillarParam].number}: {pillarMeta[pillarParam].name}. Content suggestions are tuned to this pillar.
            </AlertDescription>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabKey)} className="space-y-6">
          <TabsList className="flex flex-wrap w-full md:w-auto h-auto gap-2 bg-transparent p-0">
            <TabsTrigger 
              value="tools" 
              className="flex items-center gap-2 px-4 py-2 rounded-full border data-[state=active]:bg-brand-primary data-[state=active]:text-white data-[state=active]:border-brand-primary bg-background"
            >
              <Zap className="w-4 h-4" />
              All Tools
            </TabsTrigger>
            <TabsTrigger 
              value="affirmations" 
              className="flex items-center gap-2 px-4 py-2 rounded-full border data-[state=active]:bg-brand-primary data-[state=active]:text-white data-[state=active]:border-brand-primary bg-background"
            >
              <Sparkles className="w-4 h-4" />
              Affirmations
            </TabsTrigger>
            <TabsTrigger 
              value="meditation" 
              className="flex items-center gap-2 px-4 py-2 rounded-full border data-[state=active]:bg-brand-primary data-[state=active]:text-white data-[state=active]:border-brand-primary bg-background"
            >
              <Brain className="w-4 h-4" />
              Meditation
            </TabsTrigger>
            <TabsTrigger 
              value="gratitude" 
              className="flex items-center gap-2 px-4 py-2 rounded-full border data-[state=active]:bg-brand-primary data-[state=active]:text-white data-[state=active]:border-brand-primary bg-background"
            >
              <Heart className="w-4 h-4" />
              Gratitude
            </TabsTrigger>
            <TabsTrigger 
              value="visualization" 
              className="flex items-center gap-2 px-4 py-2 rounded-full border data-[state=active]:bg-brand-primary data-[state=active]:text-white data-[state=active]:border-brand-primary bg-background"
            >
              <Eye className="w-4 h-4" />
              Visualization
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tools" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link key={tool.href} href={tool.href}>
                    <Card className={`h-full transition-all duration-300 hover:shadow-lg hover:scale-[1.02] hover:border-brand-primary/50 border-2 ${tool.borderColor} bg-gradient-to-br from-white to-transparent dark:from-gray-950`}>
                      <CardContent className="p-6">
                        <div className={`w-12 h-12 rounded-2xl ${tool.bg} flex items-center justify-center mb-4`}>
                          <Icon className={`w-6 h-6 ${tool.color}`} />
                        </div>
                        <h3 className="font-bold text-lg mb-2">{tool.title}</h3>
                        <p className="text-sm text-muted-foreground">{tool.description}</p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="affirmations" className="space-y-6">
            <FilterBar />
            {loading ? (
              <div className={DEFAULT_CARD_GRID}>
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="h-64 animate-pulse bg-muted/30" />
                ))}
              </div>
            ) : affirmationCategories.length === 0 ? (
              <EmptyState message="No categories match your filters." />
            ) : (
              <div className={DEFAULT_CARD_GRID}>
                {affirmationCategories.map((cat) => (
                  <DefaultCard
                    key={cat.name}
                    title={cat.name}
                    subtitle={`${cat.count} affirmations`}
                    imageUrl={cat.imageUrl}
                    href={`/affirmations?category=${encodeURIComponent(cat.name)}`}
                    badges={[
                      ...(cat.hasAudioAny ? [{ label: "Audio", variant: "default" as const }] : []),
                    ]}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="meditation" className="space-y-6">
            <FilterBar />
            {loading ? (
              <div className={DEFAULT_CARD_GRID}>
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="h-64 animate-pulse bg-muted/30" />
                ))}
              </div>
            ) : meditationCategories.length === 0 ? (
              <EmptyState message="No categories match your filters." />
            ) : (
              <div className={DEFAULT_CARD_GRID}>
                {meditationCategories.map((cat) => (
                  <DefaultCard
                    key={cat.name}
                    title={cat.name}
                    subtitle={`${cat.count} meditations${cat.sampleDuration ? ` • ${cat.sampleDuration}` : ""}`}
                    imageUrl={cat.imageUrl}
                    href={`/meditation?category=${encodeURIComponent(cat.name)}`}
                    badges={[
                      ...(cat.sampleDuration ? [{ label: cat.sampleDuration }] : []),
                      ...(cat.hasAudioAny ? [{ label: "Audio", variant: "default" as const }] : []),
                    ]}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="gratitude" className="space-y-6">
            <FilterBar />
            {loading ? (
              <div className={DEFAULT_CARD_GRID}>
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="h-64 animate-pulse bg-muted/30" />
                ))}
              </div>
            ) : gratitudeCategories.length === 0 ? (
              <EmptyState message="No categories match your filters." />
            ) : (
              <div className={DEFAULT_CARD_GRID}>
                {gratitudeCategories.map((cat) => (
                  <DefaultCard
                    key={cat.name}
                    title={cat.name}
                    subtitle={`${cat.count} prompts`}
                    imageUrl={cat.imageUrl}
                    href={`/gratitude?category=${encodeURIComponent(cat.name)}`}
                    badges={[
                      ...(cat.hasAudioAny ? [{ label: "Audio", variant: "default" as const }] : []),
                    ]}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="visualization" className="space-y-6">
            <FilterBar />
            {loading ? (
              <div className={DEFAULT_CARD_GRID}>
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="h-64 animate-pulse bg-muted/30" />
                ))}
              </div>
            ) : visualizationCategories.length === 0 ? (
              <EmptyState message="No categories match your filters." />
            ) : (
              <div className={DEFAULT_CARD_GRID}>
                {visualizationCategories.map((cat) => (
                  <DefaultCard
                    key={cat.name}
                    title={cat.name}
                    subtitle={`${cat.count} visualizations${cat.sampleDuration ? ` • ${cat.sampleDuration}` : ""}`}
                    imageUrl={cat.imageUrl}
                    href={`/visualization?category=${encodeURIComponent(cat.name)}`}
                    badges={[
                      ...(cat.sampleDuration ? [{ label: cat.sampleDuration }] : []),
                    ]}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
