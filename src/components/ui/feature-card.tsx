import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
  action: {
    label: string;
    onClick: () => void;
    icon?: LucideIcon;
  };
  variant?: "primary" | "default";
}

export function FeatureCard({
  title,
  description,
  icon: Icon,
  badge,
  action,
  variant = "default",
}: FeatureCardProps) {
  const ActionIcon = action.icon || ArrowRight;
  return (
    <Card
      className={cn(
        "relative overflow-hidden group border-2 border-border hover:border-brand-primary/50 transition-all card-interactive",
        variant === "primary" && "bg-gradient-to-br from-brand-primary/5 via-background to-brand-secondary/5"
      )}
    >
      <div
        className={cn(
          "absolute inset-0 shimmer opacity-0",
          variant === "primary" && "group-hover:opacity-30"
        )}
      ></div>
      <CardContent className="relative p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div
            className={cn(
              "relative w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-soft",
              variant === "primary"
                ? "bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-brand-lg"
                : "bg-muted"
            )}
          >
            <Icon className="w-8 h-8" />
          </div>
          <div className="flex-1 space-y-2">
            {badge && (
              <Badge
                variant={variant === "primary" ? "secondary" : "outline"}
                className="font-semibold"
              >
                {badge}
              </Badge>
            )}
            <h3 className="text-xl font-bold text-foreground">{title}</h3>
            <p className="text-muted-foreground">{description}</p>
          </div>
          <Button
            onClick={action.onClick}
            className={cn(
              "w-full md:w-auto",
              variant === "primary" && "bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-brand hover:shadow-brand-lg"
            )}
          >
            {action.label}
            <ActionIcon className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
