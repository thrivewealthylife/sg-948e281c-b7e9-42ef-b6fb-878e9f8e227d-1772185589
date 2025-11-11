import { ReactNode } from "react";
import { Badge, BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AnimatedBadgeProps extends BadgeProps {
  children: ReactNode;
  variant?: "glow" | BadgeProps["variant"];
}

export function AnimatedBadge({
  children,
  variant = "default",
  className,
  ...props
}: AnimatedBadgeProps) {
  if (variant === "glow") {
    return (
      <div
        className={cn(
          "relative inline-flex items-center rounded-full border border-brand-primary/20 bg-brand-primary/10 px-3 py-1 text-sm font-semibold text-brand-primary shadow-sm",
          className
        )}
      >
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-accent opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-accent"></span>
        </span>
        {children}
      </div>
    );
  }

  return (
    <Badge className={className} variant={variant} {...props}>
      {children}
    </Badge>
  );
}
