import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { GenderCoachSelector } from "@/components/settings/GenderCoachSelector";
import { VoicePersonaSelector } from "@/components/settings/VoicePersonaSelector";
import { TokenUsageDisplay } from "@/components/settings/TokenUsageDisplay";
import { Separator } from "@/components/ui/separator";

interface ChatSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentGender: "male" | "female";
  onGenderChange: (gender: "male" | "female") => void;
  selectedVoiceId: string;
  onVoiceChange: (voiceId: string) => void;
  tokenUsage?: {
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
    plan: string;
  } | null;
}

export function ChatSettingsDrawer({
  isOpen,
  onClose,
  currentGender,
  onGenderChange,
  selectedVoiceId,
  onVoiceChange,
  tokenUsage,
}: ChatSettingsDrawerProps) {
  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Coach Settings</SheetTitle>
          <SheetDescription>
            Customize your AI coaching experience
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 py-6">
          {/* GENDER SELECTION */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Coach Gender</h3>
            <GenderCoachSelector
              value={currentGender}
              onChange={onGenderChange}
            />
          </div>

          <Separator />

          {/* VOICE SELECTION */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Voice Persona</h3>
            <VoicePersonaSelector
              value={selectedVoiceId}
              onChange={onVoiceChange}
            />
          </div>

          {tokenUsage && (
            <>
              <Separator />
              
              {/* TOKEN USAGE */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Usage & Limits</h3>
                <TokenUsageDisplay
                  dailyUsed={tokenUsage.dailyUsed}
                  dailyLimit={tokenUsage.dailyLimit}
                  monthlyUsed={tokenUsage.monthlyUsed}
                  monthlyLimit={tokenUsage.monthlyLimit}
                  plan={tokenUsage.plan}
                />
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}