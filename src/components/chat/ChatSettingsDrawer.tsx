
    import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
    import { Label } from "@/components/ui/label";
    import { Input } from "@/components/ui/input";
    import { Textarea } from "@/components/ui/textarea";
    import { Slider } from "@/components/ui/slider";
    import { Switch } from "@/components/ui/switch";
    import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
    import { Button } from "@/components/ui/button";
    import { Sparkles, RotateCcw } from "lucide-react";
    import type { ChatPreferences } from "@/hooks/useChatPreferences";

    export interface ChatSettingsDrawerProps {
      open: boolean;
      onOpenChange: (open: boolean) => void;
      prefs: {
        model: string;
        customModelId?: string;
        systemPrompt: string;
        temperature: number;
        maxTokens: number;
        streamingEnabled: boolean;
        handsFreeListening?: boolean;
        tapSuggestions?: boolean;
      };
      setModel: (v: string) => void;
      setCustomModelId: (v: string) => void;
      setSystemPrompt: (v: string) => void;
      setTemperature: (v: number) => void;
      setMaxTokens: (v: number) => void;
      setStreamingEnabled: (v: boolean) => void;
      setHandsFreeListening: (v: boolean) => void;
      onReset: () => void;
      setTapSuggestions: (v: boolean) => void;
      setToolbarEnabled: (v: boolean) => void;
    }

    const presetModels = [
      { id: "gpt-4o", label: "GPT‑4o (Multi-modal)" },
      { id: "gpt-4o-mini", label: "GPT‑4o mini (Fast, Cost‑effective)" },
      { id: "gpt-4.1", label: "GPT‑4.1" },
      { id: "gpt-4-turbo-preview", label: "GPT‑4 Turbo Preview" },
      { id: "o4-mini", label: "O4-mini (Reasoning)" },
    ];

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
      onReset,
      setTapSuggestions,
      setToolbarEnabled,
    }: ChatSettingsDrawerProps) {
      return (
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent side="right" className="w-full sm:max-w-lg">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                TWL AI Chat Settings
              </SheetTitle>
            </SheetHeader>

            <div className="mt-6 space-y-6">
              <div className="space-y-2">
                <Label>Base Model</Label>
                <Select value={prefs.model} onValueChange={setModel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a model" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-4o">GPT-4o (Optimized - Recommended)</SelectItem>
                    <SelectItem value="gpt-4o-mini">GPT-4o Mini (Faster & Cheaper)</SelectItem>
                    <SelectItem value="gpt-5.1">GPT-5.1 (Latest)</SelectItem>
                    <SelectItem value="gpt-4-turbo-preview">GPT-4 Turbo</SelectItem>
                    <SelectItem value="gpt-4">GPT-4</SelectItem>
                    <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Choose an OpenAI model. You can override with a custom model ID below (for your fine-tuned or custom GPT).
                </p>
              </div>

              <div className="space-y-2">
                <Label>Custom Model ID (optional)</Label>
                <Input
                  value={prefs.customModelId}
                  onChange={(e) => setCustomModelId(e.target.value)}
                  placeholder="e.g. ft:gpt-4o:org:custom-2025-11-01 or gpt-4.1-mini-instruct"
                />
                <p className="text-xs text-muted-foreground">
                  When set, this will be used instead of the Base Model.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Custom System Prompt (optional)</Label>
                <Textarea
                  value={prefs.systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="Add rules, voice, or domain knowledge for TWL AI Chat..."
                  rows={6}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  This will be prepended to each conversation as the system message.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Temperature: {prefs.temperature.toFixed(2)}</Label>
                <Slider
                  value={[prefs.temperature]}
                  onValueChange={(vals) => setTemperature(vals[0] ?? 0.7)}
                  min={0}
                  max={1.5}
                  step={0.05}
                />
                <p className="text-xs text-muted-foreground">Higher is more creative, lower is more deterministic.</p>
              </div>

              <div className="space-y-2">
                <Label>Max Tokens: {prefs.maxTokens}</Label>
                <Slider
                  value={[prefs.maxTokens]}
                  onValueChange={(vals) => setMaxTokens(vals[0] ?? 1000)}
                  min={256}
                  max={4096}
                  step={64}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="block">Streaming responses</Label>
                  <p className="text-xs text-muted-foreground">Show token-by-token responses for a more fluid UX.</p>
                </div>
                <Switch
                  checked={prefs.streamingEnabled}
                  onCheckedChange={setStreamingEnabled}
                />
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Hands-free listening</Label>
                    <p className="text-xs text-muted-foreground">Auto-start and auto-rearm microphone. No need to hold the button.</p>
                  </div>
                  <Switch
                    checked={!!prefs.handsFreeListening}
                    onCheckedChange={(v) => setHandsFreeListening(!!v)}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Tap suggestions</Label>
                    <p className="text-xs text-muted-foreground">Show tabbed quick replies so you can tap instead of typing.</p>
                  </div>
                  <Switch
                    checked={prefs.tapSuggestions !== false}
                    onCheckedChange={(v) => setTapSuggestions(!!v)}
                  />
                </div>
              </div>
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Chat toolbar</Label>
                    <p className="text-xs text-muted-foreground">Show a persistent toolbar of quick actions above the composer.</p>
                  </div>
                  <Switch
                    checked={prefs.toolbarEnabled !== false}
                    onCheckedChange={(v) => setToolbarEnabled(!!v)}
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button variant="outline" onClick={onReset} className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" />
                  Reset to defaults
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      );
    }
