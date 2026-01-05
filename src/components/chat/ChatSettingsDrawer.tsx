/**
 * AI Credits Drawer
 * Shows token usage and balance (renamed from ChatSettingsDrawer)
 */

import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { TokenUsageDisplay } from "@/components/settings/TokenUsageDisplay";
import { Wallet } from "lucide-react";

export interface ChatSettingsDrawerProps {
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

export function ChatSettingsDrawer({ open, onOpenChange, usageData }: ChatSettingsDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-brand-primary" />
            AI Credits & Balance
          </DrawerTitle>
        </DrawerHeader>
        <div className="p-6">
          {usageData ? (
            <TokenUsageDisplay
              dailyUsed={usageData.dailyUsed}
              dailyLimit={usageData.dailyLimit}
              monthlyUsed={usageData.monthlyUsed}
              monthlyLimit={usageData.monthlyLimit}
              plan={usageData.plan}
            />
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Wallet className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">Loading credit balance...</p>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}