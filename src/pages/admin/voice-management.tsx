import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, Play, Save, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VoiceConfig {
  id: string;
  language: string;
  context: string;
  gender: string;
  voice_id: string;
  voice_name: string | null;
  voice_description: string | null;
  is_default: boolean | null;
  is_active: boolean | null;
}

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "es", name: "Español" },
  { code: "ar", name: "العربية" }
];

const CONTEXTS = [
  { value: "general", label: "General Conversation" },
  { value: "meditation", label: "Meditation" },
  { value: "affirmation", label: "Affirmations" },
  { value: "visualization", label: "Visualization" },
  { value: "breathing", label: "Breathing Exercise" },
  { value: "journaling", label: "Journaling" },
  { value: "innercise", label: "Innercise" }
];

const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "neutral", label: "Neutral" }
];

export default function VoiceManagementPage() {
  const [voiceConfigs, setVoiceConfigs] = useState<VoiceConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [testingVoice, setTestingVoice] = useState<string | null>(null);
  const { toast } = useToast();

  // Form state for new/edit voice
  const [formData, setFormData] = useState({
    language: "en",
    context: "general",
    gender: "female",
    voice_id: "",
    voice_name: "",
    voice_description: "",
    is_default: false,
    is_active: true
  });

  useEffect(() => {
    loadVoiceConfigs();
  }, []);

  const loadVoiceConfigs = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("voice_configurations")
        .select("*")
        .order("language", { ascending: true })
        .order("context", { ascending: true })
        .order("gender", { ascending: true });

      if (error) throw error;
      setVoiceConfigs((data || []) as VoiceConfig[]);
    } catch (error) {
      console.error("Error loading voice configs:", error);
      toast({
        title: "Error",
        description: "Failed to load voice configurations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Validate required fields
      if (!formData.voice_id || !formData.voice_name) {
        toast({
          title: "Validation Error",
          description: "Voice ID and Voice Name are required",
          variant: "destructive"
        });
        return;
      }

      if (editingId) {
        // Update existing
        const { error } = await supabase
          .from("voice_configurations")
          .update({
            voice_id: formData.voice_id,
            voice_name: formData.voice_name,
            voice_description: formData.voice_description,
            is_default: formData.is_default,
            is_active: formData.is_active,
            updated_at: new Date().toISOString()
          })
          .eq("id", editingId);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Voice configuration updated successfully"
        });
      } else {
        // Create new
        const { error } = await supabase
          .from("voice_configurations")
          .insert([formData]);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Voice configuration created successfully"
        });
      }

      // Reset form and reload
      resetForm();
      loadVoiceConfigs();
    } catch (error) {
      console.error("Error saving voice config:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save voice configuration",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (config: VoiceConfig) => {
    setEditingId(config.id);
    setFormData({
      language: config.language,
      context: config.context,
      gender: config.gender,
      voice_id: config.voice_id,
      voice_name: config.voice_name || "",
      voice_description: config.voice_description || "",
      is_default: config.is_default || false,
      is_active: config.is_active !== false
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this voice configuration?")) return;

    try {
      const { error } = await supabase
        .from("voice_configurations")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Voice configuration deleted successfully"
      });

      loadVoiceConfigs();
    } catch (error) {
      console.error("Error deleting voice config:", error);
      toast({
        title: "Error",
        description: "Failed to delete voice configuration",
        variant: "destructive"
      });
    }
  };

  const handleTestVoice = async (voiceId: string, text: string) => {
    try {
      setTestingVoice(voiceId);

      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          text,
          voice_id: voiceId
        })
      });

      if (!response.ok) throw new Error("Failed to generate test audio");

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.play();

      toast({
        title: "Playing Test Audio",
        description: "Listen to the voice preview"
      });
    } catch (error) {
      console.error("Error testing voice:", error);
      toast({
        title: "Error",
        description: "Failed to test voice",
        variant: "destructive"
      });
    } finally {
      setTestingVoice(null);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      language: "en",
      context: "general",
      gender: "female",
      voice_id: "",
      voice_name: "",
      voice_description: "",
      is_default: false,
      is_active: true
    });
  };

  const groupedConfigs = voiceConfigs.reduce((acc, config) => {
    const key = `${config.language}-${config.context}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(config);
    return acc;
  }, {} as Record<string, VoiceConfig[]>);

  return (
    <ProtectedRoute requireAdmin>
      <AppLayout>
        <div className="container mx-auto py-8 px-4 max-w-7xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Voice Management</h1>
            <p className="text-muted-foreground">
              Configure ElevenLabs voices for different languages, contexts, and genders
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form Section */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle>
                    {editingId ? "Edit Voice" : "Add New Voice"}
                  </CardTitle>
                  <CardDescription>
                    Configure voice settings for a specific combination
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Language</Label>
                    <Select
                      value={formData.language}
                      onValueChange={(value) => setFormData({ ...formData, language: value })}
                      disabled={!!editingId}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((lang) => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Context</Label>
                    <Select
                      value={formData.context}
                      onValueChange={(value) => setFormData({ ...formData, context: value })}
                      disabled={!!editingId}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONTEXTS.map((ctx) => (
                          <SelectItem key={ctx.value} value={ctx.value}>
                            {ctx.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Gender</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) => setFormData({ ...formData, gender: value })}
                      disabled={!!editingId}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GENDERS.map((gender) => (
                          <SelectItem key={gender.value} value={gender.value}>
                            {gender.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>ElevenLabs Voice ID *</Label>
                    <Input
                      placeholder="e.g., EXAVITQu4vr4xnSDxMaL"
                      value={formData.voice_id}
                      onChange={(e) => setFormData({ ...formData, voice_id: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Get from ElevenLabs Voice Library
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Voice Name *</Label>
                    <Input
                      placeholder="e.g., Sarah - Calm"
                      value={formData.voice_name}
                      onChange={(e) => setFormData({ ...formData, voice_name: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      placeholder="Describe the voice characteristics..."
                      value={formData.voice_description}
                      onChange={(e) => setFormData({ ...formData, voice_description: e.target.value })}
                      rows={3}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label>Default for this combination</Label>
                    <Switch
                      checked={formData.is_default}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_default: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label>Active</Label>
                    <Switch
                      checked={formData.is_active}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                    />
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={handleSave}
                      disabled={saving || !formData.voice_id || !formData.voice_name}
                      className="flex-1"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {editingId ? "Update" : "Create"}
                    </Button>
                    {editingId && (
                      <Button onClick={resetForm} variant="outline">
                        Cancel
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* List Section */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Voice Configurations</CardTitle>
                      <CardDescription>
                        {voiceConfigs.length} voices configured
                      </CardDescription>
                    </div>
                    <Button onClick={loadVoiceConfigs} variant="outline" size="sm">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">
                      Loading voice configurations...
                    </div>
                  ) : voiceConfigs.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No voice configurations yet. Create your first one!
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {Object.entries(groupedConfigs).map(([key, configs]) => {
                        const [language, context] = key.split("-");
                        const langName = LANGUAGES.find((l) => l.code === language)?.name;
                        const contextName = CONTEXTS.find((c) => c.value === context)?.label;

                        return (
                          <div key={key} className="space-y-2">
                            <h3 className="font-semibold text-sm text-muted-foreground">
                              {langName} - {contextName}
                            </h3>
                            <div className="grid gap-2">
                              {configs.map((config) => (
                                <div
                                  key={config.id}
                                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="font-medium">{config.voice_name}</span>
                                      <Badge variant="outline" className="text-xs">
                                        {config.gender}
                                      </Badge>
                                      {config.is_default && (
                                        <Badge variant="default" className="text-xs">
                                          Default
                                        </Badge>
                                      )}
                                      {!config.is_active && (
                                        <Badge variant="destructive" className="text-xs">
                                          Inactive
                                        </Badge>
                                      )}
                                    </div>
                                    {config.voice_description && (
                                      <p className="text-sm text-muted-foreground truncate">
                                        {config.voice_description}
                                      </p>
                                    )}
                                    <p className="text-xs text-muted-foreground mt-1">
                                      ID: {config.voice_id}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 ml-4">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleTestVoice(config.voice_id, "Hello, this is a test of my voice. I'm here to support you on your transformation journey.")}
                                      disabled={testingVoice === config.voice_id}
                                    >
                                      <Play className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleEdit(config)}
                                    >
                                      Edit
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => handleDelete(config.id)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}