
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaUploadInput } from "@/components/MediaUploadInput";
import {
  Brain,
  Eye,
  Heart,
  Plus,
  Save,
  Edit,
  Trash2,
  X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  meditationLibraryService,
  type MeditationItem,
  affirmationLibraryService,
  type AffirmationItem,
  quickFixLibraryService,
  type QuickFixItem,
  visualizationLibraryService,
  type VisualizationItem,
  gratitudeLibraryService,
  type GratitudeItem,
  shortsLibraryService,
  type ShortItem
} from "@/services/contentLibraryService";
import { categoryService, type ContentCategory } from "@/services/categoryService";

type ContentType = "meditation" | "affirmation" | "quickfix" | "visualization" | "gratitude" | "short";

export function ContentManager() {
  const { toast } = useToast();

  const [contentTab, setContentTab] = useState<ContentType>("meditation");

  const [editingItem, setEditingItem] = useState<any>(null);
  const [showContentForm, setShowContentForm] = useState(false);
  const [formData, setFormData] = useState<any>({});

  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [quickFixes, setQuickFixes] = useState<QuickFixItem[]>([]);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([]);
  const [shorts, setShorts] = useState<ShortItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  // Categories from subcategories table
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  const categoryNames = useMemo(
    () => categories.map(c => c.name).sort((a, b) => a.localeCompare(b)),
    [categories]
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const [m, a, q, v, g, s, cats] = await Promise.all([
          meditationLibraryService.getAll(),
          affirmationLibraryService.getAll(),
          quickFixLibraryService.getAll(),
          visualizationLibraryService.getAll(),
          gratitudeLibraryService.getAll(),
          shortsLibraryService.getAll(),
          categoryService.getAll()
        ]);
        if (!mounted) return;
        setMeditations(m || []);
        setAffirmations(a || []);
        setQuickFixes(q || []);
        setVisualizations(v || []);
        setGratitudes(g || []);
        setShorts(s || []);
        setCategories(cats || []);
      } catch (e) {
        console.error("[ContentManager] Load error:", e);
        toast({ title: "Error", description: "Failed to load content", variant: "destructive" });
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [toast]);

  const getEmptyFormData = (type: ContentType) => {
    const base = { is_active: true, display_order: 0, image_url: "" };
    switch (type) {
      case "meditation": return { ...base, title: "", description: "", duration: "", category: "", audio_url: null };
      case "affirmation": return { ...base, title: "", content: "", category: "", audio_url: null, has_audio: false };
      case "quickfix": return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "", audio_url: null, video_url: null };
      case "visualization": return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "", video_url: null };
      case "gratitude": return { ...base, prompt: "", category: "" };
      case "short": return { ...base, title: "", message: "", author: "", type: "message", duration: "", category: "Wisdom", video_url: null };
    }
  };

  const handleAddContent = (type: ContentType) => {
    setEditingItem(null);
    setFormData(getEmptyFormData(type));
    setShowContentForm(true);
  };

  const handleEditContent = (item: any) => {
    setEditingItem(item);
    setFormData(item);
    setShowContentForm(true);
  };

  const createContentItem = async (type: ContentType, data: any) => {
    switch (type) {
      case "meditation": return meditationLibraryService.create(data);
      case "affirmation": return affirmationLibraryService.create(data);
      case "quickfix": return quickFixLibraryService.create(data);
      case "visualization": return visualizationLibraryService.create(data);
      case "gratitude": return gratitudeLibraryService.create(data);
      case "short": return shortsLibraryService.create(data);
    }
  };

  const updateContentItem = async (type: ContentType, id: string, data: any) => {
    switch (type) {
      case "meditation": return meditationLibraryService.update(id, data);
      case "affirmation": return affirmationLibraryService.update(id, data);
      case "quickfix": return quickFixLibraryService.update(id, data);
      case "visualization": return visualizationLibraryService.update(id, data);
      case "gratitude": return gratitudeLibraryService.update(id, data);
      case "short": return shortsLibraryService.update(id, data);
    }
  };

  const deleteContentItem = async (type: ContentType, id: string) => {
    switch (type) {
      case "meditation": return meditationLibraryService.delete(id);
      case "affirmation": return affirmationLibraryService.delete(id);
      case "quickfix": return quickFixLibraryService.delete(id);
      case "visualization": return visualizationLibraryService.delete(id);
      case "gratitude": return gratitudeLibraryService.delete(id);
      case "short": return shortsLibraryService.delete(id);
    }
  };

  const reloadForType = async (type: ContentType) => {
    switch (type) {
      case "meditation": setMeditations(await meditationLibraryService.getAll()); break;
      case "affirmation": setAffirmations(await affirmationLibraryService.getAll()); break;
      case "quickfix": setQuickFixes(await quickFixLibraryService.getAll()); break;
      case "visualization": setVisualizations(await visualizationLibraryService.getAll()); break;
      case "gratitude": setGratitudes(await gratitudeLibraryService.getAll()); break;
      case "short": setShorts(await shortsLibraryService.getAll()); break;
    }
  };

  const handleSaveContent = async () => {
    try {
      // Preserve image_url if editing item had it and form cleared it accidentally
      if (editingItem?.image_url && !formData.image_url) {
        formData.image_url = editingItem.image_url;
      }

      const dataToSave = {
        ...formData,
        ...(formData.image_url ? { image_url: formData.image_url } : {}),
        ...(editingItem ? { updated_at: new Date().toISOString() } : {})
      };

      if (editingItem && !dataToSave.image_url && editingItem.image_url) {
        dataToSave.image_url = editingItem.image_url;
      }

      if (editingItem) {
        await updateContentItem(contentTab, editingItem.id, dataToSave);
      } else {
        await createContentItem(contentTab, dataToSave);
      }
      await reloadForType(contentTab);

      setShowContentForm(false);
      setFormData({});
      setEditingItem(null);

      toast({
        title: "Saved",
        description: `${contentTab.charAt(0).toUpperCase() + contentTab.slice(1)} ${editingItem ? "updated" : "created"} successfully.`
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save item. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Delete this ${contentTab} item? This cannot be undone.`)) return;
    try {
      await deleteContentItem(contentTab, id);
      await reloadForType(contentTab);
      toast({ title: "Deleted", description: "Item removed." });
    } catch {
      toast({ title: "Error", description: "Failed to delete item.", variant: "destructive" });
    }
  };

  const listForType = (type: ContentType) => {
    switch (type) {
      case "meditation": return meditations;
      case "affirmation": return affirmations;
      case "quickfix": return quickFixes;
      case "visualization": return visualizations;
      case "gratitude": return gratitudes;
      case "short": return shorts;
    }
  };

  const TypeIcon = (type: ContentType) => {
    switch (type) {
      case "meditation": return Brain;
      case "gratitude": return Heart;
      case "visualization": return Eye;
      default: return Brain;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div>
            <CardTitle>Content Manager</CardTitle>
            <CardDescription>Create, edit, and delete content items. Categories come from your Subcategories tab.</CardDescription>
          </div>
          <Button onClick={() => handleAddContent(contentTab)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add {contentTab.charAt(0).toUpperCase() + contentTab.slice(1)}
          </Button>
        </CardHeader>
      </Card>

      <Tabs value={contentTab} onValueChange={(v) => setContentTab(v as ContentType)} className="space-y-4">
        <TabsList className="flex w-full overflow-x-auto gap-2 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur md:grid md:grid-cols-6">
          <TabsTrigger value="meditation">Meditation</TabsTrigger>
          <TabsTrigger value="affirmation">Affirmation</TabsTrigger>
          <TabsTrigger value="quickfix">Quick Fix</TabsTrigger>
          <TabsTrigger value="visualization">Visualization</TabsTrigger>
          <TabsTrigger value="gratitude">Gratitude</TabsTrigger>
          <TabsTrigger value="short">Shorts</TabsTrigger>
        </TabsList>

        <TabsContent value={contentTab}>
          {isLoading ? (
            <div className="grid gap-3">
              {[...Array(3)].map((_, i) => (
                <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3">
                {listForType(contentTab)?.map((item: any) => {
                  const Icon = TypeIcon(contentTab);
                  const title = contentTab === "gratitude" ? item.prompt : (item.title || item.message || "Untitled");
                  const sub = contentTab === "affirmation" ? item.content : (item.description || item.author || "");
                  return (
                    <Card key={item.id} className="border-2">
                      <CardContent className="p-4 flex justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4 text-brand-primary" />
                            <h4 className="font-semibold truncate">{title}</h4>
                          </div>
                          {sub && <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{sub}</p>}
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <Badge variant={item.is_active ? "default" : "secondary"}>{item.is_active ? "Active" : "Inactive"}</Badge>
                            {item.category && <Badge variant="outline">{item.category}</Badge>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => handleDelete(item.id)}>
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              {listForType(contentTab)?.length === 0 && (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No items yet. Click “Add {contentTab.charAt(0).toUpperCase() + contentTab.slice(1)}” to create your first one.
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={showContentForm} onOpenChange={setShowContentForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit" : "Add"} {contentTab.charAt(0).toUpperCase() + contentTab.slice(1)}</DialogTitle>
            <DialogDescription>Fill the details below then Save.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Cover image */}
            <MediaUploadInput
              mediaType="image"
              category={
                contentTab === "meditation" ? "meditations" :
                contentTab === "affirmation" ? "affirmations" :
                contentTab === "quickfix" ? "quick-fixes" :
                contentTab === "visualization" ? "visualizations" :
                contentTab === "short" ? "shorts" :
                "gratitude-prompts"
              }
              currentUrl={formData.image_url}
              onUploadComplete={(url) => setFormData({ ...formData, image_url: url })}
              onRemove={() => setFormData({ ...formData, image_url: null })}
              label="Cover Image"
              description="Upload an image for this content item"
            />
            {formData.image_url && (
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                <p className="text-xs text-muted-foreground truncate">{formData.image_url}</p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="image_url_manual">Or paste image URL</Label>
              <Input
                id="image_url_manual"
                value={formData.image_url || ""}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="https://images.unsplash.com/photo-..."
              />
            </div>

            {/* Media fields */}
            {contentTab === "meditation" && (
              <MediaUploadInput
                mediaType="audio"
                category="meditations"
                currentUrl={formData.audio_url}
                onUploadComplete={(url) => setFormData({ ...formData, audio_url: url })}
                onRemove={() => setFormData({ ...formData, audio_url: null })}
                label="Meditation Audio Track"
                description="Upload an audio file (MP3, WAV, M4A)"
              />
            )}
            {contentTab === "affirmation" && (
              <MediaUploadInput
                mediaType="audio"
                category="affirmations"
                currentUrl={formData.audio_url}
                onUploadComplete={(url) => setFormData({ ...formData, audio_url: url, has_audio: true })}
                onRemove={() => setFormData({ ...formData, audio_url: null, has_audio: false })}
                label="Guided Affirmation Audio"
                description="Upload audio (optional)"
              />
            )}
            {contentTab === "visualization" && (
              <MediaUploadInput
                mediaType="video"
                category="visualizations"
                currentUrl={formData.video_url}
                onUploadComplete={(url) => setFormData({ ...formData, video_url: url })}
                onRemove={() => setFormData({ ...formData, video_url: null })}
                label="Visualization Video"
                description="Upload a video guide (MP4, WebM)"
              />
            )}
            {contentTab === "quickfix" && (
              <>
                <MediaUploadInput
                  mediaType="audio"
                  category="quick-fixes"
                  currentUrl={formData.audio_url}
                  onUploadComplete={(url) => setFormData({ ...formData, audio_url: url })}
                  onRemove={() => setFormData({ ...formData, audio_url: null })}
                  label="Quick Fix Audio Guide"
                  description="Upload audio (optional)"
                />
                <MediaUploadInput
                  mediaType="video"
                  category="quick-fixes"
                  currentUrl={formData.video_url}
                  onUploadComplete={(url) => setFormData({ ...formData, video_url: url })}
                  onRemove={() => setFormData({ ...formData, video_url: null })}
                  label="Quick Fix Video Demonstration"
                  description="Upload video (optional)"
                />
              </>
            )}
            {contentTab === "short" && (
              <MediaUploadInput
                mediaType="video"
                category="shorts"
                currentUrl={formData.video_url}
                onUploadComplete={(url) => setFormData({ ...formData, video_url: url })}
                onRemove={() => setFormData({ ...formData, video_url: null })}
                label="Short Video (optional)"
                description="Upload a short video (MP4, WebM)"
              />
            )}

            {/* Main fields */}
            {contentTab !== "gratitude" && contentTab !== "short" && (
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter title..."
                />
              </div>
            )}
            {contentTab === "gratitude" && (
              <div className="space-y-2">
                <Label htmlFor="prompt">Prompt</Label>
                <Textarea
                  id="prompt"
                  value={formData.prompt || ""}
                  onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                  placeholder="Enter gratitude prompt..."
                  rows={3}
                />
              </div>
            )}
            {contentTab === "short" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="short_message">Message</Label>
                  <Textarea
                    id="short_message"
                    value={formData.message || ""}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Enter the short message..."
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="short_author">Author</Label>
                  <Input
                    id="short_author"
                    value={formData.author || ""}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    placeholder="e.g., TWL Wisdom"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="short_type">Type</Label>
                  <Select value={formData.type || "message"} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="message">Message</SelectItem>
                      <SelectItem value="affirmation">Affirmation</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="short_duration">Duration (optional)</Label>
                  <Input
                    id="short_duration"
                    value={formData.duration || ""}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="e.g., 30s, 1 min"
                  />
                </div>
              </>
            )}

            {(contentTab === "meditation" || contentTab === "quickfix" || contentTab === "visualization") && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="icon_name">Icon Name</Label>
                  <Input
                    id="icon_name"
                    value={formData.icon_name || ""}
                    onChange={(e) => setFormData({ ...formData, icon_name: e.target.value })}
                    placeholder="e.g., Smile, Heart (Lucide icons)"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="color_gradient">Color Gradient</Label>
                  <Input
                    id="color_gradient"
                    value={formData.color_gradient || ""}
                    onChange={(e) => setFormData({ ...formData, color_gradient: e.target.value })}
                    placeholder="e.g., from-blue-500 to-cyan-500"
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category || ""}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryNames.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="display_order">Display Order</Label>
              <Input
                id="display_order"
                type="number"
                value={formData.display_order || 0}
                onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowContentForm(false); setFormData({}); setEditingItem(null); }}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSaveContent}>
              <Save className="w-4 h-4 mr-2" />
              {editingItem ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
  