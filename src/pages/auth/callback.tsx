import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { getSession, fetchProfile } from "@/lib/universal-auth";
import { Loader2 } from "lucide-react";

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Completing sign in...");

  useEffect(() => {
    handleCallback();
  }, []);

  async function handleCallback() {
    try {
      setStatus("Verifying authentication...");

      // 1. Read the Supabase session with timeout protection
      const sessionPromise = getSession();
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => {
          console.warn("[Callback] Session fetch timed out");
          resolve(null);
        }, 5000)
      );

      const session = await Promise.race([sessionPromise, timeoutPromise]);

      if (!session) {
        setError("Authentication failed. Please try again.");
        setTimeout(() => router.push("/login"), 2000);
        return;
      }

      setStatus("Loading your profile...");

      // 2. Wait for profile creation with exponential backoff
      const maxAttempts = 8; // Reduced from 10 for faster feedback
      let profile = null;
      let delay = 300; // Start with 300ms

      for (let i = 0; i < maxAttempts; i++) {
        profile = await fetchProfile();
        
        if (profile) {
          break; // Profile found, exit loop
        }
        
        // Exponential backoff: 300ms, 600ms, 1200ms, etc.
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay = Math.min(delay * 2, 2000); // Cap at 2 seconds
      }

      // 3. Determine redirect based on onboarding status
      if (!profile) {
        // Profile creation timed out - redirect to onboarding anyway
        console.warn("[Callback] Profile fetch timed out, redirecting to onboarding");
        router.push("/onboarding");
        return;
      }

      setStatus("Redirecting...");

      // Check if user needs onboarding
      if (!profile.full_name || !profile.plan) {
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
        <div className="text-center space-y-4 px-4">
          <div className="text-red-600 text-lg font-semibold">{error}</div>
          <div className="text-gray-600 text-sm">Redirecting to login...</div>
        </div>
      </div>
    );
  }

  // Show loading state with status
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="text-center space-y-6 px-4">
        <div className="relative">
          <Loader2 className="h-16 w-16 animate-spin text-purple-600 mx-auto" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-12 w-12 rounded-full bg-purple-100 animate-pulse" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="text-gray-900 text-lg font-semibold">{status}</div>
          <div className="text-gray-600 text-sm">This will only take a moment</div>
        </div>
      </div>
    </div>
  );
}