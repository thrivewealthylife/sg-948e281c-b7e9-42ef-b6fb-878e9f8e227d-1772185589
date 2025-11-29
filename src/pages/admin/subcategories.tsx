import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { categoryService, type ContentCategory as Subcat } from "@/services/categoryService";
import { MediaUploadInput } from "@/components/MediaUploadInput";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  Image as ImageIcon,
  Trash2,
  ShieldAlert,
  RefreshCw,
  Sparkles,
  ShieldCheck
} from "lucide-react";

export default function AdminSubcategoriesPage() {
  const router = useRouter();
  const { profile, loading, isAuthenticated } = useUniversalAuth();
  const { toast } = useToast();

  const [isBusy, setIsBusy] = useState(false);
  const [categories, setCategories] = useState<Subcat[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [newCatName, setNewCatName] = useState("");
  // ENHANCED: Add initialized state to track when auth check is complete
  const [authInitialized, setAuthInitialized] = useState(false);

  // ENHANCED: More robust admin check
  const isAdminRole = (role?: string | null) => {
    const r = (role || "").toString().trim().toLowerCase();
    return ["admin", "owner", "superadmin"].includes(r);
  };
  const isAdmin = isAdminRole(profile?.role);

  // ENHANCED: Track when auth check is complete
  useEffect(() => {
    if (!loading && isAuthenticated) {
      // Wait a moment for profile to be fully available
      const timer = setTimeout(() => {
        setAuthInitialized(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [loading, isAuthenticated]);

  // ENHANCED: Debug logging
  useEffect(() => {
    console.log("[Subcategories] Auth state:", {
      isLoading: loading,
      isAuthenticated,
      hasProfile: !!profile,
      role: profile?.role,
      isAdmin,
      authInitialized
    });
  }, [loading, isAuthenticated, profile, isAdmin, authInitialized]);

  // ENHANCED: Redirect if not authenticated after loading completes
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push("/login");
    }
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    if (!loading && !isAdmin) {
      // Soft guard; page shows restricted card below
    }
  }, [loading, isAdmin]);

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

  const handleUpdateCategoryName = async (cat: Subcat, newName: string) => {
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

  const handleCoverUploaded = async (cat: Subcat, url: string) => {
    try {
      const updated = await categoryService.update(cat.id, { cover_image_url: url });
      setCategories(prev => prev.map(c => (c.id === cat.id ? updated : c)));
      toast({ title: "Cover saved", description: "Cover image updated" });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to save cover", variant: "destructive" });
    }
  };

  const handleRemoveCover = async (cat: Subcat) => {
    try {
      const updated = await categoryService.update(cat.id, { cover_image_url: null as unknown as string });
      setCategories(prev => prev.map(c => (c.id === cat.id ? updated : c)));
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
              <CardDescription>Only administrators can access Subcategories.</CardDescription>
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
            <h1 className="text-3xl font-bold text-foreground">Subcategories</h1>
            <p className="text-muted-foreground">Create, rename and set cover images</p>
          </div>
          <Badge variant="secondary" className="gap-1">
            <ShieldCheck className="w-4 h-4" />
            Admin
          </Badge>
        </div>

        <Card className="border-2 border-brand-primary/20">
          <CardHeader className="flex flex-col gap-2">
            <CardTitle>Manage Subcategories</CardTitle>
            <CardDescription>Used across Meditation, Gratitude, and Visualization</CardDescription>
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
      </div>
    </AppLayout>
  );
}
