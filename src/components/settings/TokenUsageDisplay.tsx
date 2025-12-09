import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, TrendingUp } from "lucide-react";
import { useRouter } from "next/router";

interface TokenUsageDisplayProps {
  dailyUsed: number;
  dailyLimit: number;
  monthlyUsed: number;
  monthlyLimit: number;
  plan: string;
}

export function TokenUsageDisplay({
  dailyUsed,
  dailyLimit,
  monthlyUsed,
  monthlyLimit,
  plan,
}: TokenUsageDisplayProps) {
  const router = useRouter();

  const dailyPercent = Math.min(100, Math.round((dailyUsed / dailyLimit) * 100));
  const monthlyPercent = Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100));

  const formatNumber = (n: number): string => {
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return n.toString();
  };

  const isNearLimit = dailyPercent >= 80 || monthlyPercent >= 80;
  const isFree = plan === "free";

  return (
    <div className="space-y-6">
      {/* Usage Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Your Usage</h3>
        <Badge variant={isFree ? "secondary" : "default"}>
          {isFree ? "Free" : "Premium"} Plan
        </Badge>
      </div>

      {/* Daily Usage */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Today</span>
          <span className="font-medium">
            {formatNumber(dailyUsed)} / {formatNumber(dailyLimit)}
          </span>
        </div>
        <Progress value={dailyPercent} className="h-2" />
        <p className="text-xs text-muted-foreground">
          {dailyPercent}% used • Resets tomorrow
        </p>
      </div>

      {/* Monthly Usage */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">This Month</span>
          <span className="font-medium">
            {formatNumber(monthlyUsed)} / {formatNumber(monthlyLimit)}
          </span>
        </div>
        <Progress value={monthlyPercent} className="h-2" />
        <p className="text-xs text-muted-foreground">
          {monthlyPercent}% used • Resets next month
        </p>
      </div>

      {/* Warning Message */}
      {isNearLimit && (
        <div className="p-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <p className="text-xs text-yellow-800 dark:text-yellow-200">
            ⚠️ You're approaching your {dailyPercent >= 80 ? "daily" : "monthly"} limit.
            {isFree && " Consider upgrading for unlimited access."}
          </p>
        </div>
      )}

      {/* Upgrade Section - Only for Free Users */}
      {isFree && (
        <div className="p-4 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border border-purple-200 dark:border-purple-800 rounded-lg space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            <h4 className="font-semibold text-purple-900 dark:text-purple-100">
              Upgrade to Premium
            </h4>
          </div>

          <ul className="space-y-2 text-sm text-purple-800 dark:text-purple-200">
            <li className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 flex-shrink-0" />
              <span>5x more daily conversations (50k tokens)</span>
            </li>
            <li className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 flex-shrink-0" />
              <span>5x more monthly access (1M tokens)</span>
            </li>
            <li className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 flex-shrink-0" />
              <span>Priority response times</span>
            </li>
            <li className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 flex-shrink-0" />
              <span>Advanced AI models</span>
            </li>
          </ul>

          <Button
            onClick={() => router.push("/pricing")}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Upgrade Now - $29/month
          </Button>
        </div>
      )}

      {/* Premium Benefits - For Premium Users */}
      {!isFree && (
        <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-green-600" />
            <h4 className="font-semibold text-green-900 dark:text-green-100">
              Premium Active
            </h4>
          </div>
          <p className="text-sm text-green-800 dark:text-green-200">
            You have access to 5x more conversations and priority support. Keep thriving! 🚀
          </p>
        </div>
      )}
    </div>
  );
}