import { useRouter } from "next/router";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { authorizationService, isAdminRole } from "@/services/authorizationService";

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredPlan?: "free" | "premium" | "lifetime";
    requiredRole?: "user" | "premium" | "admin" | "owner" | "superadmin";
    requireAdmin?: boolean;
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

export function ProtectedRoute(props: ProtectedRouteProps) {
    const { children, requiredPlan, requiredRole, requireAdmin = false } = props;
    const { isAuthenticated, loading, profile } = useAuth();
    const router = useRouter();

    const [checking, setChecking] = useState(true);
    const [denied, setDenied] = useState(false);
    const [reason, setReason] = useState < string > ("");

    useEffect(() => {
        // Still loading auth state
        if (loading) {
            return;
        }

        // Not authenticated: we don't decide here; UI below will show login prompt
        if (!isAuthenticated) {
            setChecking(false);
            setDenied(false);
            return;
        }

        // No extra requirements: always allowed
        if (!requiredPlan && !requiredRole && !requireAdmin) {
            setChecking(false);
            setDenied(false);
            return;
        }

        // Authenticated but no profile yet → treat as still checking
        if (!profile) {
            return;
        }

        // Start from "allowed" and fail on first violation
        let hasAccess = true;
        let denialReason = "";

        const normalizedRole = (profile.role || "user").toLowerCase().trim();

        if (requireAdmin && !isAdminRole(profile.role)) {
            hasAccess = false;
            denialReason = "Admin access required";
        } else if (
            requiredRole &&
            !authorizationService.hasRoleLevel(normalizedRole, requiredRole)
        ) {
            hasAccess = false;
            denialReason = `${requiredRole} role or higher required`;
        } else if (requiredPlan && !hasPlanAccess(profile.plan, requiredPlan)) {
            hasAccess = false;
            denialReason = `${requiredPlan} plan or higher required`;
        }

        setDenied(!hasAccess);
        setReason(denialReason);
        setChecking(false);
    }, [isAuthenticated, loading, profile, requiredPlan, requiredRole, requireAdmin]);

    // Global loading or access check in progress
    if (loading || (checking && isAuthenticated)) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center">
                <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                    <CardContent className="p-8 flex flex-col items-center gap-4">
                        <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
                        <p className="text-slate-600 dark:text-slate-400">
                            {checking ? "Verifying access..." : "Loading..."}
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // Not authenticated → show login prompt with redirect back
    if (!isAuthenticated) {
        const redirect = encodeURIComponent(router.asPath || "/");
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 flex items-center justify-center">
                <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                    <CardContent className="p-8 flex flex-col items-center gap-4">
                        <Loader2 className="w-8 h-8 text-amber-600" />
                        <div className="text-center space-y-2">
                            <p className="text-slate-800 dark:text-slate-200 font-semibold">
                                Sign in required
                            </p>
                            <p className="text-slate-600 dark:text-slate-400 text-sm">
                                Please log in to access this page.
                            </p>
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

    // Authenticated but blocked by role/plan requirements
    if (denied) {
        const isAdminDenial =
            requireAdmin ||
            (requiredRole && authorizationService.getRoleLevel(requiredRole) >= 3);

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
                            <p className="text-lg font-semibold text-foreground">
                                {isAdminDenial ? "Admin Access Required" : "Premium Feature"}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {reason || "You don't have permission to access this page"}
                            </p>
                        </div>
                        <div className="flex gap-2 justify-center pt-2">
                            {!isAdminDenial && (
                                <Link href="/pricing">
                                    <Button
                                        size="sm"
                                        className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90"
                                    >
                                        View Plans
                                    </Button>
                                </Link>
                            )}
                            <Link href="/">
                                <Button size="sm" variant="outline">
                                    Back to Home
                                </Button>
                            </Link>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // All good → render page content
    return <>{children}</>;
}