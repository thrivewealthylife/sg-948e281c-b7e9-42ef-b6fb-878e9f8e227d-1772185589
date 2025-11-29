import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { fetchProfile, getSession } from "@/lib/universal-auth";
import { Loader2 } from "lucide-react";

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    handleCallback();
  }, []);

  async function handleCallback() {
    try {
      // 1. Read the Supabase session
      const session = await getSession();

      if (!session) {
        setError("Authentication failed. Please try again.");
        setTimeout(() => router.push("/login"), 2000);
        return;
      }

      // 2. Wait for profile creation (trigger-based)
      // 3. Fetch the profile with retries
      const maxAttempts = 10; // 5 seconds total (500ms * 10)
      let profile = null;

      for (let i = 0; i < maxAttempts; i++) {
        profile = await fetchProfile();
        
        if (profile) {
          break; // Profile found, exit loop
        }
        
        // Wait 500ms before next attempt
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // 4. Determine redirect based on onboarding status
      if (!profile?.full_name || !profile?.plan) {
        // User needs onboarding
        router.push("/onboarding");
      } else {
        // User is fully onboarded, go to main app
        router.push("/today");
      }
    } catch (err) {
      console.error("Auth callback error:", err);
      setError("Authentication failed. Please try again.");
      setTimeout(() => router.push("/login"), 2000);
    }
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50">
        <div className="text-center space-y-4">
          <div className="text-red-600 text-lg font-semibold">{error}</div>
          <div className="text-gray-600 text-sm">Redirecting to login...</div>
        </div>
      </div>
    );
  }

  // Show loading state
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="text-center space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-purple-600 mx-auto" />
        <div className="text-gray-600 text-sm">Completing sign in...</div>
      </div>
    </div>
  );
}