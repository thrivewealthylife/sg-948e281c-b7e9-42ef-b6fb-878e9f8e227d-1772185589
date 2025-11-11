
import { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AnimatedBadgeProps {
  icon?: ReactNode;
  children: ReactNode;
  variant?: "default" | "secondary" | "destructive" | "outline";
  glow?: boolean;
  pulse?: boolean;
  className?: string;
}

export function AnimatedBadge({
  icon,
  children,
  variant = "outline",
  glow = false,
  pulse = false,
  className
}: AnimatedBadgeProps) {
  return (
    <div className="relative inline-flex">
      {glow && (
        <div className="absolute -inset-1 bg-gradient-to-r from-brand-primary to-brand-secondary rounded-xl blur opacity-75 animate-pulse-glow"></div>
      )}
      <Badge
        variant={variant}
        className={cn(
          "relative gap-2 px-4 py-2 bg-background shadow-soft",
          pulse && "animate-pulse",
          glow && "border-2 border-brand-primary/50",
          className
        )}
      >
        {icon}
        <span className="font-semibold">{children}</span>
      </Badge>
    </div>
  );
}
