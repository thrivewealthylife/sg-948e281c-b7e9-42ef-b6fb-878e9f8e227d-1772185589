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
  const { user, profile, loading } = useUniversalAuth();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      // Enhanced debugging
      console.log("[ProtectedRoute] 🔍 Checking authorization:", {
        path: router.pathname,
        userEmail: user?.email,
        profileRole: profile?.role,
        profilePlan: profile?.plan,
        requiredRole,
        requiresSubscription,
        loading
      });

      if (loading) {
        console.log("[ProtectedRoute] ⏳ Still loading auth...");
        return;
      }

      if (!user || !profile) {
        console.log("[ProtectedRoute] ❌ No user or profile, redirecting to login");
        router.push("/login");
        return;
      }

      // CRITICAL: Admin bypass check with detailed logging
      const isAdmin = isUserAdmin(profile.email, profile.role);
      const bypassEnabled = adminBypassAllChecks(profile.email, profile.role);
      
      console.log("[ProtectedRoute] 👤 User authorization check:", {
        email: profile.email,
        role: profile.role,
        plan: profile.plan,
        isAdmin,
        bypassEnabled,
        isHardcoded: isHardcodedAdmin(profile.email),
        isAdminRole: isAdminRole(profile.role)
      });

      if (bypassEnabled) {
        console.log("[ProtectedRoute] 🚀 ADMIN BYPASS ACTIVATED - Full access granted");
        setIsAuthorized(true);
        setAuthLoading(false);
        return;
      }

      // Standard authorization checks for non-admin users
      if (requiredRole && profile.role !== requiredRole) {
        console.log("[ProtectedRoute] ❌ Role mismatch:", {
          required: requiredRole,
          actual: profile.role
        });
        router.push("/");
        return;
      }

      if (requiresSubscription && !profile.plan) {
        console.log("[ProtectedRoute] ❌ No subscription plan");
        router.push("/pricing");
        return;
      }

      console.log("[ProtectedRoute] ✅ Authorization passed");
      setIsAuthorized(true);
      setAuthLoading(false);
    };

    checkAuth();
  }, [user, profile, loading, requiredRole, requiresSubscription, router]);

  // Auto-repair admin profile on mount
  useEffect(() => {
    if (!profile || !user) return;
    
    const autoRepair = async () => {
      if (isHardcodedAdmin(profile.email)) {
        console.log("[ProtectedRoute] 🔧 Auto-repairing admin profile...");
        try {
          await profileService.autoRepairAdminProfile(profile);
          console.log("[ProtectedRoute] ✅ Admin profile repaired");
        } catch (error) {
          console.error("[ProtectedRoute] ❌ Auto-repair failed:", error);
        }
      }
    };

    autoRepair();
  }, [profile?.id, user?.id]);

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthorized) {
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
