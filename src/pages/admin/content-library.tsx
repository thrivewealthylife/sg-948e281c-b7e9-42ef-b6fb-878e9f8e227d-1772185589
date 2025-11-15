import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { categoryService, type ContentCategory } from "@/services/categoryService";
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
  ShieldCheck
} from "lucide-react";

export default function ContentLibraryAdminPage() {
  const router = useRouter();
  const { profile, isLoading, isAuthenticated } = useAuth();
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

  // ENHANCED: Add initialized state to track when auth check is complete
  const [authInitialized, setAuthInitialized] = useState(false);

  // ENHANCED: More robust admin check
  const isAdmin = profile?.role === "admin";

  // ENHANCED: Track when auth check is complete
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      // Wait a moment for profile to be fully available
      const timer = setTimeout(() => {
        setAuthInitialized(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isLoading, isAuthenticated]);

  // ENHANCED: Debug logging
  useEffect(() => {
    console.log("[ContentLibrary] Auth state:", {
      isLoading,
      isAuthenticated,
      hasProfile: !!profile,
      role: profile?.role,
      isAdmin,
      authInitialized
    });
  }, [isLoading, isAuthenticated, profile, isAdmin, authInitialized]);

  // ENHANCED: Redirect if not authenticated after loading completes
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      // Soft guard; page shows restricted card below
    }
  }, [isLoading, isAdmin]);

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
  type Assignable = (MeditationItem | GratitudeItem | VisualizationItem) & { _type: AssignableType };

  const categoryNames = useMemo(
    () => categories.map(c => c.name).sort((a, b) => a.localeCompare(b)),
    [categories]
  );

  const filteredMeditations = useMemo(() => {
    const q = searchAssign.trim().toLowerCase();
    if (!q) return meditations;
    return meditations.filter(m =>
      [m.title, m.description, m.category].some(v => (v || "").toLowerCase().includes(q))
    );
  }, [meditations, searchAssign]);

  const filteredGratitudes = useMemo(() => {
    const q = searchAssign.trim().toLowerCase();
    if (!q) return gratitudes;
    return gratitudes.filter(g =>
      [g.prompt, g.category].some(v => (v || "").toLowerCase().includes(q))
    );
  }, [gratitudes, searchAssign]);

  const filteredVisualizations = useMemo(() => {
    const q = searchAssign.trim().toLowerCase();
    if (!q) return visualizations;
    return visualizations.filter(v =>
      [v.title, v.description, v.category].some(vv => (vv || "").toLowerCase().includes(q))
    );
  }, [visualizations, searchAssign]);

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

  // ENHANCED: Show loading state until auth is fully initialized
  if (isLoading || !authInitialized) {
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
                <Button variant="outline" onClick={() => router.push("/welcome")}>Go Home</Button>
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
            <h1 className="text-3xl font-bold text-foreground">Content Library Admin</h1>
            <p className="text-muted-foreground">Manage subcategories and assign them to your content</p>
          </div>
          <Badge variant="secondary" className="gap-1">
            <ShieldCheck className="w-4 h-4" />
            Admin
          </Badge>
        </div>

        <Tabs defaultValue="subcategories" className="space-y-6">
          <div className="-mx-2 sm:mx-0">
            <TabsList className="flex w-full overflow-x-auto gap-2 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur sm:justify-start">
              <TabsTrigger value="subcategories" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                <Sparkles className="w-4 h-4" />
                Subcategories
              </TabsTrigger>
              <TabsTrigger value="assign" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                <Upload className="w-4 h-4" />
                Assign Content
              </TabsTrigger>
            </TabsList>
          </div>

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
                              <img
                                src={cat.cover_image_url}
                                alt={cat.name}
                                className="h-full w-full object-cover"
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
                              category="categories"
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
                <CardTitle>Assign Content to Subcategories</CardTitle>
                <CardDescription>Update the “category” field for items in each section</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by title/description/prompt/category…"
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
                        Meditation
                      </TabsTrigger>
                      <TabsTrigger value="gratitude" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                        <Heart className="w-4 h-4" />
                        Gratitude
                      </TabsTrigger>
                      <TabsTrigger value="visualization" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
                        <Eye className="w-4 h-4" />
                        Visualization
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="meditation" className="space-y-4">
                    {loadingAssign ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[...Array(6)].map((_, i) => (
                          <Card key={i}><CardContent className="p-4"><Skeleton className="h-28 w-full" /></CardContent></Card>
                        ))}
                      </div>
                    ) : filteredMeditations.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No meditations found.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredMeditations.map((m) => (
                          <Card key={m.id} className="overflow-hidden">
                            <div className="grid grid-cols-[96px_1fr] gap-4 p-4">
                              <div className="h-24 w-24 rounded-lg overflow-hidden">
                                {m.image_url ? (
                                  <img src={m.image_url} alt={m.title} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="h-full w-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
                                )}
                              </div>
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                  <p className="font-medium line-clamp-1">{m.title || m.description}</p>
                                  <Badge variant="outline">{m.duration || "—"}</Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="secondary">{m.category || "Uncategorized"}</Badge>
                                  <span className="text-xs text-muted-foreground">ID: {m.id.slice(0, 6)}…</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Select
                                    value={m.category || ""}
                                    onValueChange={(val) => handleAssignCategory("meditation", m.id, val)}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Select subcategory" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {categoryNames.map((name) => (
                                        <SelectItem key={name} value={name}>{name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="gratitude" className="space-y-4">
                    {loadingAssign ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[...Array(6)].map((_, i) => (
                          <Card key={i}><CardContent className="p-4"><Skeleton className="h-28 w-full" /></CardContent></Card>
                        ))}
                      </div>
                    ) : filteredGratitudes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No gratitude prompts found.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredGratitudes.map((g) => (
                          <Card key={g.id} className="overflow-hidden">
                            <div className="grid grid-cols-[96px_1fr] gap-4 p-4">
                              <div className="h-24 w-24 rounded-lg overflow-hidden">
                                {g.image_url ? (
                                  <img src={g.image_url} alt={g.prompt} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="h-full w-full bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400" />
                                )}
                              </div>
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                  <p className="font-medium line-clamp-1">{g.prompt}</p>
                                  <Badge variant="outline">{g.has_audio ? "Audio" : "Text"}</Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="secondary">{g.category || "Uncategorized"}</Badge>
                                  <span className="text-xs text-muted-foreground">ID: {g.id.slice(0, 6)}…</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Select
                                    value={g.category || ""}
                                    onValueChange={(val) => handleAssignCategory("gratitude", g.id, val)}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Select subcategory" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {categoryNames.map((name) => (
                                        <SelectItem key={name} value={name}>{name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="visualization" className="space-y-4">
                    {loadingAssign ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[...Array(6)].map((_, i) => (
                          <Card key={i}><CardContent className="p-4"><Skeleton className="h-28 w-full" /></CardContent></Card>
                        ))}
                      </div>
                    ) : filteredVisualizations.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No visualizations found.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredVisualizations.map((v) => (
                          <Card key={v.id} className="overflow-hidden">
                            <div className="grid grid-cols-[96px_1fr] gap-4 p-4">
                              <div className="h-24 w-24 rounded-lg overflow-hidden">
                                {v.image_url ? (
                                  <img src={v.image_url} alt={v.title} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="h-full w-full bg-gradient-to-br from-purple-400 to-indigo-500" />
                                )}
                              </div>
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                  <p className="font-medium line-clamp-1">{v.title}</p>
                                  <Badge variant="outline">{v.duration || "—"}</Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="secondary">{v.category || "Uncategorized"}</Badge>
                                  <span className="text-xs text-muted-foreground">ID: {v.id.slice(0, 6)}…</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Select
                                    value={v.category || ""}
                                    onValueChange={(val) => handleAssignCategory("visualization", v.id, val)}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Select subcategory" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {categoryNames.map((name) => (
                                        <SelectItem key={name} value={name}>{name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
