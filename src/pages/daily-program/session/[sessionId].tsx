import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Home, Send, Sparkles, Loader2, Volume2, VolumeX, Settings } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { pipelineFlowService, type PipelineSession, type Pipeline } from "@/services/pipelineFlowService";
import { hybridTtsService, TTSPreferences } from "@/services/hybridTtsService";
import { VoiceVisualizer } from "@/components/chat/VoiceVisualizer";
import { profileService } from "@/services/profileService";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { contentTranslationService } from "@/services/contentTranslationService";
import { useI18n } from "@/contexts/I18nContext";

export default function PipelineSessionPage() {
  const router = useRouter();
  const { sessionId } = router.query;
  const { user, profile, loading: authLoading } = useUniversalAuth();
  const { language } = useI18n();
  
  const [session, setSession] = useState<PipelineSession | null>(null);
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [currentMessage, setCurrentMessage] = useState<string>("");
  const [optimisticStepIndex, setOptimisticStepIndex] = useState<number | null>(null);
  
  // Voice state
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [ttsPreferences, setTtsPreferences] = useState<TTSPreferences | null>(null);
  const [availableVoices, setAvailableVoices] = useState<Array<{ id: string; name: string }>>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);

  // Helper to resolve the current step from session + pipeline
  const getCurrentStep = (s?: PipelineSession | null, p?: Pipeline | null) => {
    const sessionRef = s ?? session;
    const pipelineRef = p ?? pipeline;
    if (!sessionRef || !pipelineRef) return null;

    // Use optimistic index if available (for instant UI updates)
    const index = optimisticStepIndex ?? sessionRef.current_step_index ?? 0;
    if (!pipelineRef.steps || index < 0 || index >= pipelineRef.steps.length) {
      return null;
    }

    return pipelineRef.steps[index];
  };

  // Load voice preference and TTS settings from user profile
  useEffect(() => {
    const loadTTSSettings = async () => {
      if (!user?.id) return;

      try {
        // Load voice enabled preference from localStorage
        const voiceEnabledStored = localStorage.getItem("journey_voice_enabled");
        setVoiceEnabled(voiceEnabledStored === "true");

        // Load TTS preferences from user profile
        const userPrefs = await profileService.getPreferences(user.id);
        const ttsSettings = userPrefs.tts as any; // Cast to any to avoid strict type errors
        
        if (ttsSettings) {
          const prefs: TTSPreferences = {
            provider: ttsSettings.provider || "browser",
            voiceGender: ttsSettings.voiceGender || "female",
            voiceName: ttsSettings.voiceName,
            speed: ttsSettings.rate || 0.95,
            volume: ttsSettings.volume || 0.95,
            pitch: ttsSettings.pitch || 1.0,
          };
          
          console.log("[Journey] Loaded TTS preferences:", prefs);
          setTtsPreferences(prefs);
        } else {
          // Fallback to browser TTS with female voice
          const fallbackPrefs: TTSPreferences = {
            provider: "browser",
            voiceGender: "female",
            speed: 0.95,
            volume: 0.95,
            pitch: 1.0,
          };
          console.log("[Journey] Using fallback TTS preferences");
          setTtsPreferences(fallbackPrefs);
        }
      } catch (error) {
        console.error("[Journey] Error loading TTS settings:", error);
        // Fallback
        setTtsPreferences({
          provider: "browser",
          voiceGender: "female",
          speed: 0.95,
          volume: 0.95,
        });
      }
    };

    loadTTSSettings();
  }, [user?.id]);

  // Load available voices when TTS preferences change
  useEffect(() => {
    const fetchVoices = async () => {
      if (!ttsPreferences || !voiceEnabled) {
        setAvailableVoices([]);
        return;
      }

      setLoadingVoices(true);
      try {
        let voices: Array<{ id: string; name: string }> = [];

        if (ttsPreferences.provider === "browser") {
          const browserVoices = window.speechSynthesis.getVoices();
          voices = browserVoices.map(v => ({ 
            id: v.name, 
            name: `${v.name} (${v.lang})` 
          }));

          // Handle voices not loaded yet
          if (voices.length === 0) {
            window.speechSynthesis.onvoiceschanged = () => {
              const updatedVoices = window.speechSynthesis.getVoices();
              setAvailableVoices(updatedVoices.map(v => ({ 
                id: v.name, 
                name: `${v.name} (${v.lang})` 
              })));
            };
          }
        } else if (ttsPreferences.provider === "openai") {
          voices = [
            { id: "alloy", name: "Alloy (Neutral)" },
            { id: "echo", name: "Echo (Male)" },
            { id: "fable", name: "Fable (Storyteller)" },
            { id: "onyx", name: "Onyx (Deep Male)" },
            { id: "nova", name: "Nova (Female)" },
            { id: "shimmer", name: "Shimmer (Expressive Female)" },
          ];
        } else if (ttsPreferences.provider === "elevenlabs") {
          const elevenVoices = await hybridTtsService.fetchElevenLabsVoices();
          voices = elevenVoices.map(v => ({ id: v.id, name: v.name }));
        }

        setAvailableVoices(voices);
      } catch (error) {
        console.error("[Journey] Error fetching voices:", error);
        setAvailableVoices([]);
      } finally {
        setLoadingVoices(false);
      }
    };

    fetchVoices();
  }, [ttsPreferences, voiceEnabled]);

  // Auto-speak when currentMessage changes (if voice is enabled)
  useEffect(() => {
    if (voiceEnabled && currentMessage && !processing && ttsPreferences) {
      speakMessage(currentMessage);
    }
  }, [currentMessage, voiceEnabled, processing, ttsPreferences]);

  // Listen for TTS events
  useEffect(() => {
    const handleTTSStart = () => setIsSpeaking(true);
    const handleTTSEnd = () => setIsSpeaking(false);

    if (typeof window !== "undefined") {
      window.addEventListener("tts:start", handleTTSStart);
      window.addEventListener("tts:end", handleTTSEnd);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("tts:start", handleTTSStart);
        window.removeEventListener("tts:end", handleTTSEnd);
      }
    };
  }, []);

  const speakMessage = async (text: string) => {
    if (!text || !voiceEnabled || !ttsPreferences) return;
    
    try {
      console.log("[Journey Voice] Speaking with preferences:", ttsPreferences);
      await hybridTtsService.speak(text, ttsPreferences, "meditation");
    } catch (error) {
      console.error("[Journey Voice] Error speaking message:", error);
    }
  };

  const toggleVoice = () => {
    const newValue = !voiceEnabled;
    setVoiceEnabled(newValue);
    
    // Save preference to localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem("journey_voice_enabled", String(newValue));
    }

    // Stop speaking if turning off
    if (!newValue) {
      hybridTtsService.stop();
      setIsSpeaking(false);
    } else if (currentMessage && ttsPreferences) {
      // Start speaking current message if turning on
      speakMessage(currentMessage);
    }
  };

  const changeVoice = async (voiceId: string) => {
    if (!ttsPreferences) return;

    const updatedPrefs: TTSPreferences = {
      ...ttsPreferences,
      voiceName: voiceId,
    };

    setTtsPreferences(updatedPrefs);

    // Save to user profile
    if (user?.id) {
      try {
        await profileService.updatePreferences(user.id, {
          tts: {
            enabled: true,
            provider: updatedPrefs.provider as any, // Cast to any to support openai-hd
            voiceGender: updatedPrefs.voiceGender,
            voiceName: voiceId,
            rate: updatedPrefs.speed,
            volume: updatedPrefs.volume,
            pitch: updatedPrefs.pitch,
          } as any // Cast object to any to avoid missing property errors in profileService types
        });
        console.log("[Journey] Voice preference saved:", voiceId);
      } catch (error) {
        console.error("[Journey] Error saving voice preference:", error);
      }
    }

    // Re-speak current message with new voice
    if (voiceEnabled && currentMessage) {
      hybridTtsService.stop();
      setTimeout(() => speakMessage(currentMessage), 100);
    }
  };

  const playGuidance = async (text: string) => {
    if (!user) return;
    
    try {
      const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
      await hybridTtsService.speak(text, prefs, "general");
    } catch (error) {
      console.error("Guidance playback failed:", error);
    }
  };

  useEffect(() => {
    if (sessionId && typeof sessionId === "string" && user?.id) {
      loadSession(sessionId);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [sessionId, user?.id, authLoading]);

  const loadSession = async (id: string) => {
    try {
      setLoading(true);

      const sessionData = await pipelineFlowService.getSession(id);

      if (!sessionData || sessionData.user_id !== user?.id) {
        router.push("/");
        return;
      }

      setSession(sessionData);

      if (sessionData.completed_at) {
        router.push(`/daily-program/session/${id}/complete`);
        return;
      }

      let pipelineData = await pipelineFlowService.getPipeline(
        sessionData.pipeline_id
      );
      
      if (!pipelineData) {
        router.push("/");
        return;
      }

      // Apply translations to pipeline
      pipelineData = contentTranslationService.getTranslatedPipeline(pipelineData, language) as any;

      setPipeline(pipelineData);

      // Show initial message for current step
      if (!currentMessage) {
        const currentStep = getCurrentStep(sessionData, pipelineData);
        if (currentStep) {
          const initialMessage =
            currentStep.instructions ||
            currentStep.ai_prompt ||
            `Step ${currentStep.order}: ${currentStep.name}`;
          setCurrentMessage(initialMessage);
        }
      }
    } catch (error) {
      console.error("[SessionPage] Error loading session:", error);
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleUserInput = async () => {
    if (!session || !pipeline || processing) return;

    const step = getCurrentStep();
    if (!step) return;

    // Stop any current speech when moving to next step
    hybridTtsService.stop();
    setIsSpeaking(false);

    try {
      setProcessing(true);

      const trimmedInput = userInput.trim();
      const needsInput =
        step.type === "journaling" ||
        step.type === "reflection" ||
        step.type === "action_planning" ||
        step.type === "gratitude";

      if (needsInput && !trimmedInput) {
        setProcessing(false);
        return;
      }

      const context: any = {};
      if (needsInput) {
        context.entry = trimmedInput;
      } else if (trimmedInput) {
        context.focus = trimmedInput;
      }

      // Clear input immediately for instant feedback
      setUserInput("");

      // Calculate next step BEFORE executing (for optimistic update)
      const currentIndex = session.current_step_index ?? 0;
      const nextIndex = currentIndex + 1;
      const nextStep = pipeline.steps[nextIndex];

      // OPTIMISTIC UPDATE: Immediately show next step in UI
      if (nextStep) {
        setOptimisticStepIndex(nextIndex);
        
        // Preload next step's message immediately for instant transition
        const nextStepMessage =
          nextStep.instructions ||
          nextStep.ai_prompt ||
          `Step ${nextStep.order}: ${nextStep.name}`;
        setCurrentMessage(nextStepMessage);
      } else {
        // Last step - show completion message
        setCurrentMessage("Great work! Completing your journey...");
      }

      // Execute step in background (no UI blocking)
      const result = await pipelineFlowService.executeStep(
        session.id,
        step.id,
        context
      );

      // Update session state locally (no full reload needed)
      setSession(prev => prev ? {
        ...prev,
        current_step_index: result.currentStepIndex ?? nextIndex,
        current_step_id: result.nextStepId ?? null,
        state: {
          ...prev.state,
          completed_steps: [...(prev.state?.completed_steps || []), step.id],
        }
      } : null);

      // Clear optimistic state now that real data is loaded
      setOptimisticStepIndex(null);

      // Set processing to false first, then update message so auto-speak can fire
      setProcessing(false);

      // Update with AI-generated response if available (overrides preloaded message)
      if (result.message && result.message !== currentMessage) {
        setCurrentMessage(result.message);
      }

      // Handle journey completion
      if (!result.nextStepId) {
        // Small delay to show completion message before redirect
        setTimeout(() => {
          router.push(`/daily-program/session/${session.id}/complete`);
        }, 1500);
      }
    } catch (error) {
      console.error("[SessionPage] Error processing step:", error);
      // Revert optimistic update on error
      setOptimisticStepIndex(null);
      setProcessing(false);
      alert("Failed to process step. Please try again.");
    }
  };

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary/20 border-t-primary mx-auto"></div>
              <Sparkles className="h-6 w-6 text-primary absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>
            <p className="text-muted-foreground animate-pulse">Loading your practice...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!session || !pipeline) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <p className="text-lg font-semibold">Session not found.</p>
            <p className="text-muted-foreground">The session may have been completed or is invalid.</p>
            <Button onClick={() => router.push("/")}><Home className="h-4 w-4 mr-2" />Return Home</Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const currentStep = getCurrentStep();
  const totalSteps = pipeline.steps?.length || 0;
  const currentIndex = optimisticStepIndex ?? session.current_step_index ?? 0;
  const progress = totalSteps ? ((currentIndex) / totalSteps) * 100 : 0;

  const showInputArea =
    currentStep &&
    (currentStep.type === "journaling" ||
      currentStep.type === "reflection" ||
      currentStep.type === "action_planning" ||
      currentStep.type === "gratitude");

  const currentVoice = availableVoices.find(v => v.id === ttsPreferences?.voiceName);

  return (
    <AppLayout>
      <div className="container max-w-3xl mx-auto px-4 py-8 flex flex-col h-[calc(100vh-80px)]">
        <header className="space-y-4 mb-6">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => router.push("/")}>
              <Home className="h-4 w-4 mr-2" />
              Exit Journey
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant={voiceEnabled ? "default" : "outline"}
                size="icon"
                onClick={toggleVoice}
                title={voiceEnabled ? "Disable voice narration" : "Enable voice narration"}
                className="transition-all duration-200"
              >
                {voiceEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </Button>
              
              {/* Voice Selection Dropdown */}
              {voiceEnabled && ttsPreferences && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" disabled={loadingVoices}>
                      {loadingVoices ? (
                        <Loader2 className="h-3 w-3 animate-spin mr-2" />
                      ) : (
                        <Settings className="h-3 w-3 mr-2" />
                      )}
                      <span className="hidden sm:inline">
                        {currentVoice?.name.split("(")[0].trim() || "Select Voice"}
                      </span>
                      <span className="sm:hidden">Voice</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      {ttsPreferences.provider === "browser" && "Browser Voices"}
                      {ttsPreferences.provider === "openai" && "OpenAI Voices"}
                      {ttsPreferences.provider === "elevenlabs" && "ElevenLabs Voices"}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {availableVoices.length === 0 ? (
                      <div className="px-2 py-1.5 text-sm text-muted-foreground">
                        {loadingVoices ? "Loading voices..." : "No voices available"}
                      </div>
                    ) : (
                      availableVoices.map((voice) => (
                        <DropdownMenuItem
                          key={voice.id}
                          onClick={() => changeVoice(voice.id)}
                          className={ttsPreferences.voiceName === voice.id ? "bg-accent" : ""}
                        >
                          {voice.name}
                        </DropdownMenuItem>
                      ))
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <Badge variant="secondary" className="transition-all duration-300">
                Step {currentIndex + 1} of {totalSteps}
              </Badge>
            </div>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">{pipeline.name}</h1>
            <p className="text-sm text-muted-foreground">{pipeline.description}</p>
            <Progress value={progress} className="h-2 transition-all duration-500" />
          </div>
          
          {/* Voice Visualizer */}
          {voiceEnabled && isSpeaking && (
            <div className="animate-in fade-in-50 duration-300">
              <VoiceVisualizer active={true} bars={20} height={24} />
            </div>
          )}
        </header>

        <main className="flex-grow overflow-y-auto pr-4 -mr-4 space-y-6">
          {currentStep && (
            <div className="space-y-4 animate-in fade-in-50 duration-500">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 border-2 border-primary/50">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-brand-gradient text-white">
                    <Sparkles className="h-5 w-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Current Step
                  </p>
                  <h2 className="text-xl font-semibold">{currentStep.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {currentStep.instructions}
                  </p>
                </div>
              </div>

              {currentMessage && (
                <div className="ml-12 mt-2 rounded-xl px-4 py-3 bg-muted animate-in slide-in-from-left-5 duration-300">
                  <p className="text-sm whitespace-pre-wrap">{currentMessage}</p>
                </div>
              )}

              {/* Only show processing indicator when there's no message to display */}
              {processing && !currentMessage && (
                <div className="ml-12 mt-2 rounded-xl px-4 py-3 bg-muted animate-pulse">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing your input...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
        
        {currentStep && (
          <footer className="pt-6 border-t">
            {showInputArea && (
              <div className="relative">
                <Textarea
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="Share your reflection..."
                  className="pr-12 resize-none transition-all duration-200"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleUserInput();
                    }
                  }}
                  disabled={processing}
                />
                <Button
                  size="icon"
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-all duration-200"
                  onClick={handleUserInput}
                  disabled={processing || (!userInput.trim() && showInputArea)}
                >
                  {processing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            )}
            {!showInputArea && (
              <div className="text-center">
                <Button 
                  onClick={handleUserInput} 
                  disabled={processing}
                  className="min-w-32 transition-all duration-200"
                >
                  {processing ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing
                    </span>
                  ) : (
                    "Continue"
                  )}
                </Button>
              </div>
            )}
          </footer>
        )}
      </div>
    </AppLayout>
  );
}