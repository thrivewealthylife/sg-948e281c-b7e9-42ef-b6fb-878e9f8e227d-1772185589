import { useState, useEffect } from "react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { profileService } from "@/services/profileService";
import { 
  isSuperAdmin, 
  isUserSuperAdmin,
  SUPER_ADMIN_LIST 
} from "@/lib/super-admin";
import { 
  isHardcodedAdmin,
  isUserAdmin,
  adminBypassAllChecks,
  ADMIN_WHITELIST 
} from "@/lib/admin-whitelist";

export default function DebugAdminFlow() {
  const { user, profile, loading } = useUniversalAuth();
  const [dbProfile, setDbProfile] = useState<any>(null);
  const [authUser, setAuthUser] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const addLog = (message: string) => {
    if (!mounted) return; // Don't generate timestamps during SSR
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev]);
    console.log(`[Debug] ${message}`);
  };

  useEffect(() => {
    async function loadDebugData() {
      if (!user) return;

      addLog("🔍 Loading debug data...");

      // Get auth user
      const { data: { user: authUserData } } = await supabase.auth.getUser();
      setAuthUser(authUserData);
      addLog(`✅ Auth user loaded: ${authUserData?.email}`);

      // Get database profile directly
      const { data: dbProfileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) {
        addLog(`❌ Database profile error: ${error.message}`);
      } else {
        setDbProfile(dbProfileData);
        addLog(`✅ Database profile loaded: role=${dbProfileData?.role}, plan=${dbProfileData?.plan}`);
      }
    }

    loadDebugData();
  }, [user?.id]);

  const testAdminChecks = () => {
    if (!user || !profile) return;

    addLog("🧪 Running admin detection tests...");

    // Super Admin checks
    const isSA = isSuperAdmin(user.email);
    const isUserSA = isUserSuperAdmin(user);
    addLog(`Super Admin Email Check: ${isSA ? "✅ YES" : "❌ NO"}`);
    addLog(`Super Admin User Check: ${isUserSA ? "✅ YES" : "❌ NO"}`);

    // Admin Whitelist checks
    const isHardcoded = isHardcodedAdmin(user.email);
    const isAdmin = isUserAdmin(profile.email, profile.role);
    const bypassEnabled = adminBypassAllChecks(profile.email, profile.role);
    addLog(`Hardcoded Admin: ${isHardcoded ? "✅ YES" : "❌ NO"}`);
    addLog(`Admin Whitelist: ${isAdmin ? "✅ YES" : "❌ NO"}`);
    addLog(`Bypass Enabled: ${bypassEnabled ? "✅ YES" : "❌ NO"}`);
  };

  const forceRepairProfile = async () => {
    if (!user) return;

    addLog("🔧 Force repairing profile...");

    try {
      const refreshed = await profileService.forceRefreshProfile(user.id);
      if (refreshed) {
        setDbProfile(refreshed);
        addLog(`✅ Profile repaired: role=${refreshed.role}, plan=${refreshed.plan}`);
      } else {
        addLog("❌ Profile repair failed");
      }
    } catch (error: any) {
      addLog(`❌ Repair error: ${error.message}`);
    }
  };

  const clearCacheAndReload = async () => {
    addLog("🔄 Clearing cache and reloading...");
    profileService.clearCache();
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle>🚫 Not Authenticated</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Please log in to use this debug tool.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>🔬 Admin Flow Debugger</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Current State:</h3>
            <div className="space-y-2">
              <div>
                <strong>Email:</strong> {user.email}
                {isSuperAdmin(user.email) && (
                  <Badge className="ml-2 bg-purple-500">SUPER ADMIN</Badge>
                )}
                {isHardcodedAdmin(user.email) && (
                  <Badge className="ml-2 bg-blue-500">ADMIN WHITELIST</Badge>
                )}
              </div>
              <div>
                <strong>UUID:</strong> {user.id}
              </div>
              <div>
                <strong>Profile Role:</strong> {profile?.role || "N/A"}
              </div>
              <div>
                <strong>Profile Plan:</strong> {profile?.plan || "N/A"}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={testAdminChecks}>
              🧪 Run Admin Tests
            </Button>
            <Button onClick={forceRepairProfile} variant="outline">
              🔧 Force Repair
            </Button>
            <Button onClick={clearCacheAndReload} variant="destructive">
              🔄 Clear & Reload
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>📊 Comparison View</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Auth User:</h4>
              <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify({
                  email: authUser?.email,
                  id: authUser?.id,
                  created_at: authUser?.created_at
                }, null, 2)}
              </pre>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Context Profile:</h4>
              <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify({
                  email: profile?.email,
                  role: profile?.role,
                  plan: profile?.plan,
                  id: profile?.id
                }, null, 2)}
              </pre>
            </div>
            <div>
              <h4 className="font-semibold mb-2">DB Profile:</h4>
              <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify({
                  email: dbProfile?.email,
                  role: dbProfile?.role,
                  plan: dbProfile?.plan,
                  id: dbProfile?.id
                }, null, 2)}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>📝 Debug Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-black text-green-400 p-4 rounded font-mono text-sm max-h-96 overflow-auto">
            {logs.length === 0 ? (
              <div className="text-gray-500">No logs yet. Click "Run Admin Tests" to start.</div>
            ) : (
              logs.map((log, i) => (
                <div key={i}>{log}</div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>📋 Whitelists</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Super Admin List:</h4>
              <ul className="list-disc list-inside">
                {SUPER_ADMIN_LIST.map(email => (
                  <li key={email}>{email}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Admin Whitelist:</h4>
              <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify(ADMIN_WHITELIST, null, 2)}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
