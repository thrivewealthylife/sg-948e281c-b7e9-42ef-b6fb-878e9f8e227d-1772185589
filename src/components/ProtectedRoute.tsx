
import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPlan?: "free" | "premium" | "lifetime";
}

export function ProtectedRoute({ children, requiredPlan }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasAccess } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  // Move plan gating redirect into an effect to avoid pushing during render
  useEffect(() => {
    if (!isLoading && isAuthenticated && requiredPlan && !hasAccess(requiredPlan)) {
      router.push("/settings");
    }
  }, [isLoading, isAuthenticated, requiredPlan, hasAccess, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center">
        <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardContent className="p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
            <p className="text-slate-600 dark:text-slate-400">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // If a plan is explicitly required and user doesn't have it, show a brief hold state
  if (requiredPlan && !hasAccess(requiredPlan)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center">
        <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardContent className="p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
            <p className="text-slate-600 dark:text-slate-400">Checking access...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
