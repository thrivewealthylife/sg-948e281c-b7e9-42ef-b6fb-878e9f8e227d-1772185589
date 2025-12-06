import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  meditationLibraryService,
  gratitudeLibraryService,
  visualizationLibraryService,
  type MeditationItem,
  type GratitudeItem,
  type VisualizationItem,
} from "@/services/contentLibraryService";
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
  AlertCircle
} from "lucide-react";
import { Separator } from "@/components/ui/separator";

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

export function ContentManager() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"meditation" | "gratitude" | "visualization">("meditation");
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>("en");
  const [isSaving, setIsSaving] = useState(false);

  // Form state for new content
  const [newContentTranslations, setNewContentTranslations] = useState<ContentTranslations>({
    en: { title: "", description: "", transcript: "", audio_url: "" }
  });
  const [newContentDuration, setNewContentDuration] = useState("");
  const [newContentCategory, setNewContentCategory] = useState("");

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

  const handleCreateMeditation = async () => {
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

      // Create with English as base, store other translations in metadata
      const created = await meditationLibraryService.create({
        title: enTranslation.title,
        description: enTranslation.description,
        transcript: enTranslation.transcript || "",
        audio_url: enTranslation.audio_url || "",
        duration: newContentDuration,
        category: newContentCategory,
        image_url: "",
        // Store translations in metadata
        translations: JSON.stringify({
          fr: newContentTranslations.fr || {},
          es: newContentTranslations.es || {},
          ar: newContentTranslations.ar || {}
        })
      } as any);

      toast({
        title: "Meditation created",
        description: `"${enTranslation.title}" has been added to the library`
      });

      // Reset form
      setNewContentTranslations({
        en: { title: "", description: "", transcript: "", audio_url: "" }
      });
      setNewContentDuration("");
      setNewContentCategory("");
      setSelectedLanguage("en");
    } catch (error) {
      console.error("Error creating meditation:", error);
      toast({
        title: "Error",
        description: "Failed to create meditation",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const status = getTranslationStatus(newContentTranslations);

  return (
    <Card className="border-2 border-brand-primary/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Multilingual Content Manager
            </CardTitle>
            <CardDescription>
              Create and manage content with translations for all supported languages
            </CardDescription>
          </div>
          <Badge variant="secondary" className="gap-1">
            <Languages className="w-3 h-3" />
            {status.completed}/{status.total} languages
          </Badge>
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
                onClick={handleCreateMeditation}
                disabled={isSaving || !newContentTranslations.en?.title}
                size="lg"
                className="gap-2"
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Create Meditation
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
          </TabsContent>

          {/* Similar structure for gratitude and visualization tabs */}
          <TabsContent value="gratitude" className="space-y-6 mt-6">
            <div className="p-12 text-center text-muted-foreground">
              <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Gratitude content manager coming soon...</p>
              <p className="text-sm mt-2">Use the same multilingual structure as meditation</p>
            </div>
          </TabsContent>

          <TabsContent value="visualization" className="space-y-6 mt-6">
            <div className="p-12 text-center text-muted-foreground">
              <Eye className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Visualization content manager coming soon...</p>
              <p className="text-sm mt-2">Use the same multilingual structure as meditation</p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
