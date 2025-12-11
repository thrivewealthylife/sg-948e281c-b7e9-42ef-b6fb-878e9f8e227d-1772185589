import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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
  Check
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
import { Alert } from "@/components/ui/alert";
import { AlertTitle } from "@/components/ui/alert-title";
import { AlertDescription } from "@/components/ui/alert-description";
import { Loader2, RefreshCw, Sparkles, CheckCircle2, Check, AlertCircle, Languages, Volume2, Brain, Heart, Eye, Plus, Save, Trash2, Upload, MediaUploadInput, AudioPreview, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, ScrollArea, Progress, Alert, AlertTitle, AlertDescription } from "@/components/ui";

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' }
] as const;

type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number]['code'];

interface TranslationFields {
  title: string;
  description: string;
  transcript: string;
  audio_url: string;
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
  const [activeTab, setActiveTab] = useState<"meditation" | "gratitude" | "visualization">("meditation");
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>("en");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Edit mode state
  const [editMode, setEditMode] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Content lists
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([]);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);

  // Bulk translation state
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showBulkTranslateDialog, setShowBulkTranslateDialog] = useState(false);
  const [bulkTranslateLanguages, setBulkTranslateLanguages] = useState<Set<SupportedLanguage>>(new Set());
  const [bulkTranslationResults, setBulkTranslationResults] = useState<BulkTranslationResult[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [showReviewDialog, setShowReviewDialog] = useState(false);

  // Form state for new/edit content
  const [newContentTranslations, setNewContentTranslations] = useState<ContentTranslations>({
    en: { title: "", description: "", transcript: "", audio_url: "" }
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

  // Load existing content
  useEffect(() => {
    loadContent();
  }, [activeTab]);

  const loadContent = async () => {
    setIsLoading(true);
    try {
      if (activeTab === "meditation") {
        const items = await meditationLibraryService.getAll();
        setMeditations(items);
      } else if (activeTab === "gratitude") {
        const items = await gratitudeLibraryService.getAll();
        setGratitudes(items);
      } else if (activeTab === "visualization") {
        const items = await visualizationLibraryService.getAll();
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
    
    // Helper to safely get properties across different types
    const getTitle = (itm: any) => itm.title || itm.prompt || "";
    const getDescription = (itm: any) => itm.description || "";
    
    // Parse translations from metadata
    let translations: ContentTranslations = {
      en: {
        title: getTitle(item),
        description: getDescription(item),
        transcript: (item as any).transcript || "",
        audio_url: item.audio_url || ""
      }
    };

    // Parse stored translations if they exist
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

    setNewContentTranslations(translations);
    setNewContentDuration((item as any).duration || "");
    setNewContentCategory(item.category || "");
    setSelectedLanguage("en");
    
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setEditingItemId(null);
    setNewContentTranslations({
      en: { title: "", description: "", transcript: "", audio_url: "" }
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

      const contentData = {
        title: enTranslation.title,
        description: enTranslation.description,
        transcript: enTranslation.transcript || "",
        audio_url: enTranslation.audio_url || "",
        duration: newContentDuration,
        category: newContentCategory,
        image_url: "",
        translations: JSON.stringify({
          fr: newContentTranslations.fr || {},
          es: newContentTranslations.es || {},
          ar: newContentTranslations.ar || {}
        })
      } as any;

      if (editMode && editingItemId) {
        await meditationLibraryService.update(editingItemId, contentData);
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
        
        // Track analytics event
        await contentAnalyticsService.trackEvent({
          content_id: newItem.id,
          content_type: 'meditation',
          event_type: 'view',
          language: 'en'
        });

        // Save translations to memory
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

        // Generate AI recommendations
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

      const contentData = {
        prompt: enTranslation.title,
        description: enTranslation.description,
        transcript: enTranslation.transcript || "",
        audio_url: enTranslation.audio_url || "",
        category: newContentCategory,
        image_url: "",
        translations: JSON.stringify({
          fr: newContentTranslations.fr || {},
          es: newContentTranslations.es || {},
          ar: newContentTranslations.ar || {}
        })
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
        
        // Track analytics event
        await contentAnalyticsService.trackEvent({
          content_id: newItem.id,
          content_type: 'gratitude',
          event_type: 'view',
          language: 'en'
        });

        // Save translations to memory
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

        // Generate AI recommendations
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

      const contentData = {
        title: enTranslation.title,
        description: enTranslation.description,
        transcript: enTranslation.transcript || "",
        audio_url: enTranslation.audio_url || "",
        duration: newContentDuration,
        category: newContentCategory,
        image_url: "",
        translations: JSON.stringify({
          fr: newContentTranslations.fr || {},
          es: newContentTranslations.es || {},
          ar: newContentTranslations.ar || {}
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
        
        // Track analytics event
        await contentAnalyticsService.trackEvent({
          content_id: newItem.id,
          content_type: 'visualization',
          event_type: 'view',
          language: 'en'
        });

        // Save translations to memory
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

        // Generate AI recommendations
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

  const toggleItemSelection = (itemId: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(itemId)) {
      newSelection.delete(itemId);
    } else {
      newSelection.add(itemId);
    }
    setSelectedItems(newSelection);
  };

  const handleBulkTranslate = async () => {
    if (selectedItems.size === 0) {
      toast({
        title: "No items selected",
        description: "Please select items to translate",
        variant: "destructive"
      });
      return;
    }

    if (bulkTranslateLanguages.size === 0) {
      toast({
        title: "No languages selected",
        description: "Please select target languages",
        variant: "destructive"
      });
      return;
    }

    setIsTranslating(true);
    setShowBulkTranslateDialog(false);

    try {
      // Get items based on active tab
      let itemsToTranslate: any[] = [];
      if (activeTab === "meditation") {
        itemsToTranslate = meditations.filter(m => selectedItems.has(m.id));
      } else if (activeTab === "gratitude") {
        itemsToTranslate = gratitudes.filter(g => selectedItems.has(g.id));
      } else if (activeTab === "visualization") {
        itemsToTranslate = visualizations.filter(v => selectedItems.has(v.id));
      }

      const targetLanguages = Array.from(bulkTranslateLanguages);

      // Prepare items for translation
      const translationItems = itemsToTranslate.map(item => {
        const title = (item as any).title || (item as any).prompt || "";
        const description = (item as any).description || "";
        const transcript = (item as any).transcript || "";
        
        return {
          id: item.id,
          title,
          description,
          transcript
        };
      });

      // Call bulk translation API
      const response = await fetch('/api/admin/bulk-translate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          items: translationItems,
          targetLanguages
        })
      });

      if (!response.ok) throw new Error('Translation failed');

      const results = await response.json();
      setBulkTranslationResults(results.translations);
      setShowReviewDialog(true);

      toast({
        title: "Translations generated",
        description: `Successfully translated ${itemsToTranslate.length} items into ${targetLanguages.length} languages`
      });
    } catch (error) {
      console.error("Error in bulk translation:", error);
      toast({
        title: "Translation failed",
        description: "Failed to translate items. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleApplyBulkTranslations = async () => {
    try {
      setIsSaving(true);

      // Apply translations based on active tab
      for (const result of bulkTranslationResults) {
        let item: any = null;
        let service: any = null;

        if (activeTab === "meditation") {
          item = meditations.find(m => m.id === result.itemId);
          service = meditationLibraryService;
        } else if (activeTab === "gratitude") {
          item = gratitudes.find(g => g.id === result.itemId);
          service = gratitudeLibraryService;
        } else if (activeTab === "visualization") {
          item = visualizations.find(v => v.id === result.itemId);
          service = visualizationLibraryService;
        }

        if (!item || !service) continue;

        // Parse existing translations
        let existingTranslations: any = {};
        try {
          existingTranslations = (item as any).translations 
            ? (typeof (item as any).translations === 'string' ? JSON.parse((item as any).translations) : (item as any).translations)
            : {};
        } catch (e) {
          console.error("Error parsing translations:", e);
        }

        // Merge new translations
        const updatedTranslations = {
          ...existingTranslations,
          ...result.translations
        };

        // Update item
        await service.update(result.itemId, {
          translations: JSON.stringify(updatedTranslations)
        } as any);
      }

      toast({
        title: "Translations saved",
        description: `Updated ${bulkTranslationResults.length} items with new translations`
      });

      // Reset state
      setShowReviewDialog(false);
      setBulkTranslationResults([]);
      setSelectedItems(new Set());
      setBulkTranslateLanguages(new Set());
      loadContent();
    } catch (error) {
      console.error("Error applying translations:", error);
      toast({
        title: "Error",
        description: "Failed to save translations",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const status = getTranslationStatus(newContentTranslations);

  // Recommendations state
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  const generateRecommendations = async () => {
    const enTranslation = newContentTranslations.en;
    if (!enTranslation?.title || !enTranslation?.description) return;

    setLoadingRecommendations(true);
    try {
      // Generate auto-tags
      const tags = await contentRecommendationsService.generateTags(
        enTranslation.title,
        enTranslation.description,
        enTranslation.transcript
      );

      // Suggest category if missing
      let suggestedCategory = null;
      if (!newContentCategory) {
        suggestedCategory = await contentRecommendationsService.suggestCategory(
          enTranslation.title,
          enTranslation.description
        );
      }

      // Find related content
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
    
    const confirmed = window.confirm(
      `Auto-tag ${filteredItems.length} meditations?\n\n` +
      `${forceReanalyze ? 'This will RE-ANALYZE ALL items (slower)' : 'This will skip items with existing metadata'}\n\n` +
      `Using: Keyword analysis (fast) with AI fallback (slower for low confidence)`
    );
    
    if (!confirmed) return;
    
    try {
      setIsAutoTagging(true);
      setAutoTagProgress({ current: 0, total: filteredItems.length, currentItem: '' });
      setAutoTagResults(null);
      
      const results = await contentIntelligenceService.bulkAutoTag(
        filteredItems as MeditationItem[],
        {
          forceReanalyze,
          useAI: false, // Use smart analysis (keyword first, AI if needed)
          onProgress: (current, total, currentItem) => {
            setAutoTagProgress({ current, total, currentItem });
          }
        }
      );
      
      setAutoTagResults(results);
      
      // Reload items to see updated metadata
      await loadItems();
      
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
    const qualityReport = filteredItems.map((item) => {
      const meditationItem = item as MeditationItem;
      const metadataQuality = contentIntelligenceService.getMetadataQuality(meditationItem);
      const contentQuality = smartContentSelector.getContentQuality(meditationItem, 'en');
      
      return {
        title: meditationItem.title,
        metadataScore: metadataQuality.score,
        contentScore: contentQuality.score,
        overallScore: Math.round((metadataQuality.score + contentQuality.score) / 2),
        issues: [...metadataQuality.issues, ...contentQuality.issues]
      };
    });
    
    // Sort by overall score (worst first)
    qualityReport.sort((a, b) => a.overallScore - b.overallScore);
    
    // Show report
    const worstItems = qualityReport.slice(0, 10);
    const averageScore = Math.round(
      qualityReport.reduce((sum, item) => sum + item.overallScore, 0) / qualityReport.length
    );
    
    const reportText = `
📊 CONTENT QUALITY REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Average Score: ${averageScore}/100

Top 10 Items Needing Attention:
${worstItems.map((item, i) => `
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

  return (
    <div className="space-y-6">
      {/* Bulk Translation Dialog */}
      <Dialog open={showBulkTranslateDialog} onOpenChange={setShowBulkTranslateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Bulk Translate with AI
            </DialogTitle>
            <DialogDescription>
              Select target languages for AI-powered translation of {selectedItems.size} selected items
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <Label>Target Languages</Label>
            <div className="grid grid-cols-2 gap-2">
              {SUPPORTED_LANGUAGES.filter(lang => lang.code !== 'en').map(lang => (
                <div key={lang.code} className="flex items-center space-x-2">
                  <Checkbox
                    id={`bulk-${lang.code}`}
                    checked={bulkTranslateLanguages.has(lang.code)}
                    onCheckedChange={(checked) => {
                      const newSet = new Set(bulkTranslateLanguages);
                      if (checked) {
                        newSet.add(lang.code);
                      } else {
                        newSet.delete(lang.code);
                      }
                      setBulkTranslateLanguages(newSet);
                    }}
                  />
                  <label htmlFor={`bulk-${lang.code}`} className="flex items-center gap-2 cursor-pointer">
                    <span className="text-xl">{lang.flag}</span>
                    <span>{lang.name}</span>
                  </label>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkTranslateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleBulkTranslate} disabled={bulkTranslateLanguages.size === 0}>
              <Sparkles className="w-4 h-4 mr-2" />
              Translate {selectedItems.size} Items
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Translations Dialog */}
      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Review AI Translations</DialogTitle>
            <DialogDescription>
              Review and approve translations before applying them to your content
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-6">
              {bulkTranslationResults.map((result, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="text-base">{result.originalTitle}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {Object.entries(result.translations).map(([lang, trans]) => {
                      const langInfo = SUPPORTED_LANGUAGES.find(l => l.code === lang);
                      return (
                        <div key={lang} className="space-y-2 p-3 bg-muted rounded-lg">
                          <div className="flex items-center gap-2 font-semibold">
                            <span className="text-xl">{langInfo?.flag}</span>
                            <span>{langInfo?.name}</span>
                          </div>
                          <div className="space-y-1 text-sm">
                            <div><strong>Title:</strong> {trans.title}</div>
                            <div><strong>Description:</strong> {trans.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReviewDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleApplyBulkTranslations} disabled={isSaving}>
              {isSaving ? "Applying..." : "Apply Translations"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Main Content Card */}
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
          {/* Content Type Selection */}
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="meditation" className="gap-2">
                <Brain className="w-4 h-4" />
                Meditation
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
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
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
                  {selectedItems.size > 0 && (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setShowBulkTranslateDialog(true)}
                      disabled={isTranslating}
                      className="gap-2"
                    >
                      {isTranslating ? (
                        <>
                          <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
                          Translating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Bulk Translate ({selectedItems.size})
                        </>
                      )}
                    </Button>
                  )}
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
                          <Checkbox
                            checked={selectedItems.has(meditation.id)}
                            onCheckedChange={() => toggleItemSelection(meditation.id)}
                          />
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

            <TabsContent value="gratitude" className="space-y-6 mt-6">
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
                    <Label htmlFor={`prompt-${selectedLanguage}`}>
                      Gratitude Prompt {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                      id={`prompt-${selectedLanguage}`}
                      placeholder={`Gratitude prompt in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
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
                      Extended Reflection / Script
                    </Label>
                    <Textarea
                      id={`transcript-${selectedLanguage}`}
                      placeholder={`Complete gratitude reflection in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}...`}
                      value={newContentTranslations[selectedLanguage]?.transcript || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'transcript', e.target.value)}
                      rows={6}
                      className="font-mono text-sm"
                    />
                  </div>

                  {/* Audio Preview */}
                  {newContentTranslations[selectedLanguage]?.transcript && (
                    <AudioPreview
                      text={newContentTranslations[selectedLanguage]?.transcript || ""}
                      language={selectedLanguage}
                      contentType="general"
                    />
                  )}

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4" />
                      Audio File (Optional)
                    </Label>
                    <MediaUploadInput
                      mediaType="audio"
                      category="gratitude-prompts"
                      currentUrl={newContentTranslations[selectedLanguage]?.audio_url}
                      onUploadComplete={(url) => updateTranslationField(selectedLanguage, 'audio_url', url)}
                      onRemove={() => updateTranslationField(selectedLanguage, 'audio_url', "")}
                      description={`Upload pre-recorded ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} audio (MP3/M4A)`}
                    />
                  </div>
                </div>
              </div>

              {/* Metadata (Language-Independent) */}
              {selectedLanguage === 'en' && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Metadata</h3>
                    
                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Input
                        id="category"
                        placeholder="Daily Gratitude, Relationships, Abundance..."
                        value={newContentCategory}
                        onChange={(e) => setNewContentCategory(e.target.value)}
                      />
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
                      {editMode ? "Update Gratitude Prompt" : "Create Gratitude Prompt"}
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
                  <h3 className="text-lg font-semibold">Existing Gratitude Prompts</h3>
                  {selectedItems.size > 0 && (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setShowBulkTranslateDialog(true)}
                      disabled={isTranslating}
                      className="gap-2"
                    >
                      {isTranslating ? (
                        <>
                          <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
                          Translating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Bulk Translate ({selectedItems.size})
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading content...
                  </div>
                ) : gratitudes.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No gratitude prompts yet. Create your first one above!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {gratitudes.map((gratitude) => (
                      <Card key={gratitude.id} className="p-4">
                        <div className="flex items-start gap-4">
                          <Checkbox
                            checked={selectedItems.has(gratitude.id)}
                            onCheckedChange={() => toggleItemSelection(gratitude.id)}
                          />
                          <div className="flex-1 space-y-1">
                            <h4 className="font-semibold">{gratitude.prompt}</h4>
                            {(gratitude as any).description && (
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {(gratitude as any).description}
                              </p>
                            )}
                            <div className="flex gap-2">
                              {gratitude.category && (
                                <Badge variant="outline" className="text-xs">
                                  {gratitude.category}
                                </Badge>
                              )}
                              {(gratitude as any).translations && (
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
                              onClick={() => handleEditItem(gratitude)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteItem(gratitude.id)}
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

            <TabsContent value="visualization" className="space-y-6 mt-6">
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
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-orange-400" />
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
                    <Label htmlFor={`viz-title-${selectedLanguage}`}>
                      Title {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                      id={`viz-title-${selectedLanguage}`}
                      placeholder={`Visualization title in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.title || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'title', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`viz-description-${selectedLanguage}`}>
                      Description {selectedLanguage === 'en' && <span className="text-red-500">*</span>}
                    </Label>
                    <Textarea
                      id={`viz-description-${selectedLanguage}`}
                      placeholder={`Brief description in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}`}
                      value={newContentTranslations[selectedLanguage]?.description || ""}
                      onChange={(e) => updateTranslationField(selectedLanguage, 'description', e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`viz-transcript-${selectedLanguage}`}>
                      Full Visualization Script
                    </Label>
                    <Textarea
                      id={`viz-transcript-${selectedLanguage}`}
                      placeholder={`Complete visualization script in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}...`}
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
                      description={`Upload pre-recorded ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} audio (MP3/M4A)`}
                    />
                  </div>
                </div>
              </div>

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
                          placeholder="15 minutes"
                          value={newContentDuration}
                          onChange={(e) => setNewContentDuration(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Input
                          id="category"
                          placeholder="Success, Health, Abundance..."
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
                  <h3 className="text-lg font-semibold">Existing Visualizations</h3>
                  {selectedItems.size > 0 && (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setShowBulkTranslateDialog(true)}
                      disabled={isTranslating}
                      className="gap-2"
                    >
                      {isTranslating ? (
                        <>
                          <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
                          Translating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Bulk Translate ({selectedItems.size})
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading content...
                  </div>
                ) : visualizations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No visualizations yet. Create your first one above!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visualizations.map((visualization) => (
                      <Card key={visualization.id} className="p-4">
                        <div className="flex items-start gap-4">
                          <Checkbox
                            checked={selectedItems.has(visualization.id)}
                            onCheckedChange={() => toggleItemSelection(visualization.id)}
                          />
                          <div className="flex-1 space-y-1">
                            <h4 className="font-semibold">{visualization.title}</h4>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {visualization.description}
                            </p>
                            <div className="flex gap-2">
                              {visualization.duration && (
                                <Badge variant="secondary" className="text-xs">
                                  {visualization.duration}
                                </Badge>
                              )}
                              {visualization.category && (
                                <Badge variant="outline" className="text-xs">
                                  {visualization.category}
                                </Badge>
                              )}
                              {(visualization as any).translations && (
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
                              onClick={() => handleEditItem(visualization)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteItem(visualization.id)}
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

            {/* AI Intelligence Panel */}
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
                {/* Bulk Auto-Tag */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={handleBulkAutoTag}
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
                        Auto-Tag All ({filteredItems.length} items)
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
                
                {/* Progress Display */}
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
                
                {/* Results Summary */}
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
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}