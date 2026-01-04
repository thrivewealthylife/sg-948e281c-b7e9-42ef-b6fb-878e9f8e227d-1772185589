/**
 * Chat Settings Drawer
 * Simplified - Only shows token usage (no voice/gender selection)
 */

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { TokenUsageDisplay } from "@/components/settings/TokenUsageDisplay";

interface ChatSettingsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usageData?: {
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
  usageData,
}: ChatSettingsDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-md mx-auto">
        <DrawerHeader>
          <DrawerTitle>AI Coach Settings</DrawerTitle>
          <DrawerDescription>
            View your current usage limits and consumption
          </DrawerDescription>
        </DrawerHeader>

        <div className="p-6 space-y-6">
          {usageData ? (
            <TokenUsageDisplay
              dailyUsed={usageData.dailyUsed}
              dailyLimit={usageData.dailyLimit}
              monthlyUsed={usageData.monthlyUsed}
              monthlyLimit={usageData.monthlyLimit}
              plan={usageData.plan}
            />
          ) : (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <p>Loading usage details...</p>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}