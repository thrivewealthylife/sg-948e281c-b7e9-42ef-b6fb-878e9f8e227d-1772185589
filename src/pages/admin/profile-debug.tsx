import { useState } from "react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RefreshCw, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

export default function ProfileDebugPage() {
  const { user, profile, refreshProfile, accessToken } = useUniversalAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [freshProfile, setFreshProfile] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    setError(null);
    
    try {
      console.log("🔄 Starting force refresh...");
      
      if (typeof window !== "undefined") {
        localStorage.clear();
        console.log("✅ localStorage cleared");
      }
      
      const response = await fetch("/api/admin/refresh-profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
      });
      
      if (!response.ok) {
        let message = `API Error: ${response.statusText || response.status}`;
        try {
          const body = await response.json();
          if (body?.error) {
            message = `API Error: ${body.error}`;
          }
        } catch {
        }
        throw new Error(message);
      }
      
      const data = await response.json();
      console.log("✅ API Response:", data);
      setFreshProfile(data.profile);
      
      await refreshProfile();
      console.log("✅ UAC Context refreshed");
      
      setTimeout(() => {
        window.location.reload();
      }, 1000);
      
    } catch (err: any) {
      console.error("❌ Force refresh error:", err);
      setError(err.message || "Unknown error");
    } finally {
      setIsRefreshing(false);
    }
  };

  const getPlanBadgeColor = (plan?: string) => {
    if (!plan) return "secondary";
    if (plan === "lifetime") return "default";
    if (plan === "premium") return "default";
    return "secondary";
  };

  return (
    <div className="container mx-auto p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Profile Debug Panel</h1>
        <p className="text-muted-foreground">
          Compare cached vs fresh profile data to diagnose sync issues
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <XCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="mb-6">
        <Button 
          onClick={handleForceRefresh} 
          disabled={isRefreshing}
          size="lg"
          className="w-full sm:w-auto"
        >
          {isRefreshing ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Refreshing...
            </>
          ) : (
            <>
              <RefreshCw className="mr-2 h-4 w-4" />
              Force Complete Refresh
            </>
          )}
        </Button>
        <p className="text-sm text-muted-foreground mt-2">
          Clears ALL caches and fetches fresh data from the database
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current UAC Profile */}
        <Card className="border-blue-500/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-blue-500" />
              Current UAC Profile
            </CardTitle>
            <CardDescription>
              Profile from UniversalAuthContext (may be cached)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {profile ? (
              <>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{profile.email || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{profile.full_name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Plan</p>
                  <Badge variant={getPlanBadgeColor(profile.plan)}>
                    {profile.plan || "unknown"}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subscription Type</p>
                  <p className="font-medium">{profile.subscription_type || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subscription Status</p>
                  <p className="font-medium">{profile.subscription_status || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Role</p>
                  <Badge variant="outline">{profile.role || "user"}</Badge>
                </div>
              </>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No profile loaded in UAC</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Fresh Database Profile */}
        <Card className="border-green-500/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-green-500" />
              Fresh Database Profile
            </CardTitle>
            <CardDescription>
              Direct database query after force refresh
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {freshProfile ? (
              <>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{freshProfile.email || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{freshProfile.full_name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Plan</p>
                  <Badge variant={getPlanBadgeColor(freshProfile.plan)}>
                    {freshProfile.plan || "unknown"}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subscription Type</p>
                  <p className="font-medium">{freshProfile.subscription_type || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subscription Status</p>
                  <p className="font-medium">{freshProfile.subscription_status || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Role</p>
                  <Badge variant="outline">{freshProfile.role || "user"}</Badge>
                </div>
                <Alert className="bg-green-500/10 border-green-500/50">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <AlertDescription className="text-green-700 dark:text-green-400">
                    This is the TRUTH from the database
                  </AlertDescription>
                </Alert>
              </>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Click "Force Complete Refresh" to load fresh data
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>

      {/* User Auth Info */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Auth User Info</CardTitle>
          <CardDescription>Information from Supabase Auth</CardDescription>
        </CardHeader>
        <CardContent>
          {user ? (
            <div className="space-y-2">
              <div>
                <p className="text-sm text-muted-foreground">User ID</p>
                <p className="font-mono text-sm">{user.id}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{user.email}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email Verified</p>
                <Badge variant={user.email_confirmed_at ? "default" : "secondary"}>
                  {user.email_confirmed_at ? "Yes" : "No"}
                </Badge>
              </div>
            </div>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>Not authenticated</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="mt-6 border-amber-500/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            How This Works
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="font-semibold">1. Current UAC Profile (Blue)</p>
            <p className="text-muted-foreground">
              Shows what's currently loaded in your app's UniversalAuthContext. 
              This might be cached data (up to 5 minutes old).
            </p>
          </div>
          <div>
            <p className="font-semibold">2. Fresh Database Profile (Green)</p>
            <p className="text-muted-foreground">
              Direct database query that bypasses ALL caches. This is the source of truth.
              Shows what's actually stored in your Supabase database right now.
            </p>
          </div>
          <div>
            <p className="font-semibold">3. Force Complete Refresh</p>
            <p className="text-muted-foreground">
              Clears localStorage, forces a database query, updates UAC context, 
              and reloads the page. This ensures all components see the latest data.
            </p>
          </div>
          <Alert className="mt-4">
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              <strong>Expected behavior:</strong> After clicking "Force Complete Refresh", 
              both profiles should match and show your correct "lifetime" plan.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
