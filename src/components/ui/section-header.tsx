import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface SectionHeaderProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  badge?: string;
  className?: string;
}

export function SectionHeader({ icon: Icon, title, description, action, badge, className }: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col md:flex-row items-start justify-between gap-4", className)}>
      <div className="flex items-start gap-4">
        {Icon && (
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center shadow-soft flex-shrink-0">
            <Icon className="w-6 h-6 text-brand-primary" />
          </div>
        )}
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              {title}
            </h2>
            {badge && <span className="text-xs font-semibold px-2 py-1 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20">{badge}</span>}
          </div>
          {description && (
            <p className="text-muted-foreground text-sm md:text-base">
              {description}
            </p>
          )}
        </div>
      </div>
      {action && <div className="flex-shrink-0 mt-4 md:mt-0">{action}</div>}
    </div>
  );
}
