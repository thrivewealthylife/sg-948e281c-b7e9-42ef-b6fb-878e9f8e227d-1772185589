import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RotateCcw } from "lucide-react";
import { ChatPreferences } from "@/hooks/useChatPreferences";
import { VoicePersonaSelector } from "@/components/settings/VoicePersonaSelector";
import { TokenUsageDisplay } from "@/components/settings/TokenUsageDisplay";

interface ChatSettingsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefs: ChatPreferences;
  setVoiceId: (voiceId: string) => void;
  setStreamingEnabled: (enabled: boolean) => void;
  setHandsFreeListening: (enabled: boolean) => void;
  setTapSuggestions: (enabled: boolean) => void;
  setToolbarEnabled: (enabled: boolean) => void;
  onReset: () => void;
  language?: string;
  
  // Usage Data
  tokenUsage?: {
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
    plan: string;
  };
}

export function ChatSettingsDrawer({
  open,
  onOpenChange,
  prefs,
  setVoiceId,
  setStreamingEnabled,
  setHandsFreeListening,
  setTapSuggestions,
  setToolbarEnabled,
  onReset,
  language = 'en',
  tokenUsage
}: ChatSettingsDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Coach Settings</SheetTitle>
          <SheetDescription>
            Customize your coaching experience
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 py-6">
          {/* VOICE SELECTION - Shows ALL voices from database */}
          <VoicePersonaSelector 
            key={`voice-selector-${open}`}
            value={prefs.voiceId || ''} 
            onChange={setVoiceId}
            language={language}
          />

          <Separator />

          {/* USAGE & UPGRADE */}
          {tokenUsage && (
            <>
              <TokenUsageDisplay
                dailyUsed={tokenUsage.dailyUsed}
                dailyLimit={tokenUsage.dailyLimit}
                monthlyUsed={tokenUsage.monthlyUsed}
                monthlyLimit={tokenUsage.monthlyLimit}
                plan={tokenUsage.plan}
              />
              <Separator />
            </>
          )}

          {/* PREFERENCES */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Preferences</h3>

            {/* Streaming */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="streaming">Streaming Responses</Label>
                <p className="text-xs text-muted-foreground">Type out responses in real-time</p>
              </div>
              <Switch
                id="streaming"
                checked={prefs.streamingEnabled}
                onCheckedChange={setStreamingEnabled}
              />
            </div>

            {/* Hands-Free Listening */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="hands-free">Hands-Free Listening</Label>
                <p className="text-xs text-muted-foreground">Auto-listen after AI responds</p>
              </div>
              <Switch
                id="hands-free"
                checked={prefs.handsFreeListening}
                onCheckedChange={setHandsFreeListening}
              />
            </div>

            {/* Tap Suggestions */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="tap-suggestions">Quick Actions</Label>
                <p className="text-xs text-muted-foreground">Show suggestion buttons</p>
              </div>
              <Switch
                id="tap-suggestions"
                checked={prefs.tapSuggestions}
                onCheckedChange={setTapSuggestions}
              />
            </div>

            {/* Toolbar */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="toolbar">Show Toolbar</Label>
                <p className="text-xs text-muted-foreground">Quick access controls</p>
              </div>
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