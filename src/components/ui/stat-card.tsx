import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowUp, ArrowDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  value: number | string;
  label: string;
  icon: LucideIcon;
  trend?: {
    value: number | string;
    isPositive: boolean;
  };
  variant?: "default" | "accent";
}

export function StatCard({
  value,
  label,
  icon: Icon,
  trend,
  variant = "default",
}: StatCardProps) {
  return (
    <Card
      className={cn(
        "p-4 rounded-2xl shadow-soft transition-all",
        variant === "accent" && "bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-brand-primary/20"
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "w-12 h-12 rounded-lg flex items-center justify-center",
            variant === "accent"
              ? "bg-gradient-to-br from-brand-primary to-brand-secondary text-white"
              : "bg-muted"
          )}
        >
          <Icon className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
        {trend && (
          <div
            className={`flex items-center text-xs font-semibold ${
              trend.isPositive ? "text-success" : "text-destructive"
            }`}
          >
            {trend.isPositive ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
            {trend.value}
          </div>
        )}
      </div>
    </Card>
  );
}
