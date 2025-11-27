import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPlan?: "free" | "premium" | "lifetime";
}

export function ProtectedRoute({ children, requiredPlan }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasAccess, checkUser, user, profile, session } = useAuth();
  const router = useRouter();
  const [isCheckingAccess, setIsCheckingAccess] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  // CRITICAL: Verify session and profile before checking access
  useEffect(() => {
    const verifyAccess = async () => {
      console.log("[ProtectedRoute] Verifying access...", {
        isAuthenticated,
        isLoading,
        hasUser: !!user,
        hasProfile: !!profile,
        requiredPlan,
      });

      // Wait for initial auth loading to complete
      if (isLoading) {
        console.log("[ProtectedRoute] Still loading auth state...");
        return;
      }

      // If not authenticated, redirect will happen. Stop checking access.
      if (!isAuthenticated) {
        console.log("[ProtectedRoute] Not authenticated, access check stopped.");
        setIsCheckingAccess(false);
        return;
      }

      // If a plan is required, but we don't have the profile data yet, wait.
      if (requiredPlan && !profile) {
        console.log("[ProtectedRoute] Profile not loaded yet, waiting...");
        return;
      }

      // Perform access check only when we have the required data
      if (requiredPlan && profile) {
        const hasRequiredAccess = hasAccess(requiredPlan);
        console.log("[ProtectedRoute] Access check result:", {
          requiredPlan,
          hasRequiredAccess,
          userPlan: profile.plan,
        });

        if (!hasRequiredAccess) {
          setAccessDenied(true);
        } else {
          setAccessDenied(false);
        }
      }

      setIsCheckingAccess(false);
    };

    verifyAccess();
  }, [isAuthenticated, isLoading, profile, requiredPlan, hasAccess]);

  // Show loading state while checking
  if (isLoading || (requiredPlan && !profile && isAuthenticated)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center">
        <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardContent className="p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
            <p className="text-slate-600 dark:text-slate-400">
              {isCheckingAccess ? "Verifying access..." : "Loading..."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated) {
    console.log("[ProtectedRoute] Redirecting to login, current path:", router.asPath);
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

  if (accessDenied) {
    console.log("[ProtectedRoute] Access denied, plan required:", requiredPlan, "user plan:", profile?.plan);
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center p-4">
        <Card className="max-w-md w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-brand-primary/20">
          <CardContent className="p-6 text-center space-y-4">
            <div className="inline-flex w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <div className="space-y-1.5">
              <p className="text-lg font-semibold text-foreground">Premium Feature</p>
              <p className="text-sm text-muted-foreground">
                Unlock this content with a {requiredPlan} plan
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <Link href="/pricing">
                <Button size="sm" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90">
                  View Plans
                </Button>
              </Link>
              <Link href="/">
                <Button size="sm" variant="outline">Back</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  console.log("[ProtectedRoute] Access granted, rendering children");
  return <>{children}</>;
}
