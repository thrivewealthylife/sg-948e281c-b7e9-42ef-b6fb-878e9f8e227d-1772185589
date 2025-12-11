import { useRouter } from "next/router";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { authorizationService, isAdminRole } from "@/services/authorizationService";
import { 
  isUserAdmin, 
  adminBypassAllChecks, 
  isHardcodedAdmin 
} from "@/lib/admin-whitelist";
import { profileService } from "@/services/profileService";
import { 
  isSuperAdmin, 
  superAdminBypass 
} from "@/lib/super-admin";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPlan?: "free" | "premium" | "lifetime";
  requiredRole?: "user" | "premium" | "admin" | "owner" | "superadmin";
  requireAdmin?: boolean;
  requiresSubscription?: boolean;
}

type PlanKey = "free" | "premium" | "lifetime";

const PLAN_LEVELS: Record<PlanKey, number> = {
  free: 0,
  premium: 1,
  lifetime: 2,
};

function hasPlanAccess(currentPlan: string | null | undefined, requiredPlan: PlanKey): boolean {
  if (!currentPlan) {
    return false;
  }
  const normalized = currentPlan.toLowerCase().trim() as PlanKey;
  const currentLevel = PLAN_LEVELS[normalized] ?? -1;
  const requiredLevel = PLAN_LEVELS[requiredPlan];
  return currentLevel >= requiredLevel;
}

export function ProtectedRoute({ children, requiredRole, requiresSubscription = false }: ProtectedRouteProps) {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useUniversalAuth();
  const [accessGranted, setAccessGranted] = useState(false);
  const [checkComplete, setCheckComplete] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    async function checkAccess() {
      // Wait for auth to finish loading
      if (authLoading) {
        console.log("[ProtectedRoute] Auth still loading...");
        return;
      }

      setCheckingAccess(true);

      // Reduce timeout from 5s to 2s for faster response
      const timeout = setTimeout(() => {
        console.warn("[ProtectedRoute] Access check timed out");
        setCheckingAccess(false);
        setCheckComplete(true);
        if (!user || !profile) {
          router.replace("/login");
        }
      }, 2000); // Reduced from 5000ms to 2000ms

      try {
        // 🚀 SUPER ADMIN BYPASS
        if (user?.email && superAdminBypass(user.email)) {
          console.log("🚀 SUPER ADMIN BYPASS:", user.email);
          clearTimeout(timeout);
          setAccessGranted(true);
          setCheckComplete(true);
          setCheckingAccess(false);
          return;
        }

        console.log("[ProtectedRoute] Checking authorization:", {
          path: router.pathname,
          userEmail: user?.email,
          profileRole: profile?.role,
          requiredRole,
          requiresSubscription
        });

        if (!user || !profile) {
          console.log("[ProtectedRoute] No user/profile, redirecting");
          clearTimeout(timeout);
          router.replace("/login");
          return;
        }

        // Admin bypass
        const bypassEnabled = adminBypassAllChecks(profile.email, profile.role);
        if (bypassEnabled) {
          console.log("[ProtectedRoute] ADMIN BYPASS ACTIVATED");
          clearTimeout(timeout);
          setAccessGranted(true);
          setCheckComplete(true);
          setCheckingAccess(false);
          return;
        }

        // Standard checks
        if (requiredRole && profile.role !== requiredRole) {
          console.log("[ProtectedRoute] Role mismatch");
          clearTimeout(timeout);
          router.replace("/");
          return;
        }

        if (requiresSubscription && !profile.plan) {
          console.log("[ProtectedRoute] No subscription");
          clearTimeout(timeout);
          router.replace("/pricing");
          return;
        }

        console.log("[ProtectedRoute] Access granted");
        clearTimeout(timeout);
        setAccessGranted(true);
        setCheckComplete(true);
        setCheckingAccess(false);
      } catch (error) {
        console.error("[ProtectedRoute] Error during check:", error);
        clearTimeout(timeout);
        setCheckingAccess(false);
        setCheckComplete(true);
      }
    }

    checkAccess();
  }, [user, profile, authLoading, requiredRole, requiresSubscription, router]);

  // Auto-repair admin profile
  useEffect(() => {
    if (!profile || !user) return;
    
    if (isHardcodedAdmin(profile.email)) {
      console.log("[ProtectedRoute] Auto-repairing admin profile...");
      profileService.autoRepairAdminProfile(profile).catch(console.error);
    }
  }, [profile?.id, user?.id]);

  // Show minimal loading spinner
  if (authLoading || checkingAccess || !checkComplete) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!accessGranted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-4">You don't have permission to access this page.</p>
        <Link href="/" className="text-primary hover:underline">
          Return to Home
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
