import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { TokenUsageDisplay } from "@/components/settings/TokenUsageDisplay";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ChatSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tokenUsage?: {
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
    plan: string;
  };
}

export function ChatSettingsDrawer({
  isOpen,
  onClose,
  tokenUsage
}: ChatSettingsDrawerProps) {
  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Coaching Settings</SheetTitle>
          <SheetDescription>
            Manage your coaching session preferences
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="h-full pr-4">
          <div className="space-y-6 py-6">
            {/* Token Usage Stats */}
            {tokenUsage && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium">Usage & Limits</h3>
                <TokenUsageDisplay {...tokenUsage} />
              </div>
            )}
            
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}