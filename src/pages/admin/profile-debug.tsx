import { useState, useEffect } from "react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { profileService } from "@/services/profileService";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, RefreshCw, CheckCircle2, XCircle } from "lucide-react";

export default function ProfileDebugPage() {
  const { user } = useUniversalAuth();
  const [loading, setLoading] = useState(false);
  const [cachedProfile, setCachedProfile] = useState<any>(null);
  const [freshProfile, setFreshProfile] = useState<any>(null);
  const [apiProfile, setApiProfile] = useState<any>(null);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadAllProfiles();
    }
  }, [user]);

  const loadAllProfiles = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // 1. Get cached profile (from localStorage)
      const cached = profileService.getCachedProfile(user.id);
      setCachedProfile(cached);

      // 2. Get fresh profile (from profileService with cache)
      const fresh = await profileService.getProfile(user.id);
      setFreshProfile(fresh);

      // 3. Get AGGRESSIVE fresh profile (bypass all caches)
      const aggressive = await profileService.getProfileFresh(user.id);
      setApiProfile(aggressive);

    } catch (error) {
      console.error("[ProfileDebug] Error loading profiles:", error);
    } finally {
      setLoading(false);
    }
  };

  const forceRefresh = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Clear ALL caches
      profileService.clearCache();
      
      // Force refresh from database
      const fresh = await profileService.forceRefreshProfile(user.id);
      
      if (fresh) {
        setCachedProfile(null);
        setFreshProfile(fresh);
        setApiProfile(fresh);
        setLastRefresh(new Date().toISOString());
        
        // Show success message
        alert(`✅ Profile refreshed successfully!\n\nPlan: ${fresh.plan}\nRole: ${fresh.role}\nSubscription: ${fresh.subscription_type}`);
      }
    } catch (error) {
      console.error("[ProfileDebug] Error forcing refresh:", error);
      alert("❌ Error refreshing profile. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const ProfileCard = ({ title, profile, color }: any) => (
    <Card className={`border-2 ${color}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {profile ? (
            <CheckCircle2 className="h-5 w-5 text-green-500" />
          ) : (
            <XCircle className="h-5 w-5 text-red-500" />
          )}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {profile ? (
          <div className="space-y-2 text-sm font-mono">
            <div><strong>Email:</strong> {profile.email}</div>
            <div><strong>Name:</strong> {profile.full_name || "N/A"}</div>
            <div><strong>Plan:</strong> <span className="font-bold text-lg">{profile.plan}</span></div>
            <div><strong>Role:</strong> {profile.role}</div>
            <div><strong>Sub Type:</strong> {profile.subscription_type}</div>
            <div><strong>Sub Status:</strong> {profile.subscription_status}</div>
            <div><strong>Updated:</strong> {new Date(profile.updated_at).toLocaleString()}</div>
          </div>
        ) : (
          <p className="text-gray-500">No profile data</p>
        )}
      </CardContent>
    </Card>
  );

  if (!user) {
    return (
      <div className="container mx-auto p-8">
        <Card>
          <CardContent className="pt-6">
            <p>Please sign in to view profile debug info</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Profile Debug Panel</h1>
          <p className="text-gray-600">Compare cached vs fresh profile data</p>
        </div>
        <Button
          onClick={forceRefresh}
          disabled={loading}
          size="lg"
          className="gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Refreshing...
            </>
          ) : (
            <>
              <RefreshCw className="h-5 w-5" />
              Force Refresh
            </>
          )}
        </Button>
      </div>

      {lastRefresh && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-6">
            <p className="text-green-800">
              ✅ Last refreshed: {new Date(lastRefresh).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ProfileCard
          title="1. Cached (localStorage)"
          profile={cachedProfile}
          color="border-blue-300"
        />
        <ProfileCard
          title="2. Standard Fetch"
          profile={freshProfile}
          color="border-yellow-300"
        />
        <ProfileCard
          title="3. AGGRESSIVE FRESH"
          profile={apiProfile}
          color="border-green-300"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Understanding the Three Profiles:</h3>
            <ul className="list-disc list-inside space-y-2 text-sm">
              <li><strong>Cached (Blue):</strong> Stored in your browser's localStorage - can be stale</li>
              <li><strong>Standard Fetch (Yellow):</strong> profileService.getProfile() - uses some caching</li>
              <li><strong>AGGRESSIVE FRESH (Green):</strong> Direct database query - bypasses ALL caches</li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-2">What to do:</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm">
              <li>Click <strong>"Force Refresh"</strong> to clear ALL caches and fetch fresh data from database</li>
              <li>Check if the <strong className="text-green-600">AGGRESSIVE FRESH</strong> profile shows your correct plan</li>
              <li>If it shows "lifetime", the database is correct - it's a cache issue</li>
              <li>After force refresh, go back to your main app and check if it's fixed</li>
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
