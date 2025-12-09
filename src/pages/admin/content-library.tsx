import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Image from "next/image";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { categoryService, type ContentCategory } from "@/services/categoryService";
import { pillarsService, type Pillar } from "@/services/pillarsService";
import { transformationJourneysService } from "@/services/transformationJourneysService";
import type { Database } from "@/integrations/supabase/types";
import {
  meditationLibraryService,
  gratitudeLibraryService,
  visualizationLibraryService,
  type MeditationItem,
  type GratitudeItem,
  type VisualizationItem,
} from "@/services/contentLibraryService";
import { MediaUploadInput } from "@/components/MediaUploadInput";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  Image as ImageIcon,
  Save,
  Trash2,
  ShieldAlert,
  Sparkles,
  Brain,
  Heart,
  Eye,
  Search,
  RefreshCw,
  Upload,
  ShieldCheck,
  Target,
  Compass
} from "lucide-react";
import { ContentManager } from "@/components/admin/ContentManager";
import { ContentAnalyticsDashboard } from "@/components/admin/ContentAnalyticsDashboard";
import { TranslationMemoryPanel } from "@/components/admin/TranslationMemoryPanel";

type TransformationJourney = Database["public"]["Tables"]["transformation_journeys"]["Row"];

export default function ContentLibraryAdminPage() {
  const router = useRouter();
  const { profile, loading, isAuthenticated } = useUniversalAuth();
  const { toast } = useToast();

  const [isBusy, setIsBusy] = useState<boolean>(false);

  // Subcategories
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState<boolean>(true);
  const [newCatName, setNewCatName] = useState<string>("");

  // Assign Content
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([]);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);
  const [loadingAssign, setLoadingAssign] = useState<boolean>(true);
  const [searchAssign, setSearchAssign] = useState<string>("");

  // Practice & Pillars state
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [selectedPillar, setSelectedPillar] = useState<string>("");
  const [loadingPillars, setLoadingPillars] = useState<boolean>(true);
  const [loadingPillarContent, setLoadingPillarContent] = useState<boolean>(false);
  const [pillarMeditations, setPillarMeditations] = useState<MeditationItem[]>([]);
  const [pillarGratitudes, setPillarGratitudes] = useState<GratitudeItem[]>([]);
  const [pillarVisualizations, setPillarVisualizations] = useState<VisualizationItem[]>([]);

  // Transformation Journeys state
  const [journeys, setJourneys] = useState<TransformationJourney[]>([]);
  const [loadingJourneys, setLoadingJourneys] = useState<boolean>(true);

  // ENHANCED: Add initialized state to track when auth check is complete
  const [authInitialized, setAuthInitialized] = useState(false);

  // ENHANCED: More robust admin check
  const isAdminRole = (role?: string | null) => {
    const r = (role || "").toString().trim().toLowerCase();
    return ["admin", "owner", "superadmin"].includes(r);
  };
  const isAdmin = isAdminRole(profile?.role);

  // Controlled main tabs (default to 'content', sync with ?tab=)
  const [activeMainTab, setActiveMainTab] = useState<"content" | "assign" | "practice" | "subcategories" | "journeys">(
    (typeof router.query.tab === "string" && (router.query.tab === "content" || router.query.tab === "assign" || router.query.tab === "practice" || router.query.tab === "subcategories" || router.query.tab === "journeys"))
      ? (router.query.tab as "content" | "assign" | "practice" | "subcategories" | "journeys")
      : "content"
  );

  useEffect(() => {
    const q = router.query.tab;
    if (typeof q === "string" && (q === "content" || q === "assign" || q === "practice" || q === "subcategories" || q === "journeys")) {
      setActiveMainTab(q as "content" | "assign" | "practice" | "subcategories" | "journeys");
    }
  }, [router.query.tab]);

  const handleMainTabChange = (val: string) => {
    const v = (val === "content" || val === "assign" || val === "practice" || val === "subcategories" || val === "journeys") ? val : "content";
    setActiveMainTab(v as "content" | "assign" | "practice" | "subcategories" | "journeys");
    router.replace(
      { pathname: router.pathname, query: { ...router.query, tab: v } },
      undefined,
      { shallow: true }
    );
  };

  // ENHANCED: Add initialized state to track when auth check is complete
  useEffect(() => {
    if (!loading && isAuthenticated) {
      // Wait a moment for profile to be fully available
      const timer = setTimeout(() => {
        setAuthInitialized(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [loading, isAuthenticated]);

  // ENHANCED: Redirect if not authenticated after loading completes
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push("/login");
    }
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    let mounted = true;
    const loadAll = async () => {
      try {
        setLoadingCategories(true);
        const cats = await categoryService.getAll();
        if (!mounted) return;
        setCategories(cats || []);
      } catch (e) {
        console.error("Load categories error:", e);
      } finally {
        if (mounted) setLoadingCategories(false);
      }
    };
    loadAll();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadAssign = async () => {
      try {
        setLoadingAssign(true);
        const [m, g, v] = await Promise.all([
          meditationLibraryService.getAll(),
          gratitudeLibraryService.getAll(),
          visualizationLibraryService.getAll()
        ]);
        if (!mounted) return;
        setMeditations(m || []);
        setGratitudes(g || []);
        setVisualizations(v || []);
      } catch (e) {
        console.error("Load assignables error:", e);
      } finally {
        if (mounted) setLoadingAssign(false);
      }
    };
    loadAssign();
    return () => {
      mounted = false;
    };
  }, []);

  // Load pillars for Practice & Pillars tab
  useEffect(() => {
    let mounted = true;
    const loadPillars = async () => {
      try {
        setLoadingPillars(true);
        const pillarsList = await pillarsService.getAllPillars();
        if (!mounted) return;
        setPillars(pillarsList || []);
        if (pillarsList.length > 0 && !selectedPillar) {
          setSelectedPillar(pillarsList[0].id);
        }
      } catch (e) {
        console.error("Load pillars error:", e);
      } finally {
        if (mounted) setLoadingPillars(false);
      }
    };
    loadPillars();
    return () => {
      mounted = false;
    };
  }, []);

  // Load transformation journeys
  useEffect(() => {
    let mounted = true;
    const loadJourneys = async () => {
      try {
        setLoadingJourneys(true);
        const journeysList = await transformationJourneysService.getAll();
        if (!mounted) return;
        setJourneys(journeysList || []);
      } catch (e) {
        console.error("Load journeys error:", e);
      } finally {
        if (mounted) setLoadingJourneys(false);
      }
    };
    loadJourneys();
    return () => {
      mounted = false;
    };
  }, []);

  // Load practice content for selected pillar
  useEffect(() => {
    let mounted = true;
    const loadPillarContent = async () => {
      if (!selectedPillar) return;
      try {
        setLoadingPillarContent(true);
        
        // Filter all content by pillar_id
        const [allMed, allGrat, allVis] = await Promise.all([
          meditationLibraryService.getAll(),
          gratitudeLibraryService.getAll(),
          visualizationLibraryService.getAll()
        ]);
        
        if (!mounted) return;
        
        setPillarMeditations(allMed.filter(m => m.pillar_id === selectedPillar));
        setPillarGratitudes(allGrat.filter(g => g.pillar_id === selectedPillar));
        setPillarVisualizations(allVis.filter(v => v.pillar_id === selectedPillar));
      } catch (e) {
        console.error("Load pillar content error:", e);
      } finally {
        if (mounted) setLoadingPillarContent(false);
      }
    };
    loadPillarContent();
    return () => {
      mounted = false;
    };
  }, [selectedPillar]);

  const refreshCategories = async () => {
    try {
      setLoadingCategories(true);
      const cats = await categoryService.getAll();
      setCategories(cats || []);
      toast({ title: "Refreshed", description: "Subcategories refreshed" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to refresh categories", variant: "destructive" });
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleCreateCategory = async () => {
    const name = newCatName.trim();
    if (!name) {
      toast({ title: "Name required", description: "Please enter a subcategory name", variant: "destructive" });
      return;
    }
    try {
      setIsBusy(true);
      const exists = categories.some(c => c.name.toLowerCase() === name.toLowerCase());
      if (exists) {
        toast({ title: "Already exists", description: `"${name}" is already in your subcategories` });
        return;
      }
      const created = await categoryService.create({ name });
      setCategories(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCatName("");
      toast({ title: "Subcategory added", description: `"${created.name}" created` });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to create subcategory", variant: "destructive" });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSeedDefaults = async () => {
    const defaults = [
      "Stress Relief",
      "Self-Confidence",
      "Self-Love",
      "Abundance",
      "Healing",
      "Manifestation",
    ];
    try {
      setIsBusy(true);
      let createdCount = 0;
      for (const name of defaults) {
        const exists = categories.some(c => c.name.toLowerCase() === name.toLowerCase());
        if (!exists) {
          const c = await categoryService.create({ name });
          setCategories(prev => [...prev, c]);
          createdCount++;
        }
      }
      setCategories(prev => prev.sort((a, b) => a.name.localeCompare(b.name)));
      toast({
        title: "Defaults added",
        description: createdCount > 0 ? `Added ${createdCount} subcategories` : "All defaults already exist"
      });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to add defaults", variant: "destructive" });
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateCategoryName = async (cat: ContentCategory, newName: string) => {
    const name = newName.trim();
    if (!name || name === cat.name) return;
    try {
      const updated = await categoryService.update(cat.id, { name });
      setCategories(prev => prev.map(c => (c.id === cat.id ? updated : c)).sort((a, b) => a.name.localeCompare(b.name)));
      toast({ title: "Updated", description: "Subcategory renamed" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to rename subcategory", variant: "destructive" });
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (!confirm("Delete this subcategory? This will not change existing content categories.")) return;
    try {
      await categoryService.delete(catId);
      setCategories(prev => prev.filter(c => c.id !== catId));
      toast({ title: "Deleted", description: "Subcategory removed" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to delete subcategory", variant: "destructive" });
    }
  };

  const handleCoverUploaded = async (cat: ContentCategory, url: string) => {
    try {
      const updated = await categoryService.update(cat.id, { cover_image_url: url });
      setCategories(prev => prev.map(c => (c.id === cat.id ? updated : c)));
      toast({ title: "Cover saved", description: "Cover image updated" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to save cover", variant: "destructive" });
    }
  };

  const handleRemoveCover = async (cat: ContentCategory) => {
    try {
      const updated = await categoryService.update(cat.id, { cover_image_url: null as unknown as string });
      setCategories(prev => prev.map(c => (c.id === cat.id ? updated : c)));
      toast({ title: "Cover removed" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to remove cover", variant: "destructive" });
    }
  };

  // Assign content helpers
  type AssignableType = "meditation" | "gratitude" | "visualization";
  
  const categoryNames = useMemo(
    () => categories.map(c => c.name).sort((a, b) => a.localeCompare(b)),
    [categories]
  );

  const handleAssignCategory = async (type: AssignableType, id: string, newCategory: string) => {
    try {
      if (type === "meditation") {
        const updated = await meditationLibraryService.update(id, { category: newCategory });
        setMeditations(prev => prev.map(m => (m.id === id ? updated : m)));
      } else if (type === "gratitude") {
        const updated = await gratitudeLibraryService.update(id, { category: newCategory });
        setGratitudes(prev => prev.map(g => (g.id === id ? updated : g)));
      } else {
        const updated = await visualizationLibraryService.update(id, { category: newCategory });
        setVisualizations(prev => prev.map(v => (v.id === id ? updated : v)));
      }
      toast({ title: "Saved", description: `Assigned to “${newCategory}”` });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to assign category", variant: "destructive" });
    }
  };

  const handleAssignToPillar = async (type: "meditation" | "gratitude" | "visualization", contentId: string, pillarId: string) => {
    try {
      if (type === "meditation") {
        const updated = await meditationLibraryService.update(contentId, { pillar_id: pillarId });
        setPillarMeditations(prev => [...prev, updated]);
        setMeditations(prev => prev.map(m => m.id === contentId ? updated : m));
      } else if (type === "gratitude") {
        const updated = await gratitudeLibraryService.update(contentId, { pillar_id: pillarId });
        setPillarGratitudes(prev => [...prev, updated]);
        setGratitudes(prev => prev.map(g => g.id === contentId ? updated : g));
      } else {
        const updated = await visualizationLibraryService.update(contentId, { pillar_id: pillarId });
        setPillarVisualizations(prev => [...prev, updated]);
        setVisualizations(prev => prev.map(v => v.id === contentId ? updated : v));
      }
      toast({ title: "Assigned", description: "Content assigned to pillar successfully" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to assign content to pillar", variant: "destructive" });
    }
  };

  const handleRemoveFromPillar = async (type: "meditation" | "gratitude" | "visualization", contentId: string) => {
    try {
      if (type === "meditation") {
        const updated = await meditationLibraryService.update(contentId, { pillar_id: null });
        setPillarMeditations(prev => prev.filter(m => m.id !== contentId));
        setMeditations(prev => prev.map(m => m.id === contentId ? updated : m));
      } else if (type === "gratitude") {
        const updated = await gratitudeLibraryService.update(contentId, { pillar_id: null });
        setPillarGratitudes(prev => prev.filter(g => g.id !== contentId));
        setGratitudes(prev => prev.map(g => g.id === contentId ? updated : g));
      } else {
        const updated = await visualizationLibraryService.update(contentId, { pillar_id: null });
        setPillarVisualizations(prev => prev.filter(v => v.id !== contentId));
        setVisualizations(prev => prev.map(v => v.id === contentId ? updated : v));
      }
      toast({ title: "Removed", description: "Content removed from pillar" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to remove content from pillar", variant: "destructive" });
    }
  };

  // Pillar cover image handlers
  const handlePillarCoverUploaded = async (pillarId: string, url: string) => {
    try {
      await pillarsService.updatePillar(pillarId, { cover_image_url: url });
      setPillars(prev => prev.map(p => p.id === pillarId ? { ...p, cover_image_url: url } : p));
      toast({ title: "Cover saved", description: "Pillar cover image updated" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to save cover", variant: "destructive" });
    }
  };

  const handleRemovePillarCover = async (pillarId: string) => {
    try {
      await pillarsService.updatePillar(pillarId, { cover_image_url: null });
      setPillars(prev => prev.map(p => p.id === pillarId ? { ...p, cover_image_url: null } : p));
      toast({ title: "Cover removed" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to remove cover", variant: "destructive" });
    }
  };

  // Journey management handlers
  const handleUpdateJourney = async (id: string, updates: Partial<TransformationJourney>) => {
    try {
      const updated = await transformationJourneysService.update(id, updates);
      setJourneys(prev => prev.map(j => j.id === id ? updated : j));
      toast({ title: "Updated", description: "Journey updated successfully" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to update journey", variant: "destructive" });
    }
  };

  const handleToggleJourneyActive = async (id: string, isActive: boolean) => {
    try {
      await transformationJourneysService.toggleActive(id, isActive);
      setJourneys(prev => prev.map(j => j.id === id ? { ...j, is_active: isActive } : j));
      toast({ title: "Updated", description: `Journey ${isActive ? "activated" : "deactivated"}` });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to toggle journey status", variant: "destructive" });
    }
  };

  const handleJourneyCoverUploaded = async (journey: TransformationJourney, url: string) => {
    try {
      await handleUpdateJourney(journey.id, { cover_image_url: url });
      toast({ title: "Cover saved", description: "Journey cover image updated" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to save cover", variant: "destructive" });
    }
  };

  const handleRemoveJourneyCover = async (journey: TransformationJourney) => {
    try {
      await handleUpdateJourney(journey.id, { cover_image_url: null });
      toast({ title: "Cover removed" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to remove cover", variant: "destructive" });
    }
  };

  // ENHANCED: Show loading state until auth is fully initialized
  if (loading || !authInitialized) {
    return (
      <AppLayout>
        <div className="p-6 space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card><CardContent className="p-6"><Skeleton className="h-40 w-full" /></CardContent></Card>
            <Card><CardContent className="p-6"><Skeleton className="h-40 w-full" /></CardContent></Card>
          </div>
        </div>
      </AppLayout>
    );
  }

  // ENHANCED: Only show restricted area after auth is fully initialized
  if (!isAdmin) {
    return (
      <AppLayout>
        <div className="p-6">
          <Card className="border-2 border-red-200 bg-red-50 dark:bg-red-950/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                Restricted Area
              </CardTitle>
              <CardDescription>Only administrators can access the Content Library Admin.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Current role: <Badge variant="outline">{profile?.role || 'none'}</Badge>
                </p>
                <Button variant="outline" onClick={() => router.push("/login")}>Go Home</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Content Workspace</h1>
            <p className="text-muted-foreground">Create content, assign categories, and manage subcategories in one place</p>
          </div>
          <Badge variant="secondary" className="gap-1">
            <ShieldCheck className="w-4 h-4" />
            Admin
          </Badge>
        </div>

        <Tabs value={activeMainTab} onValueChange={handleMainTabChange} className="space-y-6">
          <div className="-mx-2 sm:mx-0">
            <TabsList className="flex w-full overflow-x-auto gap-2 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur sm:justify-start">
              <TabsTrigger value="content" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                <Upload className="w-4 h-4" />
                Content
              </TabsTrigger>
              <TabsTrigger value="journeys" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                <Compass className="w-4 h-4" />
                Journeys
              </TabsTrigger>
              <TabsTrigger value="assign" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                <Upload className="w-4 h-4" />
                Assign Content
              </TabsTrigger>
              <TabsTrigger value="practice" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                <Target className="w-4 h-4" />
                Practice & Pillars
              </TabsTrigger>
              <TabsTrigger value="subcategories" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                <Sparkles className="w-4 h-4" />
                Subcategories
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="content" className="space-y-6">
            <ContentManager />
          </TabsContent>

          <TabsContent value="journeys" className="space-y-6">
            <Card className="border-2 border-brand-primary/20">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle>Transformation Journeys</CardTitle>
                <CardDescription>Manage transformation journey cards with cover images for Mindvalley-style home page</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {loadingJourneys ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(6)].map((_, i) => (
                      <Card key={i}>
                        <CardContent className="p-4 space-y-3">
                          <Skeleton className="h-48 w-full rounded-lg" />
                          <Skeleton className="h-6 w-full" />
                          <Skeleton className="h-4 w-3/4" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : journeys.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No journeys found. This is unexpected - default journeys should exist.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {journeys.map((journey) => (
                      <Card key={journey.id} className="overflow-hidden border-2 hover:border-brand-primary/30 transition-colors">
                        <CardHeader className="p-0">
                          <div className="relative h-48 w-full overflow-hidden">
                            {journey.cover_image_url ? (
                              <Image
                                src={journey.cover_image_url}
                                alt={journey.title}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              />
                            ) : (
                              <div className={`h-full w-full bg-gradient-to-br ${journey.gradient} flex items-center justify-center text-white/80`}>
                                <Compass className="w-16 h-16" />
                              </div>
                            )}
                            <div className="absolute top-2 right-2 flex items-center gap-2">
                              <Badge variant={journey.is_active ? "default" : "secondary"}>
                                {journey.is_active ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-3">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h3 className="font-bold text-lg">{journey.title}</h3>
                              <Badge variant="outline" className="text-xs">{journey.duration} min</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{journey.description}</p>
                            {journey.tags && journey.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {journey.tags.map((tag) => (
                                  <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          <Separator />

                          <div className="space-y-2">
                            <Label>Cover Image</Label>
                            <MediaUploadInput
                              mediaType="image"
                              category={"journeys" as any}
                              currentUrl={journey.cover_image_url || undefined}
                              onUploadComplete={(url) => handleJourneyCoverUploaded(journey, url)}
                              onRemove={() => handleRemoveJourneyCover(journey)}
                              description="Recommended: 1200x800+ JPG/PNG/WebP"
                            />
                          </div>

                          <div className="flex items-center justify-between pt-2">
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={!!journey.is_active}
                                onCheckedChange={(checked) => handleToggleJourneyActive(journey.id, checked)}
                              />
                              <Label className="text-sm">Active</Label>
                            </div>
                            <span className="text-xs text-muted-foreground">Order: {journey.display_order}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subcategories" className="space-y-6">
            <Card className="border-2 border-brand-primary/20">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle>Manage Subcategories</CardTitle>
                <CardDescription>Create and customize subcategories used across Meditation, Gratitude, and Visualization</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="flex-1">
                    <Label htmlFor="newCat">Add Subcategory</Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        id="newCat"
                        placeholder="e.g. Stress Relief"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                      />
                      <Button onClick={handleCreateCategory} disabled={isBusy}>Add</Button>
                    </div>
                  </div>
                  <div className="flex items-end gap-2">
                    <Button variant="outline" onClick={refreshCategories} disabled={loadingCategories}>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                    <Button variant="secondary" onClick={handleSeedDefaults} disabled={isBusy}>
                      <Plus className="w-4 h-4 mr-2" />
                      Quick Add Defaults
                    </Button>
                  </div>
                </div>

                <Separator />

                {loadingCategories ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(6)].map((_, i) => (
                      <Card key={i}>
                        <CardContent className="p-4 space-y-3">
                          <Skeleton className="h-32 w-full rounded-lg" />
                          <Skeleton className="h-9 w-full" />
                          <div className="flex gap-2">
                            <Skeleton className="h-9 w-24" />
                            <Skeleton className="h-9 w-24" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : categories.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No subcategories yet. Add one above or use Quick Add Defaults.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map((cat) => (
                      <Card key={cat.id} className="overflow-hidden border-2 hover:border-brand-primary/30 transition-colors">
                        <CardHeader className="p-0">
                          <div className="relative h-40 w-full overflow-hidden">
                            {cat.cover_image_url ? (
                              <Image
                                src={cat.cover_image_url}
                                alt={cat.name}
                                fill
                                className="object-cover"
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              />
                            ) : (
                              <div className="h-full w-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white/80">
                                <ImageIcon className="w-10 h-10" />
                              </div>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-3">
                          <div className="space-y-2">
                            <Label htmlFor={`name-${cat.id}`}>Name</Label>
                            <Input
                              id={`name-${cat.id}`}
                              defaultValue={cat.name}
                              onBlur={(e) => handleUpdateCategoryName(cat, e.target.value)}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Cover image</Label>
                            <MediaUploadInput
                              mediaType="image"
                              category={"categories" as any}
                              currentUrl={cat.cover_image_url || undefined}
                              onUploadComplete={(url) => handleCoverUploaded(cat, url)}
                              onRemove={() => handleRemoveCover(cat)}
                              description="Recommended: 1200x1200+ JPG/PNG/WebP"
                            />
                          </div>

                          <div className="flex items-center justify-between">
                            <Badge variant="outline">{cat.name}</Badge>
                            <Button
                              variant="destructive"
                              size="icon"
                              onClick={() => handleDeleteCategory(cat.id)}
                              title="Delete subcategory"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assign" className="space-y-6">
            <Card className="border-2 border-brand-primary/20">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle>Content by Subcategory</CardTitle>
                <CardDescription>View and manage content organized by subcategories</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search subcategories…"
                    className="pl-9"
                    value={searchAssign}
                    onChange={(e) => setSearchAssign(e.target.value)}
                  />
                </div>

                <Tabs defaultValue="meditation" className="space-y-6">
                  <div className="-mx-2 sm:mx-0">
                    <TabsList className="flex w-full overflow-x-auto gap-2 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur">
                      <TabsTrigger value="meditation" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                        <Brain className="w-4 h-4" />
                        Meditation ({meditations.length})
                      </TabsTrigger>
                      <TabsTrigger value="gratitude" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                        <Heart className="w-4 h-4" />
                        Gratitude ({gratitudes.length})
                      </TabsTrigger>
                      <TabsTrigger value="visualization" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                        <Eye className="w-4 h-4" />
                        Visualization ({visualizations.length})
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="meditation" className="space-y-4">
                    {loadingAssign || loadingCategories ? (
                      <div className="grid grid-cols-1 gap-4">
                        {[...Array(3)].map((_, i) => (
                          <Card key={i}><CardContent className="p-4"><Skeleton className="h-32 w-full" /></CardContent></Card>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {categories
                          .filter(cat => !searchAssign || cat.name.toLowerCase().includes(searchAssign.toLowerCase()))
                          .map((cat) => {
                            const categoryMeditations = meditations.filter(m => m.category === cat.name);
                            
                            return (
                              <Card key={cat.id} className="overflow-hidden border-2">
                                <CardHeader className="bg-muted/30">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <div className="w-12 h-12 rounded-lg overflow-hidden">
                                        {cat.cover_image_url ? (
                                          <Image src={cat.cover_image_url} alt={cat.name} fill className="object-cover" sizes="48px" />
                                        ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
                                        )}
                                      </div>
                                      <div>
                                        <CardTitle className="text-lg">{cat.name}</CardTitle>
                                        <div className="text-sm text-muted-foreground mt-1">
                                          {categoryMeditations.length} meditation{categoryMeditations.length !== 1 ? 's' : ''}
                                        </div>
                                      </div>
                                    </div>
                                    <Badge variant="secondary" className="gap-1">
                                      <Brain className="w-3 h-3" />
                                      {categoryMeditations.length}
                                    </Badge>
                                  </div>
                                </CardHeader>
                                <CardContent className="p-4">
                                  {categoryMeditations.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4">No meditations in this subcategory</p>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                      {categoryMeditations.map((m) => (
                                        <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                                          <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                            {m.image_url ? (
                                              <Image src={m.image_url} alt={m.title} fill className="object-cover" sizes="64px" />
                                            ) : (
                                              <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
                                            )}
                                          </div>
                                          <div className="flex-1 min-w-0 space-y-2">
                                            <div>
                                              <p className="font-medium text-sm line-clamp-1">{m.title}</p>
                                              <div className="flex items-center gap-2 mt-1">
                                                <Badge variant="outline" className="text-xs">{m.duration || "—"}</Badge>
                                                <span className="text-xs text-muted-foreground">ID: {m.id.slice(0, 6)}…</span>
                                              </div>
                                            </div>
                                            <Select
                                              value={m.category || ""}
                                              onValueChange={(val) => handleAssignCategory("meditation", m.id, val)}
                                            >
                                              <SelectTrigger className="w-full h-8 text-xs">
                                                <SelectValue placeholder="Assign subcategory" />
                                              </SelectTrigger>
                                              <SelectContent>
                                                {categoryNames.map((name) => (
                                                  <SelectItem key={name} value={name}>{name}</SelectItem>
                                                ))}
                                              </SelectContent>
                                            </Select>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            );
                          })}
                        
                        {/* Uncategorized section */}
                        {(() => {
                          const uncategorized = meditations.filter(m => !m.category || !categories.some(c => c.name === m.category));
                          if (uncategorized.length === 0) return null;
                          
                          return (
                            <Card className="overflow-hidden border-2 border-orange-200 dark:border-orange-800">
                              <CardHeader className="bg-orange-50 dark:bg-orange-950/20">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                                      <ShieldAlert className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <div>
                                      <CardTitle className="text-lg">Uncategorized</CardTitle>
                                      <div className="text-sm text-muted-foreground">{uncategorized.length} meditation{uncategorized.length !== 1 ? 's' : ''} without subcategory</div>
                                    </div>
                                  </div>
                                  <Badge variant="secondary" className="gap-1 bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                                    <Brain className="w-3 h-3" />
                                    {uncategorized.length}
                                  </Badge>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {uncategorized.map((m) => (
                                    <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                                      <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                        {m.image_url ? (
                                          <Image src={m.image_url} alt={m.title} fill className="object-cover" sizes="64px" />
                                        ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0 space-y-2">
                                        <div>
                                          <p className="font-medium text-sm line-clamp-1">{m.title}</p>
                                          <div className="flex items-center gap-2 mt-1">
                                            <Badge variant="outline" className="text-xs">{m.duration || "—"}</Badge>
                                            <span className="text-xs text-muted-foreground">ID: {m.id.slice(0, 6)}…</span>
                                          </div>
                                        </div>
                                        <Select
                                          value={m.category || ""}
                                          onValueChange={(val) => handleAssignCategory("meditation", m.id, val)}
                                        >
                                          <SelectTrigger className="w-full h-8 text-xs">
                                            <SelectValue placeholder="Assign subcategory" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {categoryNames.map((name) => (
                                              <SelectItem key={name} value={name}>{name}</SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })()}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="gratitude" className="space-y-4">
                    {loadingAssign || loadingCategories ? (
                      <div className="grid grid-cols-1 gap-4">
                        {[...Array(3)].map((_, i) => (
                          <Card key={i}><CardContent className="p-4"><Skeleton className="h-32 w-full" /></CardContent></Card>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {categories
                          .filter(cat => !searchAssign || cat.name.toLowerCase().includes(searchAssign.toLowerCase()))
                          .map((cat) => {
                            const categoryGratitudes = gratitudes.filter(g => g.category === cat.name);
                            
                            return (
                              <Card key={cat.id} className="overflow-hidden border-2">
                                <CardHeader className="bg-muted/30">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <div className="w-12 h-12 rounded-lg overflow-hidden">
                                        {cat.cover_image_url ? (
                                          <Image src={cat.cover_image_url} alt={cat.name} fill className="object-cover" sizes="48px" />
                                        ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400" />
                                        )}
                                      </div>
                                      <div>
                                        <CardTitle className="text-lg">{cat.name}</CardTitle>
                                        <div className="text-sm text-muted-foreground mt-1">
                                          {categoryGratitudes.length} prompt{categoryGratitudes.length !== 1 ? 's' : ''}
                                        </div>
                                      </div>
                                    </div>
                                    <Badge variant="secondary" className="gap-1">
                                      <Heart className="w-3 h-3" />
                                      {categoryGratitudes.length}
                                    </Badge>
                                  </div>
                                </CardHeader>
                                <CardContent className="p-4">
                                  {categoryGratitudes.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4">No gratitude prompts in this subcategory</p>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                      {categoryGratitudes.map((g) => (
                                        <div key={g.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                                          <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                            {g.image_url ? (
                                              <Image src={g.image_url} alt={g.prompt} fill className="object-cover" sizes="64px" />
                                            ) : (
                                              <div className="w-full h-full bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400" />
                                            )}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <p className="font-medium text-sm line-clamp-2">{g.prompt}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                              <Badge variant="outline" className="text-xs">{g.has_audio ? "Audio" : "Text"}</Badge>
                                              <span className="text-xs text-muted-foreground">ID: {g.id.slice(0, 6)}…</span>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            );
                          })}
                        
                        {/* Uncategorized section */}
                        {(() => {
                          const uncategorized = gratitudes.filter(g => !g.category || !categories.some(c => c.name === g.category));
                          if (uncategorized.length === 0) return null;
                          
                          return (
                            <Card className="overflow-hidden border-2 border-orange-200 dark:border-orange-800">
                              <CardHeader className="bg-orange-50 dark:bg-orange-950/20">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                                      <ShieldAlert className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <div>
                                      <CardTitle className="text-lg">Uncategorized</CardTitle>
                                      <p className="text-sm text-muted-foreground">{uncategorized.length} prompt{uncategorized.length !== 1 ? 's' : ''} without subcategory</p>
                                    </div>
                                  </div>
                                  <Badge variant="secondary" className="gap-1 bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                                    <Heart className="w-3 h-3" />
                                    {uncategorized.length}
                                  </Badge>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {uncategorized.map((g) => (
                                    <div key={g.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                                      <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                        {g.image_url ? (
                                          <Image src={g.image_url} alt={g.prompt} fill className="object-cover" sizes="64px" />
                                        ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0 space-y-2">
                                        <div>
                                          <p className="font-medium text-sm line-clamp-2">{g.prompt}</p>
                                          <div className="flex items-center gap-2 mt-1">
                                            <Badge variant="outline" className="text-xs">{g.has_audio ? "Audio" : "Text"}</Badge>
                                            <span className="text-xs text-muted-foreground">ID: {g.id.slice(0, 6)}…</span>
                                          </div>
                                        </div>
                                        <Select
                                          value={g.category || ""}
                                          onValueChange={(val) => handleAssignCategory("gratitude", g.id, val)}
                                        >
                                          <SelectTrigger className="w-full h-8 text-xs">
                                            <SelectValue placeholder="Assign subcategory" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {categoryNames.map((name) => (
                                              <SelectItem key={name} value={name}>{name}</SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })()}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="visualization" className="space-y-4">
                    {loadingAssign || loadingCategories ? (
                      <div className="grid grid-cols-1 gap-4">
                        {[...Array(3)].map((_, i) => (
                          <Card key={i}><CardContent className="p-4"><Skeleton className="h-32 w-full" /></CardContent></Card>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {categories
                          .filter(cat => !searchAssign || cat.name.toLowerCase().includes(searchAssign.toLowerCase()))
                          .map((cat) => {
                            const categoryVisualizations = visualizations.filter(v => v.category === cat.name);
                            
                            return (
                              <Card key={cat.id} className="overflow-hidden border-2">
                                <CardHeader className="bg-muted/30">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <div className="w-12 h-12 rounded-lg overflow-hidden">
                                        {cat.cover_image_url ? (
                                          <Image src={cat.cover_image_url} alt={cat.name} fill className="object-cover" sizes="48px" />
                                        ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-purple-400 to-indigo-500" />
                                        )}
                                      </div>
                                      <div>
                                        <CardTitle className="text-lg">{cat.name}</CardTitle>
                                        <div className="text-sm text-muted-foreground mt-1">
                                          {categoryVisualizations.length} visualization{categoryVisualizations.length !== 1 ? 's' : ''}
                                        </div>
                                      </div>
                                    </div>
                                    <Badge variant="secondary" className="gap-1">
                                      <Eye className="w-3 h-3" />
                                      {categoryVisualizations.length}
                                    </Badge>
                                  </div>
                                </CardHeader>
                                <CardContent className="p-4">
                                  {categoryVisualizations.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4">No visualizations in this subcategory</p>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                      {categoryVisualizations.map((v) => (
                                        <div key={v.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                                          <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                            {v.image_url ? (
                                              <Image src={v.image_url} alt={v.title} fill className="object-cover" sizes="64px" />
                                            ) : (
                                              <div className="w-full h-full bg-gradient-to-br from-purple-400 to-indigo-500" />
                                            )}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <p className="font-medium text-sm line-clamp-1">{v.title}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                              <Badge variant="outline" className="text-xs">{v.duration || "—"}</Badge>
                                              <span className="text-xs text-muted-foreground">ID: {v.id.slice(0, 6)}…</span>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            );
                          })}
                        
                        {/* Uncategorized section */}
                        {(() => {
                          const uncategorized = visualizations.filter(v => !v.category || !categories.some(c => c.name === v.category));
                          if (uncategorized.length === 0) return null;
                          
                          return (
                            <Card className="overflow-hidden border-2 border-orange-200 dark:border-orange-800">
                              <CardHeader className="bg-orange-50 dark:bg-orange-950/20">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                                      <ShieldAlert className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <div>
                                      <CardTitle className="text-lg">Uncategorized</CardTitle>
                                      <p className="text-sm text-muted-foreground">{uncategorized.length} visualization{uncategorized.length !== 1 ? 's' : ''} without subcategory</p>
                                    </div>
                                  </div>
                                  <Badge variant="secondary" className="gap-1 bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                                    <Eye className="w-3 h-3" />
                                    {uncategorized.length}
                                  </Badge>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {uncategorized.map((v) => (
                                    <div key={v.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                                      <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                        {v.image_url ? (
                                          <Image src={v.image_url} alt={v.title} fill className="object-cover" sizes="64px" />
                                        ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-purple-400 to-indigo-500" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0 space-y-2">
                                        <div>
                                          <p className="font-medium text-sm line-clamp-1">{v.title}</p>
                                          <div className="flex items-center gap-2 mt-1">
                                            <Badge variant="outline" className="text-xs">{v.duration || "—"}</Badge>
                                            <span className="text-xs text-muted-foreground">ID: {v.id.slice(0, 6)}…</span>
                                          </div>
                                        </div>
                                        <Select
                                          value={v.category || ""}
                                          onValueChange={(val) => handleAssignCategory("visualization", v.id, val)}
                                        >
                                          <SelectTrigger className="w-full h-8 text-xs">
                                            <SelectValue placeholder="Assign subcategory" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {categoryNames.map((name) => (
                                              <SelectItem key={name} value={name}>{name}</SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })()}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="practice" className="space-y-6">
            <Card className="border-2 border-brand-primary/20">
              <CardHeader>
                <CardTitle>Practice Exercises by Pillar</CardTitle>
                <CardDescription>
                  Assign meditation, affirmation, visualization, and gratitude activities to each of the 6 pillars. Each pillar contains 4 weeks of course content with associated practice exercises.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Pillar Selection */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-1 space-y-4">
                    <div className="space-y-3">
                      <Label htmlFor="pillar-select">Select Pillar</Label>
                      {loadingPillars ? (
                        <Skeleton className="h-10 w-full" />
                      ) : (
                        <Select value={selectedPillar} onValueChange={setSelectedPillar}>
                          <SelectTrigger id="pillar-select">
                            <SelectValue placeholder="Choose a pillar..." />
                          </SelectTrigger>
                          <SelectContent>
                            {pillars.map((pillar) => (
                              <SelectItem key={pillar.id} value={pillar.id}>
                                {pillar.icon} {pillar.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {selectedPillar && (
                      <div className="space-y-2 pt-2">
                        <Label>Pillar Cover Image</Label>
                        {(() => {
                          const p = pillars.find(px => px.id === selectedPillar);
                          if (!p) return null;
                          return (
                            <MediaUploadInput
                              mediaType="image"
                              category={"pillars" as any}
                              currentUrl={(p as any).cover_image_url || undefined}
                              onUploadComplete={(url) => handlePillarCoverUploaded(p.id, url)}
                              onRemove={() => handleRemovePillarCover(p.id)}
                              description="1200x800+ JPG/PNG"
                            />
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <Separator className="md:hidden my-4" />
                    {/* Selected Pillar Content */}
                    {selectedPillar && (
                      <div className="space-y-6">
                        {loadingPillarContent ? (
                          <div className="grid grid-cols-1 gap-4">
                            {[...Array(3)].map((_, i) => (
                              <Card key={i}>
                                <CardContent className="p-4">
                                  <Skeleton className="h-32 w-full" />
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <>
                            {/* Meditations for this Pillar */}
                            <Card className="border-2">
                              <CardHeader className="bg-muted/30">
                                <div className="flex items-center justify-between">
                                  <CardTitle className="flex items-center gap-2">
                                    <Brain className="w-5 h-5 text-purple-600" />
                                    Meditations
                                  </CardTitle>
                                  <Badge variant="secondary">{pillarMeditations.length} assigned</Badge>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4">
                                {pillarMeditations.length === 0 ? (
                                  <p className="text-sm text-muted-foreground text-center py-8">
                                    No meditations assigned to this pillar yet
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {pillarMeditations.map((m) => (
                                      <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                                        <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                          {m.image_url ? (
                                            <Image src={m.image_url} alt={m.title} fill className="object-cover" sizes="64px" />
                                          ) : (
                                            <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
                                          )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="font-medium text-sm line-clamp-1">{m.title}</p>
                                          <div className="flex items-center gap-2 mt-1">
                                            <Badge variant="outline" className="text-xs">{m.duration || "—"}</Badge>
                                            {m.category && <Badge variant="outline" className="text-xs">{m.category}</Badge>}
                                          </div>
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => handleRemoveFromPillar("meditation", m.id)}
                                          title="Remove from pillar"
                                        >
                                          <Trash2 className="w-4 h-4 text-destructive" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Add meditation to pillar */}
                                <div className="mt-4 p-4 border-2 border-dashed rounded-lg">
                                  <p className="text-sm font-medium mb-3">Assign Meditation to this Pillar</p>
                                  <Select onValueChange={(val) => handleAssignToPillar("meditation", val, selectedPillar)}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select a meditation..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {meditations
                                        .filter(m => !m.pillar_id || m.pillar_id !== selectedPillar)
                                        .map((m) => (
                                          <SelectItem key={m.id} value={m.id}>
                                            {m.title}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </CardContent>
                            </Card>

                            {/* Gratitude Prompts for this Pillar */}
                            <Card className="border-2">
                              <CardHeader className="bg-muted/30">
                                <div className="flex items-center justify-between">
                                  <CardTitle className="flex items-center gap-2">
                                    <Heart className="w-5 h-5 text-rose-600" />
                                    Gratitude Prompts
                                  </CardTitle>
                                  <Badge variant="secondary">{pillarGratitudes.length} assigned</Badge>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4">
                                {pillarGratitudes.length === 0 ? (
                                  <p className="text-sm text-muted-foreground text-center py-8">
                                    No gratitude prompts assigned to this pillar yet
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {pillarGratitudes.map((g) => (
                                      <div key={g.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                                        <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                          {g.image_url ? (
                                            <Image src={g.image_url} alt={g.prompt} fill className="object-cover" sizes="64px" />
                                          ) : (
                                            <div className="w-full h-full bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400" />
                                          )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="font-medium text-sm line-clamp-2">{g.prompt}</p>
                                          <div className="flex items-center gap-2 mt-1">
                                            {g.category && <Badge variant="outline" className="text-xs">{g.category}</Badge>}
                                          </div>
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => handleRemoveFromPillar("gratitude", g.id)}
                                          title="Remove from pillar"
                                        >
                                          <Trash2 className="w-4 h-4 text-destructive" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Add gratitude to pillar */}
                                <div className="mt-4 p-4 border-2 border-dashed rounded-lg">
                                  <p className="text-sm font-medium mb-3">Assign Gratitude Prompt to this Pillar</p>
                                  <Select onValueChange={(val) => handleAssignToPillar("gratitude", val, selectedPillar)}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select a gratitude prompt..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {gratitudes
                                        .filter(g => !g.pillar_id || g.pillar_id !== selectedPillar)
                                        .map((g) => (
                                          <SelectItem key={g.id} value={g.id}>
                                            {g.prompt}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </CardContent>
                            </Card>

                            {/* Visualizations for this Pillar */}
                            <Card className="border-2">
                              <CardHeader className="bg-muted/30">
                                <div className="flex items-center justify-between">
                                  <CardTitle className="flex items-center gap-2">
                                    <Eye className="w-5 h-5 text-blue-600" />
                                    Visualizations
                                  </CardTitle>
                                  <Badge variant="secondary">{pillarVisualizations.length} assigned</Badge>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4">
                                {pillarVisualizations.length === 0 ? (
                                  <p className="text-sm text-muted-foreground text-center py-8">
                                    No visualizations assigned to this pillar yet
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {pillarVisualizations.map((v) => (
                                      <div key={v.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                                        <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                          {v.image_url ? (
                                            <Image src={v.image_url} alt={v.title} fill className="object-cover" sizes="64px" />
                                          ) : (
                                            <div className="w-full h-full bg-gradient-to-br from-purple-400 to-indigo-500" />
                                          )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="font-medium text-sm line-clamp-1">{v.title}</p>
                                          <div className="flex items-center gap-2 mt-1">
                                            <Badge variant="outline" className="text-xs">{v.duration || "—"}</Badge>
                                            {v.category && <Badge variant="outline" className="text-xs">{v.category}</Badge>}
                                          </div>
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => handleRemoveFromPillar("visualization", v.id)}
                                          title="Remove from pillar"
                                        >
                                          <Trash2 className="w-4 h-4 text-destructive" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Add visualization to pillar */}
                                <div className="mt-4 p-4 border-2 border-dashed rounded-lg">
                                  <p className="text-sm font-medium mb-3">Assign Visualization to this Pillar</p>
                                  <Select onValueChange={(val) => handleAssignToPillar("visualization", val, selectedPillar)}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select a visualization..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {visualizations
                                        .filter(v => !v.pillar_id || v.pillar_id !== selectedPillar)
                                        .map((v) => (
                                          <SelectItem key={v.id} value={v.id}>
                                            {v.title}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </CardContent>
                            </Card>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}