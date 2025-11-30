
import { useEffect, useState } from "react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { 
  isHardcodedAdmin, 
  isAdminRole, 
  isUserAdmin, 
  adminBypassAllChecks,
  checkAdminAccess 
} from "@/lib/admin-whitelist";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { profileService } from "@/services/profileService";

/**
 * ADMIN ACCESS TESTING PAGE
 * 
 * This page helps debug admin access issues by showing:
 * - Current user data
 * - Admin whitelist status
 * - Authorization checks
 * - Profile data
 */
export default function TestAdminAccess() {
  const { user, profile, loading, refreshProfile } = useUniversalAuth();
  const [testResults, setTestResults] = useState<any>(null);

  useEffect(() => {
    if (!loading && user) {
      runTests();
    }
  }, [user, profile, loading]);

  const runTests = async () => {
    console.log("🧪 Running admin access tests...");

    const results = {
      timestamp: new Date().toISOString(),
      user: {
        id: user?.id,
        email: user?.email,
        emailConfirmed: user?.email_confirmed_at,
      },
      profile: {
        id: profile?.id,
        email: profile?.email,
        role: profile?.role,
        plan: profile?.plan,
        isSuperAdmin: profile?.is_super_admin,
      },
      adminChecks: {
        isHardcodedAdmin: isHardcodedAdmin(user?.email),
        isAdminRole: isAdminRole(profile?.role),
        isUserAdmin: isUserAdmin(user?.email, profile?.role),
        adminBypass: adminBypassAllChecks(user?.email, profile?.role),
      },
      detailedCheck: checkAdminAccess({
        email: user?.email,
        role: profile?.role,
      }),
    };

    console.log("📊 Test Results:", results);
    setTestResults(results);
  };

  const handleRefreshProfile = async () => {
    console.log("🔄 Refreshing profile...");
    await refreshProfile();
    setTimeout(runTests, 1000);
  };

  const handleRepairProfile = async () => {
    if (!profile) return;
    
    console.log("🔧 Repairing admin profile...");
    try {
      await profileService.autoRepairAdminProfile(profile);
      await refreshProfile();
      setTimeout(runTests, 1000);
    } catch (error) {
      console.error("❌ Repair failed:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">Admin Access Test Page</h1>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>User Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 font-mono text-sm">
              <div><strong>UUID:</strong> {user?.id || "N/A"}</div>
              <div><strong>Email:</strong> {user?.email || "N/A"}</div>
              <div><strong>Email Confirmed:</strong> {user?.email_confirmed_at || "N/A"}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 font-mono text-sm">
              <div><strong>Profile UUID:</strong> {profile?.id || "N/A"}</div>
              <div><strong>Email:</strong> {profile?.email || "N/A"}</div>
              <div><strong>Name:</strong> {profile?.full_name || "N/A"}</div>
              <div><strong>Role:</strong> {profile?.role || "N/A"}</div>
              <div><strong>Plan:</strong> {profile?.plan || "N/A"}</div>
              <div><strong>Is Super Admin:</strong> {profile?.is_super_admin ? "✅ Yes" : "❌ No"}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Admin Whitelist Checks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 font-mono text-sm">
              <div>
                <strong>isHardcodedAdmin:</strong>{" "}
                {isHardcodedAdmin(user?.email) ? "✅ YES" : "❌ NO"}
              </div>
              <div>
                <strong>isAdminRole:</strong>{" "}
                {isAdminRole(profile?.role) ? "✅ YES" : "❌ NO"}
              </div>
              <div>
                <strong>isUserAdmin:</strong>{" "}
                {isUserAdmin(user?.email, profile?.role) ? "✅ YES" : "❌ NO"}
              </div>
              <div>
                <strong>adminBypassAllChecks:</strong>{" "}
                {adminBypassAllChecks(user?.email, profile?.role) ? "✅ YES (FULL ACCESS)" : "❌ NO"}
              </div>
            </div>
          </CardContent>
        </Card>

        {testResults && (
          <Card>
            <CardHeader>
              <CardTitle>Detailed Test Results</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted p-4 rounded-lg overflow-auto text-xs">
                {JSON.stringify(testResults, null, 2)}
              </pre>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-4">
          <Button onClick={handleRefreshProfile}>
            🔄 Refresh Profile
          </Button>
          <Button onClick={handleRepairProfile} variant="destructive">
            🔧 Repair Admin Profile
          </Button>
          <Button onClick={runTests} variant="outline">
            🧪 Re-run Tests
          </Button>
        </div>
      </div>
    </div>
  );
}
