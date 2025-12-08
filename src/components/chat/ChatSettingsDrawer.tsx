import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Heart, Globe, Brain, RotateCcw } from "lucide-react";
import { ChatPreferences } from "@/hooks/useChatPreferences";

interface ChatSettingsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefs: ChatPreferences;
  setModel: (model: string) => void;
  setCustomModelId: (id: string) => void;
  setSystemPrompt: (prompt: string) => void;
  setTemperature: (temp: number) => void;
  setMaxTokens: (tokens: number) => void;
  setStreamingEnabled: (enabled: boolean) => void;
  setHandsFreeListening: (enabled: boolean) => void;
  setTapSuggestions: (enabled: boolean) => void;
  setToolbarEnabled: (enabled: boolean) => void;
  onReset: () => void;
  
  // NEW: Voice coaching props
  currentEmotion?: { emotion: string; confidence: number } | null;
  currentLanguage?: string;
  currentVoice?: { id: string; name: string; description: string; tone: string; gender: string };
  currentPillar?: { id: string; name: string; focusAreas: string[] };
  onVoiceChange?: (voiceId: string) => void;
  onLanguageChange?: (language: string) => void;
  onPillarChange?: (pillarId: string) => void;
  voicePersonas?: Record<string, any>;
  pillarContexts?: Record<string, any>;
}

export function ChatSettingsDrawer({
  open,
  onOpenChange,
  prefs,
  setModel,
  setCustomModelId,
  setSystemPrompt,
  setTemperature,
  setMaxTokens,
  setStreamingEnabled,
  setHandsFreeListening,
  setTapSuggestions,
  setToolbarEnabled,
  onReset,
  currentEmotion,
  currentLanguage = "en",
  currentVoice,
  currentPillar,
  onVoiceChange,
  onLanguageChange,
  onPillarChange,
  voicePersonas = {},
  pillarContexts = {},
}: ChatSettingsDrawerProps) {
  const getEmotionColor = () => {
    if (!currentEmotion) return "bg-slate-500";
    switch (currentEmotion.emotion) {
      case "happy": return "bg-yellow-500";
      case "excited": return "bg-orange-500";
      case "calm": return "bg-blue-500";
      case "sad": return "bg-indigo-500";
      case "anxious": return "bg-purple-500";
      case "stressed": return "bg-red-500";
      case "frustrated": return "bg-pink-500";
      default: return "bg-slate-500";
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>AI Coach Settings</SheetTitle>
          <SheetDescription>
            Customize your coaching experience and chat preferences
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 py-6">
          {/* VOICE COACHING SECTION */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">Voice Coaching</h3>
            </div>

            {/* Current State Indicators */}
            <div className="flex flex-wrap gap-2">
              {currentEmotion && (
                <Badge variant="secondary" className={`text-white ${getEmotionColor()}`}>
                  <Heart className="h-3 w-3 mr-1" />
                  {currentEmotion.emotion} ({Math.round(currentEmotion.confidence * 100)}%)
                </Badge>
              )}
              <Badge variant="secondary">
                <Globe className="h-3 w-3 mr-1" />
                {currentLanguage.toUpperCase()}
              </Badge>
              {currentPillar && (
                <Badge variant="secondary">
                  <Brain className="h-3 w-3 mr-1" />
                  {currentPillar.name}
                </Badge>
              )}
            </div>

            {/* Voice Persona Selection */}
            {onVoiceChange && currentVoice && Object.keys(voicePersonas).length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="voice-persona">Voice Persona</Label>
                <Select value={currentVoice.id} onValueChange={onVoiceChange}>
                  <SelectTrigger id="voice-persona">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(voicePersonas).map((voice: any) => (
                      <SelectItem key={voice.id} value={voice.id}>
                        {voice.name} - {voice.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Current: {currentVoice.tone} tone, {currentVoice.gender}
                </p>
              </div>
            )}

            {/* Language Selection */}
            {onLanguageChange && (
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select value={currentLanguage} onValueChange={onLanguageChange}>
                  <SelectTrigger id="language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="fr">Français</SelectItem>
                    <SelectItem value="es">Español</SelectItem>
                    <SelectItem value="ar">العربية</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Pillar Selection */}
            {onPillarChange && currentPillar && Object.keys(pillarContexts).length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="pillar">Coaching Pillar</Label>
                <Select value={currentPillar.id} onValueChange={onPillarChange}>
                  <SelectTrigger id="pillar">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(pillarContexts).map((pillar: any) => (
                      <SelectItem key={pillar.id} value={pillar.id}>
                        {pillar.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Focus: {currentPillar.focusAreas.join(", ")}
                </p>
              </div>
            )}
          </div>

          <Separator />

          {/* EXISTING CHAT SETTINGS */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Chat Preferences</h3>

            {/* Model Selection */}
            <div className="space-y-2">
              <Label htmlFor="model">AI Model</Label>
              <Select value={prefs.model} onValueChange={setModel}>
                <SelectTrigger id="model">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {/* GPT-5 Series - Latest & Recommended */}
                  <SelectItem value="gpt-5-mini">GPT-5 Mini (Recommended - $0.125/$1.00)</SelectItem>
                  <SelectItem value="gpt-5-nano">GPT-5 Nano (Ultra-cheap - $0.025/$0.20)</SelectItem>
                  <SelectItem value="gpt-5.1">GPT-5.1 (Latest - $0.625/$5.00)</SelectItem>
                  <SelectItem value="gpt-5">GPT-5 (Flagship - $0.625/$5.00)</SelectItem>
                  <SelectItem value="gpt-5-pro">GPT-5 Pro (Premium - $7.50/$60.00)</SelectItem>
                  
                  {/* Reasoning Models */}
                  <SelectItem value="o4-mini">o4-mini (Latest reasoning - $0.55/$2.20)</SelectItem>
                  <SelectItem value="o3-mini">o3-mini (Reasoning - $0.55/$2.20)</SelectItem>
                  <SelectItem value="o3">o3 (Deep reasoning - $1.00/$4.00)</SelectItem>
                  <SelectItem value="o1-mini">o1-mini (Original reasoning - $0.55/$2.20)</SelectItem>
                  <SelectItem value="o1">o1 (Advanced reasoning - $7.50/$30.00)</SelectItem>
                  
                  {/* GPT-4.1 Series */}
                  <SelectItem value="gpt-4.1-nano">GPT-4.1 Nano (Cheap - $0.05/$0.20)</SelectItem>
                  <SelectItem value="gpt-4.1-mini">GPT-4.1 Mini (Balanced - $0.20/$0.80)</SelectItem>
                  <SelectItem value="gpt-4.1">GPT-4.1 (Quality - $1.00/$4.00)</SelectItem>
                  
                  {/* GPT-4o Series (Legacy) */}
                  <SelectItem value="gpt-4o-mini">GPT-4o Mini (Legacy - $0.075/$0.30)</SelectItem>
                  <SelectItem value="gpt-4o">GPT-4o (Legacy - $1.25/$5.00)</SelectItem>
                  
                  {/* Custom */}
                  <SelectItem value="custom">Custom Model</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Standard pricing shown (per 1M tokens: input/output)
              </p>
            </div>

            {/* Custom Model ID */}
            {prefs.model === "custom" && (
              <div className="space-y-2">
                <Label htmlFor="custom-model">Custom Model ID</Label>
                <Input
                  id="custom-model"
                  value={prefs.customModelId}
                  onChange={(e) => setCustomModelId(e.target.value)}
                  placeholder="gpt-4-turbo-preview"
                />
              </div>
            )}

            {/* Temperature */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="temperature">Temperature</Label>
                <span className="text-xs text-muted-foreground">{prefs.temperature}</span>
              </div>
              <Slider
                id="temperature"
                value={[prefs.temperature]}
                onValueChange={([value]) => setTemperature(value)}
                min={0}
                max={2}
                step={0.1}
              />
            </div>

            {/* Max Tokens */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="max-tokens">Max Tokens</Label>
                <span className="text-xs text-muted-foreground">{prefs.maxTokens}</span>
              </div>
              <Slider
                id="max-tokens"
                value={[prefs.maxTokens]}
                onValueChange={([value]) => setMaxTokens(value)}
                min={500}
                max={4000}
                step={100}
              />
            </div>

            {/* Streaming */}
            <div className="flex items-center justify-between">
              <Label htmlFor="streaming">Streaming Responses</Label>
              <Switch
                id="streaming"
                checked={prefs.streamingEnabled}
                onCheckedChange={setStreamingEnabled}
              />
            </div>

            {/* Hands-Free Listening */}
            <div className="flex items-center justify-between">
              <Label htmlFor="hands-free">Hands-Free Listening</Label>
              <Switch
                id="hands-free"
                checked={prefs.handsFreeListening}
                onCheckedChange={setHandsFreeListening}
              />
            </div>

            {/* Tap Suggestions */}
            <div className="flex items-center justify-between">
              <Label htmlFor="tap-suggestions">Quick Exercise Buttons</Label>
              <Switch
                id="tap-suggestions"
                checked={prefs.tapSuggestions}
                onCheckedChange={setTapSuggestions}
              />
            </div>

            {/* Toolbar */}
            <div className="flex items-center justify-between">
              <Label htmlFor="toolbar">Show Toolbar</Label>
              <Switch
                id="toolbar"
                checked={prefs.toolbarEnabled}
                onCheckedChange={setToolbarEnabled}
              />
            </div>
          </div>

          <Separator />

          {/* Reset Button */}
          <Button onClick={onReset} variant="outline" className="w-full">
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
