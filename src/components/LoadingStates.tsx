// Enterprise-grade loading states and skeletons
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export function PageLoadingSkeleton() {
  return (
    <div className="container max-w-7xl mx-auto px-3 py-5 space-y-8">
      <HeroSkeleton />
      <SectionSkeleton />
      <SectionSkeleton />
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-card border border-border shadow-lg mb-12 animate-pulse">
      <div className="relative px-5 py-8 md:px-8 md:py-12 space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-6 w-96 max-w-full" />
          <Skeleton className="h-5 w-80 max-w-full" />
          <Skeleton className="h-12 w-48 mt-4" />
        </div>
      </div>
    </div>
  );
}

export function SectionSkeleton() {
  return (
    <Card className="border border-border bg-card shadow-md">
      <CardHeader>
        <Skeleton className="h-6 w-48" />
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function FullPageLoader({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background">
      <Loader2 className="h-12 w-12 animate-spin text-brand-primary mb-4" />
      <p className="text-muted-foreground text-lg">{message}</p>
    </div>
  );
}

export function InlineLoader({ size = "default" }: { size?: "sm" | "default" | "lg" }) {
  const sizeClasses = {
    sm: "h-4 w-4",
    default: "h-6 w-6",
    lg: "h-8 w-8"
  };

  return <Loader2 className={`animate-spin text-brand-primary ${sizeClasses[size]}`} />;
}