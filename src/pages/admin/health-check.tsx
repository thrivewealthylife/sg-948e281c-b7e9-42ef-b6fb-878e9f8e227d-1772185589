
    import { useEffect, useState } from "react";
    import { AppLayout } from "@/components/AppLayout";
    import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
    import { Button } from "@/components/ui/button";
    import { Badge } from "@/components/ui/badge";
    import { Loader2, ShieldAlert, Activity, CheckCircle2, XCircle } from "lucide-react";
    import { useUniversalAuth } from "@/hooks/use-universal-auth";
    import { useToast } from "@/hooks/use-toast";
    import { envPublicMasterAdminEmail } from "@/lib/env";
    import { isAdminRole } from "@/services/authorizationService";
    import { isUserAdmin } from "@/lib/admin-whitelist";
    import { superAdminBypass } from "@/lib/super-admin";

    type HealthOk = {
      ok: true;
      env: {
        supabaseUrlPresent: boolean;
        anonKeyPresent: boolean;
        serviceKeyPresent: boolean;
        masterAdminEmail: string;
        masterPasswordSet: boolean;
      };
      caller: {
        userId: string;
        email: string | null;
        isAdmin: boolean;
      };
      checks: {
        authHeaderPresent: boolean;
        canUseAdminClient: boolean;
        profilesCount: number | null;
      };
    };

    type HealthErr = { ok: false; error: string; code?: string; details?: Record<string, unknown> };

    // Add helper to render the error branch with explicit HealthErr typing
    const renderErrorBlock = (err: HealthErr) => (
      <>
        <div className="p-3 rounded bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-300 font-medium">Health check failed</p>
          <p className="text-xs text-red-600 dark:text-red-400">
            {err.error} {err.code ? `(code: ${err.code})` : ""}
          </p>
        </div>
        {err.details ? (
          <pre className="text-xs bg-muted/50 rounded p-3 overflow-auto">{JSON.stringify(err.details, null, 2)}</pre>
        ) : null}
      </>
    );

    export default function AdminHealthCheckPage() {
      const { user, profile, session, loading: authLoading } = useUniversalAuth();
      const { toast } = useToast();
      const [loading, setLoading] = useState(false);
      const [result, setResult] = useState<HealthOk | HealthErr | null>(null);

      const publicEmail = (envPublicMasterAdminEmail() || "maf@thrivewealthylife.com").toLowerCase();
      const envSnippet = `MASTER_ADMIN_EMAIL=${publicEmail}
MASTER_ADMIN_PASSWORD=REPLACE_WITH_SECURE_PASSWORD
NEXT_PUBLIC_MASTER_ADMIN_EMAIL=${publicEmail}`;

      const copyEnv = async () => {
        try {
          await navigator.clipboard.writeText(envSnippet);
          toast({ title: "Copied", description: "ENV lines copied as plain text" });
        } catch {
          toast({ title: "Copy failed", description: "Select and copy manually", variant: "destructive" });
        }
      };

      const runCheck = async () => {
        if (!session?.access_token) {
          toast({ title: "No session token", description: "Please sign in again.", variant: "destructive" });
          return;
        }
        setLoading(true);
        try {
          const res = await fetch("/api/admin/health", {
            method: "GET",
            headers: {
              "Authorization": `Bearer ${session.access_token}`
            }
          });
          const data = (await res.json()) as HealthOk | HealthErr;
          setResult(data);
          if (res.ok) {
            toast({ title: "Health check OK", description: "See details below." });
          } else {
            toast({ title: "Health check failed", description: (data as any)?.error || "See details below", variant: "destructive" });
          }
        } catch (e: any) {
          toast({ title: "Request failed", description: e?.message || "Network error", variant: "destructive" });
        } finally {
          setLoading(false);
        }
      };

      useEffect(() => {
        if (user && profile?.role === "admin") {
          void runCheck();
        }
      }, [user, profile?.role]);

      if (authLoading || (user && !profile)) {
        return (
          <AppLayout>
            <div className="flex flex-col items-center justify-center h-screen">
              <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
              <p className="text-muted-foreground">Checking access…</p>
            </div>
          </AppLayout>
        );
      }

      if (!user) {
        return (
          <AppLayout>
            <div className="flex flex-col items-center justify-center h-screen p-6 text-center">
              <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">Sign in required</h2>
              <p className="text-muted-foreground">Please sign in to access admin tools.</p>
            </div>
          </AppLayout>
        );
      }

      // FIXED: Use centralized admin logic instead of hard-coded role check
      const email = user.email || profile?.email || null;
      const role = profile?.role || null;
      
      // Check if user is super admin or regular admin
      const isSuper = superAdminBypass(email);
      const isAdmin = isUserAdmin(email, role);
      
      console.log("[HealthCheck] Access check:", {
        email,
        role,
        isSuper,
        isAdmin,
        willGrantAccess: isSuper || isAdmin
      });

      if (!isSuper && !isAdmin) {
        return (
          <AppLayout>
            <div className="flex flex-col items-center justify-center h-screen p-6 text-center">
              <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
              <p className="text-muted-foreground">Administrator privileges are required to view this page.</p>
              <p className="text-xs text-muted-foreground mt-2">
                Your role: {role || "unknown"} | Email: {email || "unknown"}
              </p>
            </div>
          </AppLayout>
        );
      }

      const ok = (flag?: boolean) => flag ? (
        <span className="inline-flex items-center gap-1 text-green-600"><CheckCircle2 className="w-4 h-4" /> Yes</span>
      ) : (
        <span className="inline-flex items-center gap-1 text-red-600"><XCircle className="w-4 h-4" /> No</span>
      );

      return (
        <AppLayout>
          <div className="p-6 pb-24 lg:pb-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Admin Health Check</h1>
                <p className="text-muted-foreground">Verify environment and permissions for admin actions</p>
              </div>
              <Button onClick={runCheck} disabled={loading} className="gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
                {loading ? "Running…" : "Run Health Check"}
              </Button>
            </div>

            {/* Copy .env helper */}
            <Card>
              <CardHeader>
                <CardTitle>Copy .env keys (plain text)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Use these exact keys with underscores. The password is a placeholder for security.
                </p>
                <pre className="text-xs bg-muted/50 rounded p-3 overflow-auto whitespace-pre-wrap">{envSnippet}</pre>
                <div className="flex justify-end">
                  <Button onClick={copyEnv}>Copy lines</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Results</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!result ? (
                  <p className="text-muted-foreground">No results yet.</p>
                ) : result.ok ? (
                  <>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <h4 className="font-semibold">Environment</h4>
                        <div className="text-sm space-y-1">
                          <div>Supabase URL present: {ok(result.env.supabaseUrlPresent)}</div>
                          <div>Anon key present: {ok(result.env.anonKeyPresent)}</div>
                          <div>Service key present: {ok(result.env.serviceKeyPresent)}</div>
                          <div>Master admin email: <Badge variant="secondary">{result.env.masterAdminEmail}</Badge></div>
                          <div>Master password set: {ok(result.env.masterPasswordSet)}</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-semibold">Caller</h4>
                        <div className="text-sm space-y-1">
                          <div>User ID: <Badge variant="outline">{result.caller.userId}</Badge></div>
                          <div>Email: <Badge variant="outline">{result.caller.email || "unknown"}</Badge></div>
                          <div>Is admin: {ok(result.caller.isAdmin)}</div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-semibold">Runtime Checks</h4>
                      <div className="text-sm space-y-1">
                        <div>Auth header present: {ok(result.checks.authHeaderPresent)}</div>
                        <div>Admin client usable: {ok(result.checks.canUseAdminClient)}</div>
                        <div>Profiles count (head): <Badge variant="secondary">{result.checks.profilesCount ?? "n/a"}</Badge></div>
                      </div>
                    </div>
                    <div className="mt-4">
                      <pre className="text-xs bg-muted/50 rounded p-3 overflow-auto">{JSON.stringify(result, null, 2)}</pre>
                    </div>
                  </>
                ) : (
                  // Use the helper to avoid union access errors
                  renderErrorBlock(result as HealthErr)
                )}
              </CardContent>
            </Card>
          </div>
        </AppLayout>
      );
    }
