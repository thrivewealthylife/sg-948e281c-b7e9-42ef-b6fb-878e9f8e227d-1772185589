import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { Play, Pause, Save, X, Edit2, Sparkles, Heart, Check, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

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
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "ar", name: "العربية", flag: "🇸🇦" }
];

const CONTEXTS = [
  { 
    value: "meditation", 
    label: "Meditation Voice",
    icon: "🧘",
    description: "Calm and soothing voice for guided meditation sessions",
    gradient: "from-purple-500/10 to-blue-500/10",
    borderColor: "border-purple-300 dark:border-purple-700"
  },
  { 
    value: "general", 
    label: "Conversation Voice",
    icon: "💬",
    description: "Friendly voice for general coaching conversations",
    gradient: "from-blue-500/10 to-cyan-500/10",
    borderColor: "border-blue-300 dark:border-blue-700"
  }
];

const GENDERS = [
  { value: "female", label: "Female", icon: "👩" },
  { value: "male", label: "Male", icon: "👨" }
];

export default function VoiceManagementPage() {
  const [voiceConfigs, setVoiceConfigs] = useState<VoiceConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [selectedGender, setSelectedGender] = useState<"male" | "female">("female");
  const [editingVoice, setEditingVoice] = useState<string | null>(null);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  // Edit form state
  const [editForm, setEditForm] = useState({
    voice_id: "",
    voice_name: "",
    voice_description: ""
  });

  useEffect(() => {
    loadVoiceConfigs();
  }, []);

  useEffect(() => {
    // Cleanup audio on unmount
    return () => {
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.src = "";
      }
    };
  }, [currentAudio]);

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

  const getVoiceConfig = (language: string, gender: string, context: string): VoiceConfig | null => {
    return voiceConfigs.find(
      (v) => v.language === language && v.gender === gender && v.context === context
    ) || null;
  };

  const handleSave = async (voiceId: string) => {
    try {
      const { error } = await supabase
        .from("voice_configurations")
        .update({
          voice_id: editForm.voice_id,
          voice_name: editForm.voice_name,
          voice_description: editForm.voice_description,
          updated_at: new Date().toISOString()
        })
        .eq("id", voiceId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Voice configuration updated successfully",
      });

      setEditingVoice(null);
      loadVoiceConfigs();
    } catch (error) {
      console.error("Error saving voice config:", error);
      toast({
        title: "Error",
        description: "Failed to save voice configuration",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (config: VoiceConfig) => {
    setEditingVoice(config.id);
    setEditForm({
      voice_id: config.voice_id,
      voice_name: config.voice_name || "",
      voice_description: config.voice_description || ""
    });
  };

  const handleCancelEdit = () => {
    setEditingVoice(null);
    setEditForm({
      voice_id: "",
      voice_name: "",
      voice_description: ""
    });
  };

  const handleTestVoice = async (configId: string, voiceId: string, voiceName: string) => {
    try {
      // Stop current audio if playing
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.src = "";
        setCurrentAudio(null);
      }

      // If clicking the same voice that's playing, just stop it
      if (playingVoice === configId) {
        setPlayingVoice(null);
        return;
      }

      setPlayingVoice(configId);

      const testText = `Hello, I'm ${voiceName}. I'm here to support you on your transformation journey with Thrive Wealthy Life.`;

      // Get auth token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      console.log('[Voice Test] 📤 Sending request:', { 
        voiceId, 
        voiceName,
        textLength: testText.length
      });

      const response = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          text: testText,
          voice_id: voiceId
        })
      });

      console.log('[Voice Test] 📥 Response status:', response.status);
      console.log('[Voice Test] 📥 Response headers:', {
        contentType: response.headers.get('content-type'),
        contentLength: response.headers.get('content-length')
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("[Voice Test] ❌ API error:", errorData);
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      // Get audio blob from response
      const audioBlob = await response.blob();
      console.log('[Voice Test] 🎵 Audio blob created:', { 
        size: audioBlob.size, 
        type: audioBlob.type 
      });

      // Validate blob
      if (audioBlob.size === 0) {
        throw new Error("Received empty audio data");
      }

      // Log first few bytes to verify it's valid audio data
      const firstBytes = await audioBlob.slice(0, 4).arrayBuffer();
      const headerBytes = new Uint8Array(firstBytes);
      console.log('[Voice Test] 🔍 Audio header bytes:', Array.from(headerBytes).map(b => b.toString(16).padStart(2, '0')).join(' '));

      // Create audio element FIRST (before blob URL)
      const audio = new Audio();
      
      // Create blob URL with correct MIME type
      const audioUrl = URL.createObjectURL(new Blob([audioBlob], { type: 'audio/mpeg' }));
      console.log('[Voice Test] 🔗 Blob URL created:', audioUrl);

      // Store audio element immediately to prevent cleanup
      setCurrentAudio(audio);

      // Set up all event handlers BEFORE setting src
      audio.onerror = (e) => {
        console.error("[Voice Test] ❌ Audio playback error:", {
          error: audio.error,
          code: audio.error?.code,
          message: audio.error?.message,
          networkState: audio.networkState,
          readyState: audio.readyState,
          src: audio.src,
          currentSrc: audio.currentSrc
        });
        
        setPlayingVoice(null);
        setCurrentAudio(null);
        URL.revokeObjectURL(audioUrl);
        
        // Get human-readable error message
        let errorMessage = "Failed to play audio preview";
        if (audio.error) {
          switch (audio.error.code) {
            case MediaError.MEDIA_ERR_ABORTED:
              errorMessage = "Audio playback was aborted";
              break;
            case MediaError.MEDIA_ERR_NETWORK:
              errorMessage = "Network error while loading audio";
              break;
            case MediaError.MEDIA_ERR_DECODE:
              errorMessage = "Audio format not supported or corrupted. Check ElevenLabs API response.";
              break;
            case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
              errorMessage = "Audio format not supported by browser";
              break;
          }
        }
        
        toast({
          title: "Audio Error",
          description: errorMessage,
          variant: "destructive"
        });
      };
      
      audio.onended = () => {
        console.log('[Voice Test] ✅ Audio playback completed');
        setPlayingVoice(null);
        setCurrentAudio(null);
        URL.revokeObjectURL(audioUrl);
      };

      audio.oncanplaythrough = () => {
        console.log('[Voice Test] ✅ Audio ready to play');
      };

      audio.onloadedmetadata = () => {
        console.log('[Voice Test] 📊 Audio metadata loaded:', {
          duration: audio.duration,
          readyState: audio.readyState
        });
      };

      // Now set source and load
      console.log('[Voice Test] 🎬 Setting audio source...');
      audio.src = audioUrl;
      
      // Load the audio
      audio.load();

      // Wait for audio to be ready and play
      console.log('[Voice Test] ▶️ Starting playback...');
      
      // Use canplay event to ensure audio is ready
      await new Promise<void>((resolve, reject) => {
        let playAttempted = false;

        const tryPlay = async () => {
          if (playAttempted) return;
          playAttempted = true;

          try {
            console.log('[Voice Test] 🎵 Attempting play with readyState:', audio.readyState);
            await audio.play();
            console.log('[Voice Test] ✅ Audio playing successfully');
            resolve();
          } catch (playError) {
            console.error('[Voice Test] ❌ Play error:', playError);
            reject(playError);
          }
        };

        // Try to play when ready
        if (audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
          tryPlay();
        } else {
          audio.addEventListener('canplay', tryPlay, { once: true });
        }

        // Timeout after 10 seconds
        setTimeout(() => {
          if (!playAttempted) {
            reject(new Error('Audio loading timeout'));
          }
        }, 10000);
      });

    } catch (error) {
      console.error("[Voice Test] ❌ Fatal error:", error);
      setPlayingVoice(null);
      setCurrentAudio(null);
      
      // Only show toast on actual errors
      let errorMessage = "Failed to test voice";
      if (error instanceof Error) {
        if (error.message.includes("not authenticated")) {
          errorMessage = "Authentication required. Please refresh the page.";
        } else if (error.message.includes("Premium") || error.message.includes("subscription")) {
          errorMessage = "ElevenLabs TTS requires Premium subscription";
        } else if (error.message.includes("timeout")) {
          errorMessage = "Audio loading timeout. The voice might be too slow to respond.";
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

  const renderVoiceCard = (context: typeof CONTEXTS[0]) => {
    const config = getVoiceConfig(selectedLanguage, selectedGender, context.value);
    const isEditing = editingVoice === config?.id;
    const isPlaying = playingVoice === config?.id;

    if (!config) {
      return (
        <Card className={`border-2 border-dashed ${context.borderColor} bg-gradient-to-br ${context.gradient}`}>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-3 opacity-50" />
            <h3 className="font-semibold text-lg mb-1">No Voice Configured</h3>
            <p className="text-sm text-muted-foreground mb-4">
              This combination needs to be set up in the database
            </p>
            <Badge variant="outline" className="text-xs">
              {selectedLanguage.toUpperCase()} • {selectedGender} • {context.value}
            </Badge>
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
        <Card className={`border-2 ${context.borderColor} bg-gradient-to-br ${context.gradient} hover:shadow-lg transition-shadow`}>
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
              {config.is_active && (
                <Badge variant="default" className="ml-2">
                  <Check className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {isEditing ? (
              <>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Voice ID</Label>
                    <Input
                      value={editForm.voice_id}
                      onChange={(e) => setEditForm({ ...editForm, voice_id: e.target.value })}
                      placeholder="ElevenLabs Voice ID"
                      className="mt-1"
                    />
                  </div>
                  
                  <div>
                    <Label className="text-xs text-muted-foreground">Voice Name</Label>
                    <Input
                      value={editForm.voice_name}
                      onChange={(e) => setEditForm({ ...editForm, voice_name: e.target.value })}
                      placeholder="e.g., Sarah - Calm & Soothing"
                      className="mt-1"
                    />
                  </div>
                  
                  <div>
                    <Label className="text-xs text-muted-foreground">Description</Label>
                    <Textarea
                      value={editForm.voice_description}
                      onChange={(e) => setEditForm({ ...editForm, voice_description: e.target.value })}
                      placeholder="Describe the voice characteristics..."
                      rows={2}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={() => handleSave(config.id)}
                    size="sm"
                    className="flex-1"
                  >
                    <Save className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                  <Button 
                    onClick={handleCancelEdit}
                    variant="outline"
                    size="sm"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-base mb-1 flex items-center gap-2">
                        {config.voice_name || "Unnamed Voice"}
                        {config.is_default && (
                          <Badge variant="secondary" className="text-xs">
                            <Sparkles className="h-3 w-3 mr-1" />
                            Default
                          </Badge>
                        )}
                      </h4>
                      {config.voice_description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {config.voice_description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                    <Badge variant="outline" className="text-xs font-mono">
                      {config.voice_id}
                    </Badge>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={() => handleTestVoice(config.id, config.voice_id, config.voice_name || "Voice")}
                    variant={isPlaying ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                    disabled={false}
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
                    onClick={() => handleEdit(config)}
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
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              Voice Management
            </h1>
            <p className="text-muted-foreground">
              Configure AI coach voices for different languages, genders, and contexts
            </p>
          </div>

          {/* Language Tabs */}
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
                    <p className="text-muted-foreground mt-4">Loading voice configurations...</p>
                  </div>
                ) : (
                  <>
                    {/* Gender Toggle */}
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

                    {/* Voice Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {CONTEXTS.map((context) => (
                        <div key={context.value}>
                          {renderVoiceCard(context)}
                        </div>
                      ))}
                    </div>

                    {/* Info Card */}
                    <Card className="border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20">
                      <CardContent className="py-4">
                        <div className="flex gap-3">
                          <Heart className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-semibold text-sm mb-1">Voice Configuration Tips</h4>
                            <ul className="text-xs text-muted-foreground space-y-1">
                              <li>• <strong>Meditation voices</strong> should be calm, slow-paced, and soothing</li>
                              <li>• <strong>Conversation voices</strong> should be friendly, warm, and engaging</li>
                              <li>• Test voices with real coaching scenarios before deploying</li>
                              <li>• Get voice IDs from your ElevenLabs Voice Library</li>
                            </ul>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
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