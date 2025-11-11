
import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface FeatureCardProps {
  icon: LucideIcon;
  iconGradient?: string;
  badge?: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function FeatureCard({
  icon: Icon,
  iconGradient = "from-brand-primary to-brand-secondary",
  badge,
  title,
  description,
  action,
  className
}: FeatureCardProps) {
  return (
    <Card className={cn("group card-interactive border-2 border-border hover:border-brand-primary/50 overflow-hidden shadow-soft hover:shadow-brand-lg", className)}>
      <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/5 via-transparent to-brand-secondary/5 opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
      <CardContent className="relative p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className={cn("w-14 h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300", iconGradient)}>
            <Icon className="w-7 h-7 text-white" />
          </div>
          {badge && (
            <Badge variant="outline" className="text-xs border-brand-primary/30 bg-brand-primary/5">
              {badge}
            </Badge>
          )}
        </div>
        
        <div className="space-y-2">
          <h3 className="font-bold text-lg text-foreground group-hover:text-brand-primary transition-colors">
            {title}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>

        {action && (
          <div className="pt-2">
            <Button
              onClick={action.onClick}
              variant="ghost"
              size="sm"
              className="w-full group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-colors"
            >
              {action.label}
              <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
