import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPlan?: "free" | "premium" | "lifetime";
}

export function ProtectedRoute({ children, requiredPlan }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasAccess } = useAuth();
  const router = useRouter();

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
    const redirect = encodeURIComponent(router.asPath || "/");
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center">
        <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardContent className="p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-amber-600" />
            <div className="text-center space-y-2">
              <p className="text-slate-800 dark:text-slate-200 font-semibold">Sign in required</p>
              <p className="text-slate-600 dark:text-slate-400 text-sm">Please log in to access this page.</p>
            </div>
            <div className="flex gap-2">
              <Link href={`/login?redirect=${redirect}`}>
                <Button>Go to Login</Button>
              </Link>
              <Link href="/welcome">
                <Button variant="outline">Home</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (requiredPlan && !hasAccess(requiredPlan)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center">
        <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardContent className="p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-amber-600" />
            <div className="text-center space-y-2">
              <p className="text-slate-800 dark:text-slate-200 font-semibold">Upgrade required</p>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                This feature requires a {requiredPlan} plan. Upgrade to continue.
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/settings?tab=billing">
                <Button>Go to Billing</Button>
              </Link>
              <Link href="/today">
                <Button variant="outline">Back to Today</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
