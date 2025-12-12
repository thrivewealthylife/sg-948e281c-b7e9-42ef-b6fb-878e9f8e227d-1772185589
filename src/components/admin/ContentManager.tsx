import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import {
  meditationLibraryService,
  gratitudeLibraryService,
  visualizationLibraryService,
  type MeditationItem,
  type GratitudeItem,
  type VisualizationItem,
} from "@/services/contentLibraryService";
import { contentAnalyticsService } from "@/services/contentAnalyticsService";
import { translationMemoryService } from "@/services/translationMemoryService";
import { contentRecommendationsService } from "@/services/contentRecommendationsService";
import { contentIntelligenceService } from "@/services/contentIntelligenceService";
import { smartContentSelector } from "@/services/smartContentSelector";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { MediaUploadInput } from "@/components/MediaUploadInput";
import { AudioPreview } from "@/components/admin/AudioPreview";
import {
  Brain,
  Heart,
  Eye,
  Plus,
  Save,
  Trash2,
  Upload,
  Languages,
  Volume2,
  CheckCircle2,
  AlertCircle,
  Edit,
  X,
  Sparkles,
  Check,
  Loader2,
  RefreshCw,
  Image as ImageIcon,
  Video as Video
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' }
] as const;

type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number]['code'];

interface TranslationFields {
  title: string;
  description: string;
  transcript: string;
  audio_url: string;
  image_url: string;
  background_video_url: string;
  animation_url: string;
  animation_type: "lottie" | "webp" | "gif" | "video" | null;
}

type ContentTranslations = {
  [K in SupportedLanguage]?: TranslationFields;
};

interface BulkTranslationResult {
  itemId: string;
  originalTitle: string;
  translations: {
    [lang: string]: {
      title: string;
      description: string;
      transcript: string;
    };
  };
}

export function ContentManager() {
  const { toast } = useToast();
  const { user } = useUniversalAuth();
  const [activeTab, setActiveTab] = useState<"meditation" | "affirmations" | "gratitude" | "visualization">("meditation");
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>("en");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Edit mode state
  const [editMode, setEditMode] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Content lists
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [affirmations, setAffirmations] = useState<any[]>([]);
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([]);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);

  // Form state for new/edit content
  const [newContentTranslations, setNewContentTranslations] = useState<ContentTranslations>({
    en: { 
      title: "", 
      description: "", 
      transcript: "", 
      audio_url: "", 
      image_url: "", 
      background_video_url: "",
      animation_url: "",
      animation_type: null
    }
  });
  const [newContentDuration, setNewContentDuration] = useState("");
  const [newContentCategory, setNewContentCategory] = useState("");

  // AI Auto-Tagging state
  const [isAutoTagging, setIsAutoTagging] = useState(false);
  const [autoTagProgress, setAutoTagProgress] = useState({ current: 0, total: 0, currentItem: '' });
  const [autoTagResults, setAutoTagResults] = useState<{
    success: number;
    failed: number;
    skipped: number;
  } | null>(null);

  // Recommendations state
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // Helper to get current filtered items based on active tab
  const getCurrentItems = () => {
    if (activeTab === "meditation") return meditations;
    if (activeTab === "affirmations") return affirmations;
    if (activeTab === "gratitude") return gratitudes;
    return visualizations;
  };

  // Load existing content
  useEffect(() => {
    loadContent();
  }, [activeTab]);

  const loadContent = async () => {
    setIsLoading(true);
    try {
      if (activeTab === "meditation") {
        const items = await meditationLibraryService.getAll();
        console.log('📚 Loaded meditations:', items);
        console.log('📚 First meditation audio_url:', items[0]?.audio_url);
        setMeditations(items);
      } else if (activeTab === "affirmations") {
        const { data } = await supabase.from("affirmation_library").select("*");
        console.log('📚 Loaded affirmations:', data);
        setAffirmations(data || []);
      } else if (activeTab === "gratitude") {
        const items = await gratitudeLibraryService.getAll();
        console.log('📚 Loaded gratitudes:', items);
        console.log('📚 First gratitude audio_url:', items[0]?.audio_url);
        setGratitudes(items);
      } else if (activeTab === "visualization") {
        const items = await visualizationLibraryService.getAll();
        console.log('📚 Loaded visualizations:', items);
        console.log('📚 First visualization audio_url:', items[0]?.audio_url);
        setVisualizations(items);
      }
    } catch (error) {
      console.error("Error loading content:", error);
      toast({
        title: "Error",
        description: "Failed to load content",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateTranslationField = (
    lang: SupportedLanguage,
    field: keyof TranslationFields,
    value: string
  ) => {
    setNewContentTranslations(prev => ({
      ...prev,
      [lang]: {
        ...prev[lang],
        [field]: value
      }
    }));
  };

  const getTranslationStatus = (translations: ContentTranslations): {
    completed: number;
    total: number;
    languages: { code: string; complete: boolean }[];
  } => {
    const languages = SUPPORTED_LANGUAGES.map(lang => {
      const trans = translations[lang.code];
      const hasTitle = trans?.title && trans.title.trim().length > 0;
      const hasDescription = trans?.description && trans.description.trim().length > 0;
      const hasContent = trans?.transcript && trans.transcript.trim().length > 0;
      return {
        code: lang.code,
        complete: !!(hasTitle && hasDescription && hasContent)
      };
    });

    const completed = languages.filter(l => l.complete).length;
    return { completed, total: SUPPORTED_LANGUAGES.length, languages };
  };

  const handleEditItem = (item: MeditationItem | GratitudeItem | VisualizationItem) => {
    setEditMode(true);
    setEditingItemId(item.id);
    
    const getTitle = (itm: any) => itm.title || itm.prompt || "";
    const getDescription = (itm: any) => itm.description || "";
    
    let translations: ContentTranslations = {
      en: {
        title: getTitle(item),
        description: getDescription(item),
        transcript: (item as any).transcript || "",
        audio_url: item.audio_url || "",
        image_url: item.image_url || "",
        background_video_url: (item as any).background_video_url || "",
        animation_url: (item as any).animation_url || "",
        animation_type: (item as any).animation_type || null
      }
    };

    if ((item as any).translations) {
      try {
        const storedTranslations = typeof (item as any).translations === 'string' 
          ? JSON.parse((item as any).translations) 
          : (item as any).translations;
        translations = { ...translations, ...storedTranslations };
      } catch (e) {
        console.error("Error parsing translations:", e);
      }
    }

    console.log('📝 Editing item - loaded audio_url:', item.audio_url);
    console.log('📝 Editing item - loaded background_video_url:', (item as any).background_video_url);
    console.log('📝 Full translations state:', translations);

    setNewContentTranslations(translations);
    setNewContentDuration((item as any).duration || "");
    setNewContentCategory(item.category || "");
    setSelectedLanguage("en");
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setEditingItemId(null);
    setNewContentTranslations({
      en: { 
        title: "", 
        description: "", 
        transcript: "", 
        audio_url: "", 
        image_url: "", 
        background_video_url: "",
        animation_url: "",
        animation_type: null
      }
    });
    setNewContentDuration("");
    setNewContentCategory("");
    setSelectedLanguage("en");
  };

  const handleCreateOrUpdateMeditation = async () => {
    const enTranslation = newContentTranslations.en;
    if (!enTranslation?.title || !enTranslation?.description) {
      toast({
        title: "Missing required fields",
        description: "English title and description are required",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsSaving(true);

      // CRITICAL: Log the exact audio_url we're about to save
      console.log('=== SAVING MEDITATION ===');
      console.log('Audio URL from state:', enTranslation.audio_url);
      console.log('Image URL from state:', enTranslation.image_url);
      console.log('Full translation state:', newContentTranslations);

      // CRITICAL: Ensure audio_url and image_url are properly included in the payload
      const contentData = {
        title: enTranslation.title,
        description: enTranslation.description,
        transcript: enTranslation.transcript || "",
        audio_url: enTranslation.audio_url || "",
        image_url: enTranslation.image_url || "",
        background_video_url: enTranslation.background_video_url || "", // ADDED
        animation_url: enTranslation.animation_url || "", // ADDED
        animation_type: enTranslation.animation_type || null, // ADDED
        duration: newContentDuration,
        category: newContentCategory,
        translations: JSON.stringify({
          fr: newContentTranslations.fr || {}
        }),
        has_audio: !!(enTranslation.audio_url)
      } as any;

      console.log('Content data being saved:', contentData);
      console.log('=== ABOUT TO SAVE - Audio URL:', contentData.audio_url);

      if (editMode && editingItemId) {
        const updated = await meditationLibraryService.update(editingItemId, contentData);
        console.log('Update result:', updated);
        console.log('=== SAVED TO DB - Audio URL in response:', updated.audio_url);
        
        // DIAGNOSTIC: Verify the audio_url is actually in the database
        const verifyItem = await meditationLibraryService.getById(editingItemId);
        console.log('=== VERIFICATION FETCH - Audio URL from database:', verifyItem.audio_url);
        
        toast({
          title: "Meditation updated",
          description: `"${enTranslation.title}" has been updated`
        });
      } else {
        const newItem = await meditationLibraryService.create(contentData);
        toast({
          title: "Meditation created",
          description: `"${enTranslation.title}" has been added to the library`
        });
        
        await contentAnalyticsService.trackEvent({
          content_id: newItem.id,
          content_type: 'meditation',
          event_type: 'view',
          language: 'en'
        });

        for (const [lang, trans] of Object.entries(newContentTranslations)) {
          if (lang !== 'en' && trans?.title && trans?.description) {
            await translationMemoryService.addTranslation(
              enTranslation.title,
              'en',
              trans.title,
              lang as any,
              'meditation'
            );
            if (trans.transcript && enTranslation.transcript) {
              await translationMemoryService.addTranslation(
                enTranslation.transcript,
                'en',
                trans.transcript,
                lang as any,
                'meditation'
              );
            }
          }
        }

        await contentRecommendationsService.generateRecommendations(
          newItem.id,
          'meditation',
          {
            title: enTranslation.title,
            description: enTranslation.description,
            transcript: enTranslation.transcript,
            category: newContentCategory
          }
        );
      }

      handleCancelEdit();
      loadContent();
    } catch (error) {
      console.error("Error saving meditation:", error);
      toast({
        title: "Error",
        description: editMode ? "Failed to update meditation" : "Failed to create meditation",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateOrUpdateGratitude = async () => {
    const enTranslation = newContentTranslations.en;
    if (!enTranslation?.title || !enTranslation?.description) {
      toast({
        title: "Missing required fields",
        description: "English prompt and description are required",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsSaving(true);

      // FIXED: Ensure audio_url and image_url are properly included in the payload
      const contentData = {
        prompt: enTranslation.title,
        description: enTranslation.description,
        transcript: enTranslation.transcript || "",
        audio_url: enTranslation.audio_url || "",
        image_url: enTranslation.image_url || "",
        background_video_url: enTranslation.background_video_url || "", // ADDED
        animation_url: enTranslation.animation_url || "", // ADDED
        animation_type: enTranslation.animation_type || null, // ADDED
        category: newContentCategory,
        translations: JSON.stringify({
          fr: newContentTranslations.fr || {}
        }),
        has_audio: !!(enTranslation.audio_url)
      } as any;

      if (editMode && editingItemId) {
        await gratitudeLibraryService.update(editingItemId, contentData);
        toast({
          title: "Gratitude prompt updated",
          description: `"${enTranslation.title}" has been updated`
        });
      } else {
        const newItem = await gratitudeLibraryService.create(contentData);
        toast({
          title: "Gratitude prompt created",
          description: `"${enTranslation.title}" has been added to the library`
        });
        
        await contentAnalyticsService.trackEvent({
          content_id: newItem.id,
          content_type: 'gratitude',
          event_type: 'view',
          language: 'en'
        });

        for (const [lang, trans] of Object.entries(newContentTranslations)) {
          if (lang !== 'en' && trans?.title && trans?.description) {
            await translationMemoryService.addTranslation(
              enTranslation.title,
              'en',
              trans.title,
              lang as any,
              'gratitude'
            );
          }
        }

        await contentRecommendationsService.generateRecommendations(
          newItem.id,
          'gratitude',
          {
            title: enTranslation.title,
            description: enTranslation.description,
            category: newContentCategory
          }
        );
      }

      handleCancelEdit();
      loadContent();
    } catch (error) {
      console.error("Error saving gratitude prompt:", error);
      toast({
        title: "Error",
        description: editMode ? "Failed to update gratitude prompt" : "Failed to create gratitude prompt",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateOrUpdateVisualization = async () => {
    const enTranslation = newContentTranslations.en;
    if (!enTranslation?.title || !enTranslation?.description) {
      toast({
        title: "Missing required fields",
        description: "English title and description are required",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsSaving(true);

      // FIXED: Ensure audio_url and image_url are properly included in the payload
      const contentData = {
        title: enTranslation.title,
        description: enTranslation.description,
        transcript: enTranslation.transcript || "",
        audio_url: enTranslation.audio_url || "",
        image_url: enTranslation.image_url || "",
        background_video_url: enTranslation.background_video_url || "", // ADDED
        animation_url: enTranslation.animation_url || "", // ADDED
        animation_type: enTranslation.animation_type || null, // ADDED
        duration: newContentDuration,
        category: newContentCategory,
        translations: JSON.stringify({
          fr: newContentTranslations.fr || {}
        })
      } as any;

      if (editMode && editingItemId) {
        await visualizationLibraryService.update(editingItemId, contentData);
        toast({
          title: "Visualization updated",
          description: `"${enTranslation.title}" has been updated`
        });
      } else {
        const newItem = await visualizationLibraryService.create(contentData);
        toast({
          title: "Visualization created",
          description: `"${enTranslation.title}" has been added to the library`
        });
        
        await contentAnalyticsService.trackEvent({
          content_id: newItem.id,
          content_type: 'visualization',
          event_type: 'view',
          language: 'en'
        });

        for (const [lang, trans] of Object.entries(newContentTranslations)) {
          if (lang !== 'en' && trans?.title && trans?.description) {
            await translationMemoryService.addTranslation(
              enTranslation.title,
              'en',
              trans.title,
              lang as any,
              'visualization'
            );
            if (trans.transcript && enTranslation.transcript) {
              await translationMemoryService.addTranslation(
                enTranslation.transcript,
                'en',
                trans.transcript,
                lang as any,
                'visualization'
              );
            }
          }
        }

        await contentRecommendationsService.generateRecommendations(
          newItem.id,
          'visualization',
          {
            title: enTranslation.title,
            description: enTranslation.description,
            transcript: enTranslation.transcript,
            category: newContentCategory
          }
        );
      }

      handleCancelEdit();
      loadContent();
    } catch (error) {
      console.error("Error saving visualization:", error);
      toast({
        title: "Error",
        description: editMode ? "Failed to update visualization" : "Failed to create visualization",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;

    try {
      if (activeTab === "meditation") {
        await meditationLibraryService.delete(itemId);
      } else if (activeTab === "gratitude") {
        await gratitudeLibraryService.delete(itemId);
      } else if (activeTab === "visualization") {
        await visualizationLibraryService.delete(itemId);
      }

      toast({
        title: "Item deleted",
        description: "Content has been removed from the library"
      });
      
      loadContent();
    } catch (error) {
      console.error("Error deleting item:", error);
      toast({
        title: "Error",
        description: "Failed to delete item",
        variant: "destructive"
      });
    }
  };

  const generateRecommendations = async () => {
    const enTranslation = newContentTranslations.en;
    if (!enTranslation?.title || !enTranslation?.description) return;

    setLoadingRecommendations(true);
    try {
      const tags = await contentRecommendationsService.generateTags(
        enTranslation.title,
        enTranslation.description,
        enTranslation.transcript
      );

      let suggestedCategory = null;
      if (!newContentCategory) {
        suggestedCategory = await contentRecommendationsService.suggestCategory(
          enTranslation.title,
          enTranslation.description
        );
      }

      const related = editingItemId
        ? await contentRecommendationsService.findRelatedContent(
            editingItemId,
            activeTab as any,
            enTranslation.title,
            enTranslation.description,
            3
          )
        : [];

      setRecommendations([
        ...(tags.length > 0 ? [{ type: 'tags', data: tags }] : []),
        ...(suggestedCategory ? [{ type: 'category', data: suggestedCategory }] : []),
        ...(related.length > 0 ? [{ type: 'related', data: related }] : [])
      ]);
      setShowRecommendations(true);
    } catch (error) {
      console.error("Error generating recommendations:", error);
      toast({
        title: "Recommendations failed",
        description: "Could not generate AI recommendations",
        variant: "destructive"
      });
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // AI Auto-Tag handler
  const handleBulkAutoTag = async (forceReanalyze: boolean = false) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to use AI features",
        variant: "destructive"
      });
      return;
    }
    
    const currentItems = getCurrentItems();
    const confirmed = window.confirm(
      `Auto-tag ${currentItems.length} ${activeTab}s?\n\n` +
      `${forceReanalyze ? 'This will RE-ANALYZE ALL items (slower)' : 'This will skip items with existing metadata'}\n\n` +
      `Using: Keyword analysis (fast) with AI fallback (slower for low confidence)`
    );
    
    if (!confirmed) return;
    
    try {
      setIsAutoTagging(true);
      setAutoTagProgress({ current: 0, total: currentItems.length, currentItem: '' });
      setAutoTagResults(null);
      
      const results = await contentIntelligenceService.bulkAutoTag(
        currentItems as MeditationItem[],
        {
          forceReanalyze,
          useAI: false,
          onProgress: (current: number, total: number, currentItem: string) => {
            setAutoTagProgress({ current, total, currentItem });
          }
        }
      );
      
      setAutoTagResults(results);
      
      await loadContent();
      
      toast({
        title: "Auto-Tagging Complete!",
        description: `✅ ${results.success} tagged, ⏭️ ${results.skipped} skipped, ❌ ${results.failed} failed`,
      });
    } catch (error) {
      console.error('Bulk auto-tag error:', error);
      toast({
        title: "Auto-Tagging Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setIsAutoTagging(false);
    }
  };

  // Content Quality Check handler
  const handleCheckContentQuality = () => {
    const currentItems = getCurrentItems();
    const qualityReport = currentItems.map((item: any) => {
      const meditationItem = item as MeditationItem;
      const metadataQuality = contentIntelligenceService.getMetadataQuality(meditationItem);
      const contentQuality = smartContentSelector.getContentQuality(meditationItem, 'en');
      
      return {
        title: meditationItem.title || item.prompt,
        metadataScore: metadataQuality.score,
        contentScore: contentQuality.score,
        overallScore: Math.round((metadataQuality.score + contentQuality.score) / 2),
        issues: [...metadataQuality.issues, ...contentQuality.issues]
      };
    });
    
    qualityReport.sort((a: any, b: any) => a.overallScore - b.overallScore);
    
    const worstItems = qualityReport.slice(0, 10);
    const averageScore = Math.round(
      qualityReport.reduce((sum: number, item: any) => sum + item.overallScore, 0) / qualityReport.length
    );
    
    const reportText = `
📊 CONTENT QUALITY REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Average Score: ${averageScore}/100

Top 10 Items Needing Attention:
${worstItems.map((item: any, i: number) => `
${i + 1}. ${item.title}
   Score: ${item.overallScore}/100
   Issues: ${item.issues.join(', ') || 'None'}
`).join('')}

💡 Recommendation: Run Auto-Tag on items with low scores
  `.trim();
    
    console.log(reportText);
    
    toast({
      title: `Average Quality: ${averageScore}/100`,
      description: `${worstItems.length} items need attention. Check console for full report.`,
    });
  };

  const status = getTranslationStatus(newContentTranslations);

  return (
    <div className="space-y-6">
      {/* REMOVED: Bulk Translation Dialog - not needed for manual translation workflow */}
      {/* REMOVED: Review Translations Dialog - not needed for manual translation workflow */}

      {/* AI Intelligence Panel */}
      {activeTab === "meditation" && (
        <Card className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20 border-purple-200 dark:border-purple-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-600" />
              AI Content Intelligence
            </CardTitle>
            <CardDescription>
              Auto-generate metadata and optimize content for smart recommendations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => handleBulkAutoTag(false)}
                disabled={isAutoTagging}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {isAutoTagging ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Auto-Tagging... {autoTagProgress.current}/{autoTagProgress.total}
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Auto-Tag All ({getCurrentItems().length} items)
                  </>
                )}
              </Button>
              
              <Button
                onClick={() => handleBulkAutoTag(true)}
                disabled={isAutoTagging}
                variant="outline"
              >
                {isAutoTagging ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Re-analyzing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Force Re-analyze
                  </>
                )}
              </Button>
              
              <Button
                onClick={handleCheckContentQuality}
                variant="outline"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Check Content Quality
              </Button>
            </div>
            
            {isAutoTagging && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Processing: {autoTagProgress.currentItem}
                  </span>
                  <span className="font-medium">
                    {Math.round((autoTagProgress.current / autoTagProgress.total) * 100)}%
                  </span>
                </div>
                <Progress 
                  value={(autoTagProgress.current / autoTagProgress.total) * 100} 
                  className="h-2"
                />
              </div>
            )}
            
            {autoTagResults && (
              <Alert className={autoTagResults.failed === 0 ? "border-green-200 bg-green-50 dark:bg-green-950/20" : "border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20"}>
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle>Auto-Tagging Complete</AlertTitle>
                <AlertDescription className="space-y-1">
                  <div className="flex justify-between">
                    <span>✅ Success: {autoTagResults.success}</span>
                    <span>⏭️ Skipped: {autoTagResults.skipped}</span>
                    <span>❌ Failed: {autoTagResults.failed}</span>
                  </div>
                  {autoTagResults.failed > 0 && (
                    <p className="text-xs mt-2">
                      Check console for details on failed items
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Main Content Card - Rest of existing ContentManager UI goes here */}
      <Card className="border-2 border-brand-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                {editMode ? "Edit Content" : "Multilingual Content Manager"}
              </CardTitle>
              <CardDescription>
                {editMode 
                  ? "Update existing content and translations"
                  : "Create and manage content with translations for all supported languages"
                }
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {editMode && (
                <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
                  <X className="w-4 h-4 mr-1" />
                  Cancel Edit
                </Button>
              )}
              <Badge variant="secondary" className="gap-1">
                <Languages className="w-3 h-3" />
                {status.completed}/{status.total} languages
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="meditation" className="gap-2">
                <Brain className="w-4 h-4" />
                Meditation
              </TabsTrigger>
              <TabsTrigger value="affirmations" className="gap-2">
                <Sparkles className="w-4 h-4" />
                Affirmations
              </TabsTrigger>
              <TabsTrigger value="gratitude" className="gap-2">
                <Heart className="w-4 h-4" />
                Gratitude
              </TabsTrigger>
              <TabsTrigger value="visualization" className="gap-2">
                <Eye className="w-4 h-4" />
                Visualization
              </TabsTrigger>
            </TabsList>

            <TabsContent value="meditation" className="space-y-6 mt-6">
              {/* Language Selection */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Translation Language</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {SUPPORTED_LANGUAGES.map(lang => {
                    const isComplete = status.languages.find(l => l.code === lang.code)?.complete;
                    return (
                      <Button
                        key={lang.code}
                        variant={selectedLanguage === lang.code ? "default" : "outline"}
                        className="justify-start gap-2 h-auto py-3"
                        onClick={() => setSelectedLanguage(lang.code)}
                      >
                        <span className="text-xl">{lang.flag}</span>
                        <div className="flex flex-col items-start">
                          <span className="text-sm font-medium">{lang.name}</span>
                          {isComplete ? (
                            <CheckCircle2 className="w-3 h-3 text-green-600" />
                          ) : (
                            <AlertCircle className="w-3 h-3 text-orange-400" />
                          )}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>

              <Separator />

              {/* Translation Fields for Selected Language */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <span className="text-2xl">
                      {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.flag}
                    </span>
                    {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} Translation
                  </h3>
                  {selectedLanguage === 'en' && (
                    <Badge variant="secondary">Primary Language</Badge>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`title-${selectedLanguage}`}>
                      Title {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                      id={`title-${selectedLanguage}`}
                      placeholder={`Meditation title in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.title || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'title', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`description-${selectedLanguage}`}>
                      Description {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Textarea
                      id={`description-${selectedLanguage}`}
                      placeholder={`Brief description in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.description || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'description', e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`transcript-${selectedLanguage}`}>
                      Full Transcript / Script
                    </Label>
                    <Textarea
                      id={`transcript-${selectedLanguage}`}
                      placeholder={`Complete meditation script in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}...`}
                      value={newContentTranslations[selectedLanguage]?.transcript || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'transcript', e.target.value)}
                      rows={8}
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      This will be used for AI-generated TTS if no audio file is uploaded
                    </p>
                  </div>

                  {/* Audio Preview */}
                  {newContentTranslations[selectedLanguage]?.transcript && (
                    <AudioPreview
                      text={newContentTranslations[selectedLanguage]?.transcript || ""}
                      language={selectedLanguage}
                      contentType="meditation"
                    />
                  )}

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4" />
                      Audio File (Optional)
                    </Label>
                    <MediaUploadInput
                      mediaType="audio"
                      category="meditations"
                      currentUrl={newContentTranslations[selectedLanguage]?.audio_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'audio_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'audio_url', "")}
                      description={`Upload pre-recorded ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} audio (MP3/M4A)`}
                    />
                    {!newContentTranslations[selectedLanguage]?.audio_url && 
                     newContentTranslations[selectedLanguage]?.transcript && (
                      <p className="text-xs text-blue-600 dark:text-blue-400">
                        ✨ AI TTS will generate audio from transcript automatically
                      </p>
                    )}
                    {/* DIAGNOSTIC: Show current audio_url state */}
                    {newContentTranslations[selectedLanguage]?.audio_url && (
                      <div className="mt-2 p-2 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded text-xs">
                        <p className="font-mono text-green-700 dark:text-green-400 break-all">
                          ✓ Audio URL in state: {newContentTranslations[selectedLanguage]?.audio_url}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* ADDED: Cover Image Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Cover Image
                    </Label>
                    <MediaUploadInput
                      mediaType="image"
                      category="meditations"
                      currentUrl={newContentTranslations[selectedLanguage]?.image_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'image_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'image_url', "")}
                      description="Upload cover image for this meditation (1200x800+ recommended)"
                    />
                    <p className="text-xs text-muted-foreground">
                      This image will be displayed in the immersive player and content library
                    </p>
                  </div>

                  {/* ADDED: Animated Background Video Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Video className="w-4 h-4" />
                      Animated Background (Optional)
                    </Label>
                    
                    {/* Animation Type Selector */}
                    <div className="grid grid-cols-4 gap-2 mb-3">
                      <Button
                        type="button"
                        variant={newContentTranslations[selectedLanguage]?.animation_type === "lottie" ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateTranslationField(selectedLanguage, 'animation_type', "lottie")}
                        className="text-xs"
                      >
                        🎨 Lottie
                        <span className="block text-[10px] opacity-70">10-50KB</span>
                      </Button>
                      <Button
                        type="button"
                        variant={newContentTranslations[selectedLanguage]?.animation_type === "webp" ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateTranslationField(selectedLanguage, 'animation_type', "webp")}
                        className="text-xs"
                      >
                        🖼️ WebP
                        <span className="block text-[10px] opacity-70">100-500KB</span>
                      </Button>
                      <Button
                        type="button"
                        variant={newContentTranslations[selectedLanguage]?.animation_type === "gif" ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateTranslationField(selectedLanguage, 'animation_type', "gif")}
                        className="text-xs"
                      >
                        🎞️ GIF
                        <span className="block text-[10px] opacity-70">200KB-2MB</span>
                      </Button>
                      <Button
                        type="button"
                        variant={newContentTranslations[selectedLanguage]?.animation_type === "video" ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateTranslationField(selectedLanguage, 'animation_type', "video")}
                        className="text-xs"
                      >
                        🎬 Video
                        <span className="block text-[10px] opacity-70">5-50MB</span>
                      </Button>
                    </div>

                    {/* Upload based on selected type */}
                    {newContentTranslations[selectedLanguage]?.animation_type === "lottie" && (
                      <div className="space-y-2">
                        <Input
                          placeholder="Paste Lottie JSON URL or upload .json file"
                          value={newContentTranslations[selectedLanguage]?.animation_url || ""}
                          onChange={(e) => updateTranslationField(selectedLanguage, 'animation_url', e.target.value)}
                        />
                        <p className="text-xs text-blue-600 dark:text-blue-400">
                          💡 Best option! Lottie animations are tiny (10-50KB) and super smooth. Get free animations from <a href="https://lottiefiles.com" target="_blank" className="underline">LottieFiles.com</a>
                        </p>
                      </div>
                    )}

                    {newContentTranslations[selectedLanguage]?.animation_type === "webp" && (
                      <div className="space-y-2">
                        <MediaUploadInput
                          mediaType="image"
                          category="meditations"
                          currentUrl={newContentTranslations[selectedLanguage]?.animation_url}
                          onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'animation_url', url)}
                          onRemove={() => updateTranslationField(selectedLanguage, 'animation_url', "")}
                          description="Upload animated WebP file (recommended: 100-500KB, better than GIF)"
                        />
                        <p className="text-xs text-green-600 dark:text-green-400">
                          ✅ Good balance! WebP animations are smaller than GIF with better quality. Convert GIFs at <a href="https://ezgif.com/gif-to-webp" target="_blank" className="underline">ezgif.com</a>
                        </p>
                      </div>
                    )}

                    {newContentTranslations[selectedLanguage]?.animation_type === "gif" && (
                      <div className="space-y-2">
                        <MediaUploadInput
                          mediaType="image"
                          category="meditations"
                          currentUrl={newContentTranslations[selectedLanguage]?.animation_url}
                          onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'animation_url', url)}
                          onRemove={() => updateTranslationField(selectedLanguage, 'animation_url', "")}
                          description="Upload GIF file (keep under 2MB for best performance)"
                        />
                        <p className="text-xs text-yellow-600 dark:text-yellow-400">
                          ⚠️ GIFs work but are larger. Consider using WebP instead for better compression.
                        </p>
                      </div>
                    )}

                    {newContentTranslations[selectedLanguage]?.animation_type === "video" && (
                      <div className="space-y-2">
                        <MediaUploadInput
                          mediaType="video"
                          category="meditations"
                          currentUrl={newContentTranslations[selectedLanguage]?.animation_url}
                          onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'animation_url', url)}
                          onRemove={() => updateTranslationField(selectedLanguage, 'animation_url', "")}
                          description="Upload video (MP4/WebM). Note: Videos are large (5-50MB). Consider Lottie or WebP for better performance."
                        />
                        <p className="text-xs text-orange-600 dark:text-orange-400">
                          📦 Videos are heavy! Use only for premium content. Optimize videos to &lt;10MB with <a href="https://handbrake.fr" target="_blank" className="underline">HandBrake</a>
                        </p>
                      </div>
                    )}

                    {!newContentTranslations[selectedLanguage]?.animation_type && (
                      <div className="p-4 border-2 border-dashed rounded-lg bg-muted/30 text-center">
                        <p className="text-sm text-muted-foreground">
                          Select an animation type above to get started, or leave empty for CSS-animated gradient background (zero file size!)
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* AI Recommendations Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-purple-600" />
                      AI Content Intelligence
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Get smart suggestions for tags, categories, and related content
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={generateRecommendations}
                    disabled={loadingRecommendations || !newContentTranslations.en?.title}
                    className="gap-2"
                  >
                    {loadingRecommendations ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Generate Recommendations
                      </>
                    )}
                  </Button>
                </div>

                {showRecommendations && recommendations.length > 0 && (
                  <div className="space-y-3">
                    {recommendations.map((rec, idx) => (
                      <Card key={idx} className="bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800">
                        <CardContent className="p-4">
                          {rec.type === 'tags' && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-300">
                                <Sparkles className="w-4 h-4" />
                                Suggested Tags
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {rec.data.map((tag: any) => (
                                  <Badge key={tag.tag} variant="secondary" className="gap-1">
                                    {tag.tag}
                                    <span className="text-xs opacity-70">({Math.round(tag.confidence * 100)}%)</span>
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {rec.type === 'category' && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-300">
                                <Sparkles className="w-4 h-4" />
                                Suggested Category
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="default" className="text-sm">{rec.data}</Badge>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setNewContentCategory(rec.data)}
                                >
                                  <Check className="w-4 h-4 mr-1" />
                                  Apply
                                </Button>
                              </div>
                            </div>
                          )}

                          {rec.type === 'related' && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-300">
                                <Sparkles className="w-4 h-4" />
                                Related Content
                              </div>
                              <div className="space-y-2">
                                {rec.data.map((item: any) => (
                                  <div key={item.content_id} className="flex items-center justify-between text-sm p-2 bg-white dark:bg-gray-900 rounded">
                                    <span className="font-medium">{item.title}</span>
                                    <Badge variant="outline" className="text-xs">
                                      {Math.round(item.similarity_score * 100)}% match
                                    </Badge>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Metadata (Language-Independent) */}
              {selectedLanguage === 'en' && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Metadata</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="duration">Duration</Label>
                        <Input
                          id="duration"
                          placeholder="10 minutes"
                          value={newContentDuration}
                          onChange={(e) => setNewContentDuration(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Input
                          id="category"
                          placeholder="Stress Relief, Sleep, Focus..."
                          value={newContentCategory}
                          onChange={(e) => setNewContentCategory(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <Separator />

              {/* Action Buttons */}
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Translation Progress</p>
                  <div className="flex gap-2">
                    {status.languages.map(lang => (
                      <div key={lang.code} className="flex items-center gap-1">
                        {lang.complete ? (
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-orange-400" />
                        )}
                        <span className="text-xs uppercase">{lang.code}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={handleCreateOrUpdateMeditation}
                  disabled={isSaving || !newContentTranslations.en?.title}
                  size="lg"
                  className="gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      {editMode ? "Updating..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      {editMode ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {editMode ? "Update Meditation" : "Create Meditation"}
                    </>
                  )}
                </Button>
              </div>

              {selectedLanguage !== 'en' && !newContentTranslations.en?.title && (
                <div className="p-4 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                  <p className="text-sm text-orange-800 dark:text-orange-200">
                    ⚠️ Please complete the English (primary) translation first before adding other languages
                  </p>
                </div>
              )}

              <Separator />

              {/* Existing Content List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Existing Meditations</h3>
                  {/* REMOVED: Bulk translate button - using manual translation workflow */}
                </div>

                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading content...
                  </div>
                ) : meditations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No meditations yet. Create your first one above!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {meditations.map((meditation) => (
                      <Card key={meditation.id} className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex-1 space-y-1">
                            <h4 className="font-semibold">{meditation.title}</h4>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {meditation.description}
                            </p>
                            <div className="flex gap-2">
                              {meditation.duration && (
                                <Badge variant="secondary" className="text-xs">
                                  {meditation.duration}
                                </Badge>
                              )}
                              {meditation.category && (
                                <Badge variant="outline" className="text-xs">
                                  {meditation.category}
                                </Badge>
                              )}
                              {meditation.translations && (
                                <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100">
                                  <Languages className="w-3 h-3 mr-1" />
                                  Translated
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditItem(meditation)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteItem(meditation.id)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="affirmations" className="space-y-6 mt-6">
              {/* Language Selection */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Translation Language</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {SUPPORTED_LANGUAGES.map(lang => {
                    const isComplete = status.languages.find(l => l.code === lang.code)?.complete;
                    return (
                      <Button
                        key={lang.code}
                        variant={selectedLanguage === lang.code ? "default" : "outline"}
                        className="justify-start gap-2 h-auto py-3"
                        onClick={() => setSelectedLanguage(lang.code)}
                      >
                        <span className="text-xl">{lang.flag}</span>
                        <div className="flex flex-col items-start">
                          <span className="text-sm font-medium">{lang.name}</span>
                          {isComplete ? (
                            <CheckCircle2 className="w-3 h-3 text-green-600" />
                          ) : (
                            <AlertCircle className="w-3 h-3 text-orange-400" />
                          )}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>

              <Separator />

              {/* Translation Fields */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <span className="text-2xl">
                      {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.flag}
                    </span>
                    {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} Translation
                  </h3>
                  {selectedLanguage === 'en' && (
                    <Badge variant="secondary">Primary Language</Badge>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`title-${selectedLanguage}`}>
                      Title {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                      id={`title-${selectedLanguage}`}
                      placeholder={`Affirmation title in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.title || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'title', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`description-${selectedLanguage}`}>
                      Description {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Textarea
                      id={`description-${selectedLanguage}`}
                      placeholder={`Brief description in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.description || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'description', e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`transcript-${selectedLanguage}`}>
                      Full Script / Text
                    </Label>
                    <Textarea
                      id={`transcript-${selectedLanguage}`}
                      placeholder={`Complete affirmation text in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}...`}
                      value={newContentTranslations[selectedLanguage]?.transcript || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'transcript', e.target.value)}
                      rows={8}
                      className="font-mono text-sm"
                    />
                  </div>

                  {/* Audio Preview */}
                  {newContentTranslations[selectedLanguage]?.transcript && (
                    <AudioPreview
                      text={newContentTranslations[selectedLanguage]?.transcript || ""}
                      language={selectedLanguage}
                      contentType="affirmation"
                    />
                  )}

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4" />
                      Audio File (Optional)
                    </Label>
                    <MediaUploadInput
                      mediaType="audio"
                      category="affirmations"
                      currentUrl={newContentTranslations[selectedLanguage]?.audio_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'audio_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'audio_url', "")}
                      description={`Upload pre-recorded ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} audio (MP3/M4A)`}
                    />
                  </div>

                  {/* ADDED: Cover Image Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Cover Image
                    </Label>
                    <MediaUploadInput
                      mediaType="image"
                      category="affirmations"
                      currentUrl={newContentTranslations[selectedLanguage]?.image_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'image_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'image_url', "")}
                      description="Upload cover image for this affirmation (1200x800+ recommended)"
                    />
                    <p className="text-xs text-muted-foreground">
                      This image will be displayed in the immersive player and content library
                    </p>
                  </div>

                  {/* ADDED: Animated Background Video Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Video className="w-4 h-4" />
                      Animated Background (Optional)
                    </Label>
                    <MediaUploadInput
                      mediaType="video"
                      category="affirmations"
                      currentUrl={newContentTranslations[selectedLanguage]?.background_video_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'background_video_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'background_video_url', "")}
                      description="Upload animated background video (MP4/WebM). Creates an immersive animated experience."
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Metadata */}
              {selectedLanguage === 'en' && (
                <>
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Metadata</h3>
                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Input
                        id="category"
                        placeholder="Self-Love, Success, Health..."
                        value={newContentCategory}
                        onChange={(e) => setNewContentCategory(e.target.value)}
                      />
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {/* Action Button */}
              <div className="flex justify-end">
                <Button
                  onClick={async () => {
                    const enTranslation = newContentTranslations.en;
                    if (!enTranslation?.title || (!enTranslation?.transcript && !enTranslation?.description)) {
                      toast({
                        title: "Missing required fields",
                        description: "English title and text (script) are required",
                        variant: "destructive"
                      });
                      return;
                    }
                    try {
                      setIsSaving(true);
                      
                      // Affirmation library uses 'content' instead of description/transcript
                      const contentData = {
                        title: enTranslation.title,
                        content: enTranslation.transcript || enTranslation.description,
                        audio_url: enTranslation.audio_url || "",
                        image_url: enTranslation.image_url || "",
                        background_video_url: enTranslation.background_video_url || "",
                        animation_url: enTranslation.animation_url || "", // ADDED
                        animation_type: enTranslation.animation_type || null, // ADDED
                        category: newContentCategory,
                        // Store description in metadata since there's no column for it
                        metadata: { 
                          description: enTranslation.description 
                        },
                      };
                      
                      // Check if we need to add translations to metadata
                      if (newContentTranslations.fr) {
                         (contentData as any).metadata.translations = {
                           fr: newContentTranslations.fr
                         };
                      }
                      
                      if (editMode && editingItemId) {
                        await supabase.from("affirmation_library").update(contentData).eq("id", editingItemId);
                        toast({ title: "Affirmation updated" });
                      } else {
                        await supabase.from("affirmation_library").insert(contentData);
                        toast({ title: "Affirmation created" });
                      }
                      
                      handleCancelEdit();
                      loadContent();
                    } catch (error) {
                      console.error("Error:", error);
                      toast({ title: "Error saving affirmation", variant: "destructive" });
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  disabled={isSaving || !newContentTranslations.en?.title}
                  size="lg"
                  className="gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      {editMode ? "Updating..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      {editMode ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {editMode ? "Update Affirmation" : "Create Affirmation"}
                    </>
                  )}
                </Button>
              </div>

              <Separator />

              {/* Existing Content List */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Existing Affirmations</h3>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : affirmations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No affirmations yet. Create your first one above!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {affirmations.map((item: any) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex-1 space-y-1">
                            <h4 className="font-semibold">{item.title}</h4>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {item.content || (item.metadata as any)?.description || ""}
                            </p>
                            <div className="flex gap-2">
                              {item.category && (
                                <Badge variant="outline" className="text-xs">{item.category}</Badge>
                              )}
                              {(item.metadata as any)?.translations && (
                                <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100">
                                  <Languages className="w-3 h-3 mr-1" />
                                  Translated
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEditItem(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item.id)}>
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="gratitude" className="space-y-6 mt-6">
              {/* Same structure as Affirmations - Language Selection, Translation Fields, etc. */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Translation Language</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {SUPPORTED_LANGUAGES.map(lang => {
                    const isComplete = status.languages.find(l => l.code === lang.code)?.complete;
                    return (
                      <Button
                        key={lang.code}
                        variant={selectedLanguage === lang.code ? "default" : "outline"}
                        className="justify-start gap-2 h-auto py-3"
                        onClick={() => setSelectedLanguage(lang.code)}
                      >
                        <span className="text-xl">{lang.flag}</span>
                        <div className="flex flex-col items-start">
                          <span className="text-sm font-medium">{lang.name}</span>
                          {isComplete ? (
                            <CheckCircle2 className="w-3 h-3 text-green-600" />
                          ) : (
                            <AlertCircle className="w-3 h-3 text-orange-400" />
                          )}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>

              <Separator />

              {/* Translation Fields */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <span className="text-2xl">
                      {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.flag}
                    </span>
                    {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} Translation
                  </h3>
                  {selectedLanguage === 'en' && (
                    <Badge variant="secondary">Primary Language</Badge>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`prompt-${selectedLanguage}`}>
                      Prompt {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                      id={`prompt-${selectedLanguage}`}
                      placeholder={`Gratitude prompt in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.title || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'title', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`gdesc-${selectedLanguage}`}>
                      Description {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Textarea
                      id={`gdesc-${selectedLanguage}`}
                      placeholder={`Brief description in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.description || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'description', e.target.value)}
                      rows={3}
                    />
                  </div>

                  {/* ADDED: Cover Image Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Cover Image
                    </Label>
                    <MediaUploadInput
                      mediaType="image"
                      category="gratitude-prompts"
                      currentUrl={newContentTranslations[selectedLanguage]?.image_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'image_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'image_url', "")}
                      description="Upload cover image for this gratitude prompt (1200x800+ recommended)"
                    />
                    <p className="text-xs text-muted-foreground">
                      This image will be displayed in the immersive player and content library
                    </p>
                  </div>

                  {/* ADDED: Animated Background Video Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Video className="w-4 h-4" />
                      Animated Background (Optional)
                    </Label>
                    <MediaUploadInput
                      mediaType="video"
                      category="gratitude-prompts"
                      currentUrl={newContentTranslations[selectedLanguage]?.background_video_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'background_video_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'background_video_url', "")}
                      description="Upload animated background video (MP4/WebM). Creates an immersive animated experience."
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Metadata */}
              {selectedLanguage === 'en' && (
                <>
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Metadata</h3>
                    <div className="space-y-2">
                      <Label htmlFor="gcategory">Category</Label>
                      <Input
                        id="gcategory"
                        placeholder="Daily, Relationships, Success..."
                        value={newContentCategory}
                        onChange={(e) => setNewContentCategory(e.target.value)}
                      />
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {/* Action Button */}
              <div className="flex justify-end">
                <Button
                  onClick={handleCreateOrUpdateGratitude}
                  disabled={isSaving || !newContentTranslations.en?.title}
                  size="lg"
                  className="gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      {editMode ? "Updating..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      {editMode ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {editMode ? "Update Gratitude" : "Create Gratitude"}
                    </>
                  )}
                </Button>
              </div>

              <Separator />

              {/* Existing Content */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Existing Gratitude Prompts</h3>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : gratitudes.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No gratitude prompts yet.</div>
                ) : (
                  <div className="space-y-2">
                    {gratitudes.map((item) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex-1 space-y-1">
                            <h4 className="font-semibold">{item.prompt}</h4>
                            <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                            {item.category && <Badge variant="outline" className="text-xs">{item.category}</Badge>}
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEditItem(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item.id)}>
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="visualization" className="space-y-6 mt-6">
              {/* Same structure as others */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Translation Language</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {SUPPORTED_LANGUAGES.map(lang => {
                    const isComplete = status.languages.find(l => l.code === lang.code)?.complete;
                    return (
                      <Button
                        key={lang.code}
                        variant={selectedLanguage === lang.code ? "default" : "outline"}
                        className="justify-start gap-2 h-auto py-3"
                        onClick={() => setSelectedLanguage(lang.code)}
                      >
                        <span className="text-xl">{lang.flag}</span>
                        <div className="flex flex-col items-start">
                          <span className="text-sm font-medium">{lang.name}</span>
                          {isComplete ? (
                            <CheckCircle2 className="w-3 h-3 text-green-600" />
                          ) : (
                            <AlertCircle className="w-3 h-3 text-orange-400" />
                          )}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>

              <Separator />

              {/* Translation Fields */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <span className="text-2xl">
                      {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.flag}
                    </span>
                    {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} Translation
                  </h3>
                  {selectedLanguage === 'en' && (
                    <Badge variant="secondary">Primary Language</Badge>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`vtitle-${selectedLanguage}`}>
                      Title {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                      id={`vtitle-${selectedLanguage}`}
                      placeholder={`Visualization title in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.title || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'title', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`vdesc-${selectedLanguage}`}>
                      Description {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Textarea
                      id={`vdesc-${selectedLanguage}`}
                      placeholder={`Brief description in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.description || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'description', e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`vscript-${selectedLanguage}`}>
                      Full Script
                    </Label>
                    <Textarea
                      id={`vscript-${selectedLanguage}`}
                      placeholder={`Complete visualization script in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}...`}
                      value={newContentTranslations[selectedLanguage]?.transcript || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'transcript', e.target.value)}
                      rows={8}
                      className="font-mono text-sm"
                    />
                  </div>

                  {newContentTranslations[selectedLanguage]?.transcript && (
                    <AudioPreview
                      text={newContentTranslations[selectedLanguage]?.transcript || ""}
                      language={selectedLanguage}
                      contentType="visualization"
                    />
                  )}

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4" />
                      Audio File (Optional)
                    </Label>
                    <MediaUploadInput
                      mediaType="audio"
                      category="visualizations"
                      currentUrl={newContentTranslations[selectedLanguage]?.audio_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'audio_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'audio_url', "")}
                      description={`Upload pre-recorded ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} audio`}
                    />
                  </div>

                  {/* ADDED: Cover Image Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Cover Image
                    </Label>
                    <MediaUploadInput
                      mediaType="image"
                      category="visualizations"
                      currentUrl={newContentTranslations[selectedLanguage]?.image_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'image_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'image_url', "")}
                      description="Upload cover image for this visualization (1200x800+ recommended)"
                    />
                    <p className="text-xs text-muted-foreground">
                      This image will be displayed in the immersive player and content library
                    </p>
                  </div>

                  {/* ADDED: Animated Background Video Upload */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Video className="w-4 h-4" />
                      Animated Background (Optional)
                    </Label>
                    <MediaUploadInput
                      mediaType="video"
                      category="visualizations"
                      currentUrl={newContentTranslations[selectedLanguage]?.background_video_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'background_video_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'background_video_url', "")}
                      description="Upload animated background video (MP4/WebM). Creates an immersive animated experience."
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Metadata */}
              {selectedLanguage === 'en' && (
                <>
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Metadata</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="vduration">Duration</Label>
                        <Input
                          id="vduration"
                          placeholder="15 minutes"
                          value={newContentDuration}
                          onChange={(e) => setNewContentDuration(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="vcategory">Category</Label>
                        <Input
                          id="vcategory"
                          placeholder="Success, Health, Abundance..."
                          value={newContentCategory}
                          onChange={(e) => setNewContentCategory(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {/* Action Button */}
              <div className="flex justify-end">
                <Button
                  onClick={handleCreateOrUpdateVisualization}
                  disabled={isSaving || !newContentTranslations.en?.title}
                  size="lg"
                  className="gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      {editMode ? "Updating..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      {editMode ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {editMode ? "Update Visualization" : "Create Visualization"}
                    </>
                  )}
                </Button>
              </div>

              <Separator />

              {/* Existing Content */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Existing Visualizations</h3>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : visualizations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No visualizations yet.</div>
                ) : (
                  <div className="space-y-2">
                    {visualizations.map((item) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex-1 space-y-1">
                            <h4 className="font-semibold">{item.title}</h4>
                            <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                            <div className="flex gap-2">
                              {item.duration && <Badge variant="secondary" className="text-xs">{item.duration}</Badge>}
                              {item.category && <Badge variant="outline" className="text-xs">{item.category}</Badge>}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEditItem(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item.id)}>
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
            
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}