import { useState, useEffect, useRef } from "react";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";
import { Play, Pause, Save, X, Edit2, Sparkles, Settings, Check, AlertCircle, Volume2, Loader2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import type { VoiceProfile, TTSContextSettings } from "@/services/voiceConfigService";

const LANGUAGES = [
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "ar", name: "العربية", flag: "🇸🇦" }
];

// Language-specific preview texts for voice profiles
const PREVIEW_TEXTS = {
  en: "Hello, I'm here to support you on your transformation journey with Thrive Wealthy Life.",
  fr: "Bonjour, je suis là pour vous accompagner dans votre parcours de transformation avec Thrive Wealthy Life.",
  es: "Hola, estoy aquí para apoyarte en tu viaje de transformación con Thrive Wealthy Life.",
  ar: "مرحباً، أنا هنا لدعمك في رحلة التحول الخاصة بك مع Thrive Wealthy Life."
};

const GENDERS = [
  { value: "female", label: "Female", icon: "👩" },
  { value: "male", label: "Male", icon: "👨" }
];

const CONTEXTS = [
  { 
    value: "general", 
    label: "General Conversation",
    icon: "💬",
    description: "Friendly and conversational tone for coaching",
    gradient: "from-blue-500/10 to-cyan-500/10",
    borderColor: "border-blue-300 dark:border-blue-700"
  },
  { 
    value: "meditation", 
    label: "Meditation",
    icon: "🧘",
    description: "Calm and soothing voice for guided meditation",
    gradient: "from-purple-500/10 to-pink-500/10",
    borderColor: "border-purple-300 dark:border-purple-700"
  },
  { 
    value: "exercise", 
    label: "Exercise",
    icon: "💪",
    description: "Energetic and motivating voice for exercises",
    gradient: "from-orange-500/10 to-red-500/10",
    borderColor: "border-orange-300 dark:border-orange-700"
  }
];

export default function VoiceManagementPage() {
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>([]);
  const [contextSettings, setContextSettings] = useState<TTSContextSettings[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [selectedGender, setSelectedGender] = useState<"male" | "female">("female");
  const [activeTab, setActiveTab] = useState<"voices" | "contexts">("voices");
  const [editingVoice, setEditingVoice] = useState<string | null>(null);
  const [editingContext, setEditingContext] = useState<string | null>(null);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const [savingVoice, setSavingVoice] = useState(false);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const { toast } = useToast();

  const [testingVoiceId, setTestingVoiceId] = useState(false);

  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const currentBlobUrlRef = useRef<string | null>(null);

  // Voice edit form state
  const [editFormVoiceId, setEditFormVoiceId] = useState("");
  const [editFormVoiceName, setEditFormVoiceName] = useState("");
  const [editFormDescription, setEditFormDescription] = useState("");
  const [editFormAgentId, setEditFormAgentId] = useState("");

  // Context edit form state
  const [contextEditForm, setContextEditForm] = useState<Partial<TTSContextSettings>>({});

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = "";
        currentAudioRef.current = null;
      }
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
        currentBlobUrlRef.current = null;
      }
    };
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      const [profilesResult, settingsResult] = await Promise.all([
        supabase.from("voice_profiles").select("*").order("language", { ascending: true }),
        supabase.from("tts_context_settings").select("*").order("context", { ascending: true })
      ]);

      if (profilesResult.error) throw profilesResult.error;
      if (settingsResult.error) throw settingsResult.error;

      console.log('[Voice Management] Loaded profiles:', profilesResult.data);
      console.log('[Voice Management] Loaded settings:', settingsResult.data);
      console.log('[Voice Management] 🎯 SPEED DEBUG - Raw settings from DB:', 
        settingsResult.data?.map(s => ({ 
          context: s.context, 
          speed: s.speed, 
          speedType: typeof s.speed,
          speedIsNull: s.speed === null,
          speedIsUndefined: s.speed === undefined
        }))
      );

      setVoiceProfiles((profilesResult.data || []) as VoiceProfile[]);
      setContextSettings((settingsResult.data || []) as TTSContextSettings[]);
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load voice configurations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getVoiceProfile = (language: string, gender: string): VoiceProfile | null => {
    return voiceProfiles.find(
      (v) => v.language === language && v.gender === gender
    ) || null;
  };

  const getContextSetting = (context: string): TTSContextSettings | null => {
    return contextSettings.find((c) => c.context === context) || null;
  };

  const handleSaveVoice = async (profileId: string) => {
    if (savingVoice) {
      console.log('[Voice Management] Save already in progress, ignoring duplicate click');
      return;
    }

    try {
      setSavingVoice(true);
      
      console.log('[Voice Management] 🔄 Starting save process:', {
        profileId,
        voice_id: editFormVoiceId,
        voice_name: editFormVoiceName,
        voice_description: editFormDescription
      });

      if (!editFormVoiceId || !editFormVoiceId.trim()) {
        console.error('[Voice Management] ❌ Validation failed: Voice ID is empty');
        toast({
          title: "Validation Error",
          description: "Voice ID is required",
          variant: "destructive"
        });
        return;
      }

      if (!editFormVoiceName || !editFormVoiceName.trim()) {
        console.error('[Voice Management] ❌ Validation failed: Voice Name is empty');
        toast({
          title: "Validation Error",
          description: "Voice Name is required",
          variant: "destructive"
        });
        return;
      }

      console.log('[Voice Management] ✅ Validation passed, updating database...');

      const updateData = {
        voice_id: editFormVoiceId.trim(),
        voice_name: editFormVoiceName.trim(),
        voice_description: editFormDescription?.trim() || null,
        agent_id: editFormAgentId?.trim() || null,
        updated_at: new Date().toISOString()
      };

      console.log('[Voice Management] 📤 Sending update to database:', updateData);

      const { error } = await supabase
        .from("voice_profiles")
        .update(updateData)
        .eq("id", profileId);

      if (error) {
        console.error('[Voice Management] ❌ Update error:', error);
        throw error;
      }

      console.log('[Voice Management] ✅ Update successful, reloading data...');

      await loadData();

      toast({
        title: "Success",
        description: "Voice profile updated successfully",
      });

      setEditingVoice(null);
      setEditFormVoiceId("");
      setEditFormVoiceName("");
      setEditFormDescription("");
      setEditFormAgentId("");

      console.log('[Voice Management] ✅ Complete!');

    } catch (error) {
      console.error("[Voice Management] ❌ Error saving voice:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save voice profile",
        variant: "destructive"
      });
    } finally {
      setSavingVoice(false);
    }
  };

  const handleSaveContext = async (contextId: string) => {
    try {
      const { error } = await supabase
        .from("tts_context_settings")
        .update(contextEditForm)
        .eq("id", contextId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Context settings updated successfully",
      });

      setEditingContext(null);
      loadData();
    } catch (error) {
      console.error("Error saving context:", error);
      toast({
        title: "Error",
        description: "Failed to save context settings",
        variant: "destructive"
      });
    }
  };

  const handleEditVoice = (profile: VoiceProfile) => {
    console.log('[Voice Management] 📝 Opening edit mode for voice:', profile);
    
    setEditFormVoiceId(profile.voice_id || "");
    setEditFormVoiceName(profile.voice_name || "");
    setEditFormDescription(profile.voice_description || "");
    setEditFormAgentId(profile.agent_id || "");
    
    setEditingVoice(profile.id);
    
    console.log('[Voice Management] Form initialized with:', {
      voice_id: profile.voice_id,
      voice_name: profile.voice_name,
      voice_description: profile.voice_description,
      agent_id: profile.agent_id
    });
  };

  const handleEditContext = (setting: TTSContextSettings) => {
    setEditingContext(setting.id);
    setContextEditForm(setting);
  };

  const handleCancelEditVoice = () => {
    console.log('[Voice Management] ❌ Cancelling edit');
    setEditingVoice(null);
    setEditFormVoiceId("");
    setEditFormVoiceName("");
    setEditFormDescription("");
    setEditFormAgentId("");
  };

  const handleCancelEditContext = () => {
    setEditingContext(null);
    setContextEditForm({});
  };

  const handleTestVoiceId = async () => {
    if (!editFormVoiceId || !editFormVoiceId.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a Voice ID to test",
        variant: "destructive"
      });
      return;
    }

    try {
      setTestingVoiceId(true);
      
      const testVoiceId = editFormVoiceId.trim();
      const testText = PREVIEW_TEXTS[selectedLanguage as keyof typeof PREVIEW_TEXTS] || PREVIEW_TEXTS.en;

      console.log('[Voice Test] 🧪 Testing voice ID:', testVoiceId, 'with language:', selectedLanguage);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      // Use better default settings that preserve voice characteristics
      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          text: testText,
          voice_id: testVoiceId,
          stability: 0.71,
          similarity_boost: 0.85,
          style: 0.0,
          speed: 1.0,
          use_speaker_boost: true
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        if (response.status === 401 && errorData.error?.includes("invalid_voice_id")) {
          throw new Error(`Voice ID "${testVoiceId}" does not exist in your ElevenLabs account`);
        }
        
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      const audioBlob = await response.blob();
      if (audioBlob.size === 0) {
        throw new Error("Received empty audio data");
      }

      console.log('[Voice Test] ✅ Voice ID is valid!');
      
      toast({
        title: "✅ Voice ID Valid!",
        description: `Voice ID "${testVoiceId}" exists and is working. You can now save it.`,
      });

      const audioUrl = URL.createObjectURL(new Blob([audioBlob], { type: 'audio/mpeg' }));
      
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = "";
      }
      
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
      }
      
      currentBlobUrlRef.current = audioUrl;

      const audio = new Audio();
      currentAudioRef.current = audio;

      audio.onerror = () => {
        console.error("[Voice Test] Audio playback error");
      };
      
      audio.onended = () => {
        if (currentBlobUrlRef.current) {
          URL.revokeObjectURL(currentBlobUrlRef.current);
          currentBlobUrlRef.current = null;
        }
        currentAudioRef.current = null;
      };

      audio.src = audioUrl;
      await audio.play();

    } catch (error) {
      console.error("[Voice Test] ❌ Error:", error);
      
      let errorMessage = "Failed to test voice ID";
      if (error instanceof Error) {
        if (error.message.includes("does not exist")) {
          errorMessage = error.message;
        } else if (error.message.includes("not authenticated")) {
          errorMessage = "Authentication required. Please refresh the page.";
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "❌ Voice ID Test Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setTestingVoiceId(false);
    }
  };

  const handleTestVoice = async (profileId: string, voiceId: string, voiceName: string, context: string = "general") => {
    try {
      console.log('[Voice Test] 🎯 Starting test with:', {
        profileId,
        voiceId,
        voiceName,
        context,
        selectedLanguage,
        selectedGender
      });

      if (currentAudioRef.current) {
        console.log('[Voice Test] 🛑 Stopping current audio');
        currentAudioRef.current.pause();
        currentAudioRef.current.src = "";
        currentAudioRef.current = null;
      }
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
        currentBlobUrlRef.current = null;
      }

      if (playingVoice === profileId) {
        setPlayingVoice(null);
        return;
      }

      setPlayingVoice(profileId);

      const contextSetting = getContextSetting(context);
      
      console.log('[Voice Test] 🎯 SPEED DEBUG - Context Setting:', {
        context,
        contextSetting,
        hasContextSetting: !!contextSetting,
        speedFromSetting: contextSetting?.speed,
        speedType: typeof contextSetting?.speed,
        speedIsNull: contextSetting?.speed === null,
        speedIsUndefined: contextSetting?.speed === undefined,
        willUseSpeed: contextSetting?.speed ?? 1.0
      });
      
      // Use context-specific preview text if available, otherwise use language-specific text
      let testText: string;
      if (contextSetting?.preview_text) {
        testText = contextSetting.preview_text;
      } else {
        testText = PREVIEW_TEXTS[selectedLanguage as keyof typeof PREVIEW_TEXTS] || PREVIEW_TEXTS.en;
      }

      console.log('[Voice Test] 📝 Using text:', {
        testText: testText.substring(0, 50) + '...',
        language: selectedLanguage,
        fromContext: !!contextSetting?.preview_text
      });

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      // Use better default settings that preserve voice characteristics
      const stability = contextSetting?.stability ?? 0.71;
      const similarity_boost = contextSetting?.similarity_boost ?? 0.85;
      const style = contextSetting?.style ?? 0.0;
      const speed = contextSetting?.speed ?? 1.0;

      console.log('[Voice Test] 📤 Sending request:', { 
        voiceId, 
        voiceName,
        context,
        language: selectedLanguage,
        testText: testText.substring(0, 50) + '...',
        settings: { stability, similarity_boost, style, speed }
      });

      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          text: testText,
          voice_id: voiceId,
          stability,
          similarity_boost,
          style,
          speed,
          use_speaker_boost: contextSetting?.use_speaker_boost !== false
        })
      });

      console.log('[Voice Test] 📥 Response:', {
        status: response.status,
        ok: response.ok,
        statusText: response.statusText
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[Voice Test] ❌ API Error:', errorData);
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      const audioBlob = await response.blob();
      if (audioBlob.size === 0) {
        throw new Error("Received empty audio data");
      }

      console.log('[Voice Test] ✅ Audio received:', {
        size: audioBlob.size,
        type: audioBlob.type
      });

      const audioUrl = URL.createObjectURL(new Blob([audioBlob], { type: 'audio/mpeg' }));
      currentBlobUrlRef.current = audioUrl;

      const audio = new Audio();
      currentAudioRef.current = audio;

      audio.onerror = () => {
        console.error("[Voice Test] Audio error");
        setPlayingVoice(null);
        toast({
          title: "Audio Error",
          description: "Failed to play audio preview",
          variant: "destructive"
        });
      };
      
      audio.onended = () => {
        setPlayingVoice(null);
        if (currentBlobUrlRef.current) {
          URL.revokeObjectURL(currentBlobUrlRef.current);
          currentBlobUrlRef.current = null;
        }
        currentAudioRef.current = null;
      };

      audio.src = audioUrl;
      await audio.play();

    } catch (error) {
      console.error("[Voice Test] Error:", error);
      setPlayingVoice(null);
      
      let errorMessage = "Failed to test voice";
      if (error instanceof Error) {
        if (error.message.includes("not authenticated")) {
          errorMessage = "Authentication required. Please refresh the page.";
        } else if (error.message.includes("Premium") || error.message.includes("subscription")) {
          errorMessage = "ElevenLabs TTS requires Premium subscription";
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const handleCreateProfile = async () => {
    if (!editFormVoiceId || !editFormVoiceId.trim()) {
      toast({
        title: "Validation Error",
        description: "Voice ID is required",
        variant: "destructive"
      });
      return;
    }

    if (!editFormVoiceName || !editFormVoiceName.trim()) {
      toast({
        title: "Validation Error",
        description: "Voice Name is required",
        variant: "destructive"
      });
      return;
    }

    try {
      setSavingVoice(true);
      
      console.log('[Voice Management] 🆕 Creating new profile:', {
        language: selectedLanguage,
        gender: selectedGender,
        voice_id: editFormVoiceId,
        voice_name: editFormVoiceName,
        voice_description: editFormDescription
      });

      const { data, error } = await supabase
        .from("voice_profiles")
        .insert({
          language: selectedLanguage,
          gender: selectedGender,
          voice_id: editFormVoiceId.trim(),
          voice_name: editFormVoiceName.trim(),
          voice_description: editFormDescription?.trim() || null,
          agent_id: editFormAgentId?.trim() || null,
          is_active: true
        })
        .select()
        .single();

      if (error) {
        console.error('[Voice Management] ❌ Create error:', error);
        throw error;
      }

      console.log('[Voice Management] ✅ Profile created:', data);

      toast({
        title: "Success",
        description: "Voice profile created successfully",
      });

      await loadData();
      setCreatingProfile(false);
      setEditFormVoiceId("");
      setEditFormVoiceName("");
      setEditFormDescription("");
      setEditFormAgentId("");

    } catch (error) {
      console.error("[Voice Management] ❌ Error creating profile:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create voice profile",
        variant: "destructive"
      });
    } finally {
      setSavingVoice(false);
    }
  };

  const handleStartCreate = () => {
    setCreatingProfile(true);
    setEditFormVoiceId("");
    setEditFormVoiceName("");
    setEditFormDescription("");
    setEditFormAgentId("");
  };

  const handleCancelCreate = () => {
    setCreatingProfile(false);
    setEditFormVoiceId("");
    setEditFormVoiceName("");
    setEditFormDescription("");
    setEditFormAgentId("");
  };

  const renderVoiceCard = () => {
    const profile = getVoiceProfile(selectedLanguage, selectedGender);
    const isEditing = editingVoice === profile?.id;
    const isPlaying = playingVoice === profile?.id;

    if (!profile) {
      if (creatingProfile) {
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="border-2 border-green-300 dark:border-green-700">
              <CardHeader>
                <CardTitle className="text-xl mb-1">
                  Create New Voice Profile
                </CardTitle>
                <CardDescription>
                  {selectedLanguage.toUpperCase()} • {selectedGender}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Voice ID *</Label>
                    <Input
                      value={editFormVoiceId}
                      onChange={(e) => setEditFormVoiceId(e.target.value)}
                      placeholder="ElevenLabs Voice ID"
                      className="mt-1"
                      autoComplete="off"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Get this from your ElevenLabs Voice Library
                    </p>
                  </div>
                  
                  <div>
                    <Label className="text-xs text-muted-foreground">Voice Name *</Label>
                    <Input
                      value={editFormVoiceName}
                      onChange={(e) => setEditFormVoiceName(e.target.value)}
                      placeholder="e.g., Sarah"
                      className="mt-1"
                      autoComplete="off"
                    />
                  </div>
                  
                  <div>
                    <Label className="text-xs text-muted-foreground">Description</Label>
                    <Textarea
                      value={editFormDescription}
                      onChange={(e) => {
                        console.log('[Voice Management] Description input changed:', e.target.value);
                        setEditFormDescription(e.target.value);
                      }}
                      placeholder="Describe the voice characteristics..."
                      rows={2}
                      className="mt-1"
                      autoComplete="off"
                    />
                  </div>
                  
                  <div>
                    <Label className="text-xs text-muted-foreground">ElevenLabs Agent ID (Optional)</Label>
                    <Input
                      value={editFormAgentId}
                      onChange={(e) => {
                        console.log('[Voice Management] Agent ID input changed:', e.target.value);
                        setEditFormAgentId(e.target.value);
                      }}
                      placeholder="For conversational AI (optional)"
                      className="mt-1"
                      autoComplete="off"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Optional: Use ElevenLabs Conversational AI agent for natural conversations
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={handleTestVoiceId}
                    variant="outline"
                    size="sm"
                    disabled={testingVoiceId || !editFormVoiceId.trim()}
                  >
                    {testingVoiceId ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-1" />
                        Test Voice ID
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={handleCreateProfile}
                    size="sm"
                    className="flex-1"
                    disabled={savingVoice}
                  >
                    {savingVoice ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-1" />
                        Create Profile
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={handleCancelCreate}
                    variant="outline"
                    size="sm"
                    disabled={savingVoice}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      }

      return (
        <Card className="border-2 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-3 opacity-50" />
            <h3 className="font-semibold text-lg mb-1">No Voice Configured</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create a voice profile for this combination
            </p>
            <Badge variant="outline" className="text-xs mb-4">
              {selectedLanguage.toUpperCase()} • {selectedGender}
            </Badge>
            <Button onClick={handleStartCreate} size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Create Profile
            </Button>
          </CardContent>
        </Card>
      );
    }

    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="border-2 border-blue-300 dark:border-blue-700">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-xl mb-1">
                  {profile.voice_name || "Unnamed Voice"}
                </CardTitle>
                <CardDescription>
                  {profile.voice_description || "No description provided"}
                </CardDescription>
              </div>
              {profile.is_active && (
                <Badge variant="default">
                  <Check className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {isEditing ? (
              <>
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                  <Badge variant="outline" className="text-xs font-mono">
                    {profile.voice_id}
                  </Badge>
                  {profile.agent_id && (
                    <Badge variant="outline" className="text-xs font-mono bg-purple-50 dark:bg-purple-950">
                      🤖 {profile.agent_id}
                    </Badge>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={handleTestVoiceId}
                    variant="outline"
                    size="sm"
                    disabled={testingVoiceId || !editFormVoiceId.trim()}
                  >
                    {testingVoiceId ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-1" />
                        Test Voice ID
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={() => profile && handleSaveVoice(profile.id)}
                    size="sm"
                    className="flex-1"
                    disabled={savingVoice}
                  >
                    {savingVoice ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-1" />
                        Save
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={handleCancelEditVoice}
                    variant="outline"
                    size="sm"
                    disabled={savingVoice}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                  <Badge variant="outline" className="text-xs font-mono">
                    {profile.voice_id}
                  </Badge>
                  {profile.agent_id && (
                    <Badge variant="outline" className="text-xs font-mono bg-purple-50 dark:bg-purple-950">
                      🤖 {profile.agent_id}
                    </Badge>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={() => {
                      console.log('[Voice Management] 🎯 Preview button clicked for:', {
                        profileId: profile.id,
                        voiceId: profile.voice_id,
                        voiceName: profile.voice_name,
                        language: selectedLanguage,
                        gender: selectedGender
                      });
                      handleTestVoice(profile.id, profile.voice_id, profile.voice_name || "Voice");
                    }}
                    variant={isPlaying ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-4 w-4 mr-1" />
                        Playing...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-1" />
                        Preview
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={() => handleEditVoice(profile)}
                    variant="ghost"
                    size="sm"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  const renderContextCard = (context: typeof CONTEXTS[0]) => {
    const setting = getContextSetting(context.value);
    const isEditing = editingContext === setting?.id;
    const profile = getVoiceProfile(selectedLanguage, selectedGender);

    if (!setting) {
      return (
        <Card className={`border-2 border-dashed ${context.borderColor}`}>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-3 opacity-50" />
            <h3 className="font-semibold text-lg mb-1">No Settings Configured</h3>
            <p className="text-sm text-muted-foreground">
              This context needs to be set up
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className={`border-2 ${context.borderColor} bg-gradient-to-br ${context.gradient}`}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">{context.icon}</span>
                  <CardTitle className="text-lg">{context.label}</CardTitle>
                </div>
                <CardDescription className="text-xs">
                  {context.description}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {isEditing ? (
              <>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm">Preview Text (Optional)</Label>
                    <Textarea
                      value={contextEditForm.preview_text || ""}
                      onChange={(e) => setContextEditForm({ ...contextEditForm, preview_text: e.target.value })}
                      placeholder="Custom text for testing this context (leave empty to use default language text)"
                      rows={2}
                      className="mt-1"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Text used when testing voice with this context. Leave empty to use language-specific default.
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm">Speed: {contextEditForm.speed?.toFixed(2)}x</Label>
                    <Slider
                      value={[contextEditForm.speed || 1.0]}
                      onValueChange={([value]) => setContextEditForm({ ...contextEditForm, speed: value })}
                      min={0.25}
                      max={2.0}
                      step={0.05}
                      className="mt-2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      0.85x = slow/calm (meditation), 1.0x = normal, 1.1-1.2x = energetic (exercise)
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm">Stability: {contextEditForm.stability?.toFixed(2)}</Label>
                    <Slider
                      value={[contextEditForm.stability || 0.71]}
                      onValueChange={([value]) => setContextEditForm({ ...contextEditForm, stability: value })}
                      min={0}
                      max={1}
                      step={0.05}
                      className="mt-2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Higher = more consistent/calm (0.75-0.85 for meditation)
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm">Similarity Boost: {contextEditForm.similarity_boost?.toFixed(2)}</Label>
                    <Slider
                      value={[contextEditForm.similarity_boost || 0.85]}
                      onValueChange={([value]) => setContextEditForm({ ...contextEditForm, similarity_boost: value })}
                      min={0}
                      max={1}
                      step={0.05}
                      className="mt-2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      How closely to match the original voice (0.8-0.9 recommended)
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm">Style/Expressiveness: {contextEditForm.style?.toFixed(2)}</Label>
                    <Slider
                      value={[contextEditForm.style || 0.0]}
                      onValueChange={([value]) => setContextEditForm({ ...contextEditForm, style: value })}
                      min={0}
                      max={1}
                      step={0.05}
                      className="mt-2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Lower = calm/steady (0.0-0.2 for meditation), Higher = expressive/energetic
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm">Tone Instruction</Label>
                    <Textarea
                      value={contextEditForm.tone_instruction || ""}
                      onChange={(e) => setContextEditForm({ ...contextEditForm, tone_instruction: e.target.value })}
                      placeholder="e.g., 'Speak very slowly and calmly with gentle pauses'"
                      rows={3}
                      className="mt-1"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Text instruction prepended to content. The TTS service automatically adds pauses for meditation.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={() => handleSaveContext(setting.id)}
                    size="sm"
                    className="flex-1"
                  >
                    <Save className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                  <Button 
                    onClick={handleCancelEditContext}
                    variant="outline"
                    size="sm"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2 text-sm">
                  {setting.preview_text && (
                    <div className="pb-2 border-b">
                      <span className="text-muted-foreground text-xs">Preview Text:</span>
                      <p className="text-xs mt-1 italic">
                        "{setting.preview_text}"
                      </p>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Speed:</span>
                    <span className="font-medium">{setting.speed.toFixed(2)}x</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Stability:</span>
                    <span className="font-medium">{setting.stability.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Similarity:</span>
                    <span className="font-medium">{setting.similarity_boost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Style:</span>
                    <span className="font-medium">{setting.style.toFixed(2)}</span>
                  </div>
                  {setting.tone_instruction && (
                    <div className="pt-2 border-t">
                      <span className="text-muted-foreground text-xs">Tone Instruction:</span>
                      <p className="text-xs mt-1 italic">
                        "{setting.tone_instruction}"
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  {profile && (
                    <Button 
                      onClick={() => handleTestVoice(profile.id, profile.voice_id, profile.voice_name || "Voice", context.value)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Volume2 className="h-4 w-4 mr-1" />
                      Test with Context
                    </Button>
                  )}
                  <Button 
                    onClick={() => handleEditContext(setting)}
                    variant="ghost"
                    size="sm"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <ProtectedRoute requireAdmin>
      <AppLayout>
        <div className="container mx-auto py-8 px-4 max-w-6xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              Voice Management
            </h1>
            <p className="text-muted-foreground">
              Configure voice profiles and context-specific settings (speed, tone, stability)
            </p>
          </div>

          <Tabs value={selectedLanguage} onValueChange={setSelectedLanguage} className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
              {LANGUAGES.map((lang) => (
                <TabsTrigger 
                  key={lang.code} 
                  value={lang.code}
                  className="text-base"
                >
                  <span className="mr-2">{lang.flag}</span>
                  {lang.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {LANGUAGES.map((lang) => (
              <TabsContent key={lang.code} value={lang.code} className="space-y-6">
                {loading ? (
                  <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-gray-100"></div>
                    <p className="text-muted-foreground mt-4">Loading configurations...</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-center gap-2 p-2 bg-muted/50 rounded-lg w-fit mx-auto">
                      {GENDERS.map((gender) => (
                        <Button
                          key={gender.value}
                          onClick={() => setSelectedGender(gender.value as "male" | "female")}
                          variant={selectedGender === gender.value ? "default" : "ghost"}
                          size="sm"
                          className="min-w-[100px]"
                        >
                          <span className="mr-2">{gender.icon}</span>
                          {gender.label}
                        </Button>
                      ))}
                    </div>

                    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "voices" | "contexts")} className="space-y-6">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="voices">
                          <Sparkles className="h-4 w-4 mr-2" />
                          Voice Profile
                        </TabsTrigger>
                        <TabsTrigger value="contexts">
                          <Settings className="h-4 w-4 mr-2" />
                          Context Settings
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="voices">
                        {renderVoiceCard()}
                        
                        <Card className="border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 mt-6">
                          <CardContent className="py-4">
                            <div className="flex gap-3">
                              <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                              <div>
                                <h4 className="font-semibold text-sm mb-1">Voice Profile Tips</h4>
                                <ul className="text-xs text-muted-foreground space-y-1">
                                  <li>• One voice per language+gender combination</li>
                                  <li>• Preview uses language-specific text to test accent/pronunciation</li>
                                  <li>• Better default settings (stability: 0.71, similarity: 0.85) preserve voice characteristics</li>
                                  <li>• Context adjustments (speed, tone) are configured in the "Context Settings" tab</li>
                                  <li>• Get voice IDs from your ElevenLabs Voice Library</li>
                                </ul>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </TabsContent>

                      <TabsContent value="contexts">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {CONTEXTS.map((context) => (
                            <div key={context.value}>
                              {renderContextCard(context)}
                            </div>
                          ))}
                        </div>

                        <Card className="border-purple-200 dark:border-purple-900 bg-purple-50/50 dark:bg-purple-950/20 mt-6">
                          <CardContent className="py-4">
                            <div className="flex gap-3">
                              <Settings className="h-5 w-5 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
                              <div>
                                <h4 className="font-semibold text-sm mb-1">Context Settings Guide</h4>
                                <ul className="text-xs text-muted-foreground space-y-1">
                                  <li>• <strong>Speed:</strong> 0.85x (meditation), 1.0x (general), 1.1-1.2x (exercise)</li>
                                  <li>• <strong>Stability:</strong> High (0.75-0.85) for calm, Medium (0.5-0.6) for conversational</li>
                                  <li>• <strong>Similarity:</strong> Keep high (0.8-0.9) to preserve original voice</li>
                                  <li>• <strong>Style:</strong> Low (0.0-0.2) for calm, Higher (0.6-0.7) for energetic</li>
                                  <li>• <strong>Preview Text:</strong> Set custom text for testing each context</li>
                                  <li>• <strong>Tone Instructions:</strong> Prepended to content for guidance</li>
                                </ul>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </TabsContent>
                    </Tabs>
                  </>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}