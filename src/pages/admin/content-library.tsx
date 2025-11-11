import { useState, useEffect, useRef } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Heart,
  Sparkles,
  Eye,
  Wind,
  BookOpen,
  ArrowLeft,
  ShieldAlert,
  Loader2
} from "lucide-react";
import { useRouter } from "next/router";
import {
  meditationLibraryService,
  MeditationItem,
  affirmationLibraryService,
  AffirmationItem,
  quickFixLibraryService,
  QuickFixItem,
  visualizationLibraryService,
  VisualizationItem,
  gratitudeLibraryService,
  GratitudeItem
} from "@/services/contentLibraryService";
import { useAuth } from "@/contexts/AuthContext";

type ContentType = "meditation" | "affirmation" | "quickfix" | "visualization" | "gratitude";

export default function ContentLibraryAdminPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<ContentType>("meditation");
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [showAccessDenied, setShowAccessDenied] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const authCheckComplete = useRef(false);

  // Content state
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [quickFixes, setQuickFixes] = useState<QuickFixItem[]>([]);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([]);

  // Form state
  const [formData, setFormData] = useState<any>({});

  // Single consolidated authorization check
  useEffect(() => {
    // Prevent duplicate checks
    if (authCheckComplete.current) return;

    // Wait for auth to finish loading
    if (authLoading) {
      console.log("[Admin] Auth still loading...");
      return;
    }

    // No user = redirect to login (only once)
    if (!user) {
      console.log("[Admin] No user found, redirecting to login");
      authCheckComplete.current = true;
      router.replace("/login");
      return;
    }

    // User exists but no profile yet = wait
    if (!profile) {
      console.log("[Admin] User exists, waiting for profile...");
      return;
    }

    // Profile loaded - check authorization
    console.log("[Admin] Checking authorization. Role:", profile.role);
    authCheckComplete.current = true;

    if (profile.role === "admin") {
      console.log("[Admin] ✅ Admin access granted");
      setIsAuthorized(true);
    } else {
      console.log("[Admin] ❌ Access denied - not an admin");
      setShowAccessDenied(true);
    }
  }, [user, profile, authLoading, router]);

  // Load content only when authorized
  useEffect(() => {
    if (isAuthorized && !showAccessDenied) {
      console.log("[Admin] Loading content library...");
      loadAllContent();
    }
  }, [isAuthorized, showAccessDenied]);

  const loadAllContent = async () => {
    try {
      setIsLoading(true);
      const [meditationsData, affirmationsData, quickFixesData, visualizationsData, gratitudesData] = await Promise.all([
        meditationLibraryService.getAll(),
        affirmationLibraryService.getAll(),
        quickFixLibraryService.getAll(),
        visualizationLibraryService.getAll(),
        gratitudeLibraryService.getAll()
      ]);

      setMeditations(meditationsData);
      setAffirmations(affirmationsData);
      setQuickFixes(quickFixesData);
      setVisualizations(visualizationsData);
      setGratitudes(gratitudesData);
    } catch (error) {
      console.error("Error loading content:", error);
      alert("Failed to load content library");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdd = (type: ContentType) => {
    setEditingItem(null);
    setFormData(getEmptyFormData(type));
    setShowForm(true);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData(item);
    setShowForm(true);
  };

  const handleSave = async () => {
    try {
      if (editingItem) {
        // Update existing
        await updateItem(activeTab, editingItem.id, formData);
      } else {
        // Create new
        await createItem(activeTab, formData);
      }
      await loadAllContent();
      setShowForm(false);
      setFormData({});
      setEditingItem(null);
    } catch (error) {
      console.error("Error saving:", error);
      alert("Failed to save item");
    }
  };

  const handleDelete = async (type: ContentType, id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;

    try {
      await deleteItem(type, id);
      await loadAllContent();
    } catch (error) {
      console.error("Error deleting:", error);
      alert("Failed to delete item");
    }
  };

  const createItem = async (type: ContentType, data: any) => {
    switch (type) {
      case "meditation":
        await meditationLibraryService.create(data);
        break;
      case "affirmation":
        await affirmationLibraryService.create(data);
        break;
      case "quickfix":
        await quickFixLibraryService.create(data);
        break;
      case "visualization":
        await visualizationLibraryService.create(data);
        break;
      case "gratitude":
        await gratitudeLibraryService.create(data);
        break;
    }
  };

  const updateItem = async (type: ContentType, id: string, data: any) => {
    switch (type) {
      case "meditation":
        await meditationLibraryService.update(id, data);
        break;
      case "affirmation":
        await affirmationLibraryService.update(id, data);
        break;
      case "quickfix":
        await quickFixLibraryService.update(id, data);
        break;
      case "visualization":
        await visualizationLibraryService.update(id, data);
        break;
      case "gratitude":
        await gratitudeLibraryService.update(id, data);
        break;
    }
  };

  const deleteItem = async (type: ContentType, id: string) => {
    switch (type) {
      case "meditation":
        await meditationLibraryService.delete(id);
        break;
      case "affirmation":
        await affirmationLibraryService.delete(id);
        break;
      case "quickfix":
        await quickFixLibraryService.delete(id);
        break;
      case "visualization":
        await visualizationLibraryService.delete(id);
        break;
      case "gratitude":
        await gratitudeLibraryService.delete(id);
        break;
    }
  };

  const getEmptyFormData = (type: ContentType) => {
    const base = { is_active: true, display_order: 0 };
    switch (type) {
      case "meditation":
        return { ...base, title: "", description: "", duration: "", category: "" };
      case "affirmation":
        return { ...base, title: "", content: "", category: "" };
      case "quickfix":
        return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "" };
      case "visualization":
        return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "" };
      case "gratitude":
        return { ...base, prompt: "", category: "" };
    }
  };

  const renderForm = () => {
    if (!showForm) return null;

    return (
      <Card className="mb-6 border-2 border-brand-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{editingItem ? "Edit" : "Add New"} {activeTab}</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeTab === "meditation" && (
            <>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Morning Calm"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Start your day with peaceful meditation"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Input
                    value={formData.duration || ""}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="Under 5 min"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Input
                    value={formData.category || ""}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="morning, stress, relaxation"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Audio URL (optional)</Label>
                <Input
                  value={formData.audio_url || ""}
                  onChange={(e) => setFormData({ ...formData, audio_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </>
          )}

          {activeTab === "affirmation" && (
            <>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Love & Self-Worth"
                />
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <Textarea
                  value={formData.content || ""}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="I am worthy of love and respect..."
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input
                  value={formData.category || ""}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="love, success, peace"
                />
              </div>
            </>
          )}

          {activeTab === "quickfix" && (
            <>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Box Breathing"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Calm your mind with 4-4-4-4 breathing technique"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Input
                    value={formData.duration || ""}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="2 min"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Input
                    value={formData.category || ""}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="breathing, energy, stress"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Icon Name</Label>
                  <Input
                    value={formData.icon_name || ""}
                    onChange={(e) => setFormData({ ...formData, icon_name: e.target.value })}
                    placeholder="Wind, Zap, Heart"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Color Gradient</Label>
                  <Input
                    value={formData.color_gradient || ""}
                    onChange={(e) => setFormData({ ...formData, color_gradient: e.target.value })}
                    placeholder="from-blue-400 to-cyan-500"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === "visualization" && (
            <>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Success Visualization"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Visualize your goals and see yourself achieving them"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Input
                    value={formData.duration || ""}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="10 min"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Input
                    value={formData.category || ""}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="success, peace, love"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Icon Name</Label>
                  <Input
                    value={formData.icon_name || ""}
                    onChange={(e) => setFormData({ ...formData, icon_name: e.target.value })}
                    placeholder="Star, Mountain, Heart"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Color Gradient</Label>
                  <Input
                    value={formData.color_gradient || ""}
                    onChange={(e) => setFormData({ ...formData, color_gradient: e.target.value })}
                    placeholder="from-yellow-400 to-amber-500"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === "gratitude" && (
            <>
              <div className="space-y-2">
                <Label>Prompt</Label>
                <Textarea
                  value={formData.prompt || ""}
                  onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                  placeholder="What made you smile today?"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input
                  value={formData.category || ""}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="daily, relationships, personal"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label>Active</Label>
            </div>
            <div className="space-y-2">
              <Label>Display Order</Label>
              <Input
                type="number"
                value={formData.display_order || 0}
                onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleSave} className="flex-1">
              <Save className="w-4 h-4 mr-2" />
              Save
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderList = (items: any[], type: ContentType) => {
    return (
      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-foreground">
                      {item.title || item.prompt}
                    </h4>
                    <Badge variant={item.is_active ? "default" : "secondary"}>
                      {item.is_active ? "Active" : "Inactive"}
                    </Badge>
                    <Badge variant="outline">{item.category}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {item.description || item.content || item.prompt}
                  </p>
                  {item.duration && (
                    <Badge variant="secondary" className="text-xs">
                      {item.duration}
                    </Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleEdit(item)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(type, item.id)}
                    className="hover:bg-red-100 dark:hover:bg-red-900/20"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  // Show loading while checking auth
  if (authLoading || (!isAuthorized && !showAccessDenied)) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
          <p className="text-muted-foreground">Verifying access...</p>
        </div>
      </AppLayout>
    );
  }

  // Show access denied
  if (showAccessDenied) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen p-6 text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground mb-6">
            You need administrator privileges to access this page.
          </p>
          <Button onClick={() => router.push("/settings")}>
            Return to Settings
          </Button>
        </div>
      </AppLayout>
    );
  }

  // Show loading while fetching content
  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
          <p className="text-muted-foreground">Loading content library...</p>
        </div>
      </AppLayout>
    );
  }

  // Render admin interface (only when fully authorized)
  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/settings")}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Content Library Management</h1>
            <p className="text-muted-foreground text-sm mt-1">Add, edit, or remove content for all activity sections</p>
          </div>
        </div>

        <Card className="bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-2 border-brand-primary/20">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground">Admin Tools</h4>
                <p className="text-sm text-muted-foreground">
                  Manage all content libraries from this central location. Changes are reflected immediately in the app.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ContentType)}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="meditation" className="gap-2">
              <Heart className="w-4 h-4" />
              <span className="hidden sm:inline">Meditation</span>
            </TabsTrigger>
            <TabsTrigger value="affirmation" className="gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Affirmation</span>
            </TabsTrigger>
            <TabsTrigger value="quickfix" className="gap-2">
              <Wind className="w-4 h-4" />
              <span className="hidden sm:inline">Quick Fix</span>
            </TabsTrigger>
            <TabsTrigger value="visualization" className="gap-2">
              <Eye className="w-4 h-4" />
              <span className="hidden sm:inline">Visualization</span>
            </TabsTrigger>
            <TabsTrigger value="gratitude" className="gap-2">
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Gratitude</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="meditation" className="space-y-4">
            <Button onClick={() => handleAdd("meditation")} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Meditation
            </Button>
            {renderForm()}
            {renderList(meditations, "meditation")}
          </TabsContent>

          <TabsContent value="affirmation" className="space-y-4">
            <Button onClick={() => handleAdd("affirmation")} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Affirmation
            </Button>
            {renderForm()}
            {renderList(affirmations, "affirmation")}
          </TabsContent>

          <TabsContent value="quickfix" className="space-y-4">
            <Button onClick={() => handleAdd("quickfix")} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Quick Fix Tool
            </Button>
            {renderForm()}
            {renderList(quickFixes, "quickfix")}
          </TabsContent>

          <TabsContent value="visualization" className="space-y-4">
            <Button onClick={() => handleAdd("visualization")} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Visualization
            </Button>
            {renderForm()}
            {renderList(visualizations, "visualization")}
          </TabsContent>

          <TabsContent value="gratitude" className="space-y-4">
            <Button onClick={() => handleAdd("gratitude")} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Gratitude Prompt
            </Button>
            {renderForm()}
            {renderList(gratitudes, "gratitude")}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
