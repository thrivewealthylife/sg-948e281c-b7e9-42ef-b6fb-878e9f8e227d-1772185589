import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { supabase } from "@/integrations/supabase/client";

export default function TestProfileDebugPage() {
  const { user, profile, loading } = useUniversalAuth();
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const runDiagnostic = async () => {
    setIsLoading(true);
    setError(null);
    setDebugInfo(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        setError("No active session found");
        return;
      }

      const response = await fetch("/api/admin/debug-profile", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to run diagnostic");
        return;
      }

      setDebugInfo(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const fixProfile = async () => {
    if (!debugInfo?.diagnosis?.needsRepair) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        setError("No active session found");
        return;
      }

      // Call the new fix-profile-id API
      const response = await fetch("/api/admin/fix-profile-id", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to fix profile");
        return;
      }

      setSuccessMessage("✅ Profile ID fixed successfully! You can now proceed with checkout.");
      
      // Re-run diagnostic to verify fix
      await runDiagnostic();
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <p>Loading...</p>
        </div>
      </AppLayout>
    );
  }

  if (!user) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Authentication Required</CardTitle>
              <CardDescription>Please sign in to use the profile diagnostic tool</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Profile Diagnostic Tool</CardTitle>
            <CardDescription>
              This tool helps diagnose profile-related issues with your account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Current Context */}
            <div>
              <h3 className="text-lg font-semibold mb-2">Current Context</h3>
              <div className="space-y-1 text-sm">
                <p><strong>User ID:</strong> {user.id}</p>
                <p><strong>Email:</strong> {user.email}</p>
                <p><strong>Profile Loaded:</strong> {profile ? "Yes" : "No"}</p>
                {profile && (
                  <>
                    <p><strong>Profile Email:</strong> {profile.email}</p>
                    <p><strong>Plan:</strong> {profile.plan}</p>
                    <p><strong>Role:</strong> {profile.role}</p>
                  </>
                )}
              </div>
            </div>

            {/* Run Diagnostic Button */}
            <Button 
              onClick={runDiagnostic} 
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? "Running Diagnostic..." : "Run Profile Diagnostic"}
            </Button>

            {/* Success Message */}
            {successMessage && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-green-800 font-medium">{successMessage}</p>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-red-800 font-medium">Error:</p>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Diagnostic Results */}
            {debugInfo && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Diagnostic Results</h3>
                  
                  {/* Diagnosis Summary */}
                  <div className={`p-4 rounded-md mb-4 ${
                    debugInfo.diagnosis.issue === "PROFILE_OK" 
                      ? "bg-green-50 border border-green-200" 
                      : "bg-yellow-50 border border-yellow-200"
                  }`}>
                    <p className="font-medium">
                      Status: <span className={
                        debugInfo.diagnosis.issue === "PROFILE_OK" 
                          ? "text-green-700" 
                          : "text-yellow-700"
                      }>
                        {debugInfo.diagnosis.issue}
                      </span>
                    </p>
                    {debugInfo.diagnosis.needsRepair && (
                      <div className="mt-2">
                        <p className="text-sm text-yellow-700 mb-2">
                          Your profile ID doesn't match your auth ID. This can cause checkout issues.
                        </p>
                        <Button 
                          onClick={fixProfile}
                          disabled={isLoading}
                          variant="outline"
                          size="sm"
                        >
                          {isLoading ? "Fixing..." : "Fix Profile"}
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Detailed Results */}
                  <div className="space-y-3">
                    <details className="border rounded-md p-3">
                      <summary className="cursor-pointer font-medium">Auth Information</summary>
                      <pre className="mt-2 text-xs overflow-auto">
                        {JSON.stringify(debugInfo.auth, null, 2)}
                      </pre>
                    </details>

                    <details className="border rounded-md p-3">
                      <summary className="cursor-pointer font-medium">Profile by ID Lookup</summary>
                      <pre className="mt-2 text-xs overflow-auto">
                        {JSON.stringify(debugInfo.profileById, null, 2)}
                      </pre>
                    </details>

                    <details className="border rounded-md p-3">
                      <summary className="cursor-pointer font-medium">Profile by Email Lookup</summary>
                      <pre className="mt-2 text-xs overflow-auto">
                        {JSON.stringify(debugInfo.profileByEmail, null, 2)}
                      </pre>
                    </details>

                    <details className="border rounded-md p-3">
                      <summary className="cursor-pointer font-medium">Full Diagnosis</summary>
                      <pre className="mt-2 text-xs overflow-auto">
                        {JSON.stringify(debugInfo.diagnosis, null, 2)}
                      </pre>
                    </details>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
