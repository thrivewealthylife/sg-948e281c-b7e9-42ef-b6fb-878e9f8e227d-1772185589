import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { fetchProfile, getAuthState } from "@/lib/universal-auth";
import { Loader2 } from "lucide-react";

export default function AuthCallback() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    let mounted = true;

    async function handleCallback() {
      try {
        console.log("[Auth Callback] Starting OAuth callback handling...");

        // CRITICAL: Exchange the code for a session
        // This is required for OAuth flows (Google, etc.)
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("[Auth Callback] Session error:", sessionError);
          throw sessionError;
        }

        if (!session) {
          console.error("[Auth Callback] No session found after OAuth");
          if (mounted) {
            setStatus("error");
            setErrorMessage("Authentication failed. Please try again.");
          }
          return;
        }

        console.log("[Auth Callback] Session established:", session.user.id);

        // Wait for auth state to update
        await new Promise(resolve => setTimeout(resolve, 500));

        // Fetch profile
        const profile = await fetchProfile(session.user.id);

        if (!mounted) return;

        console.log("[Auth Callback] Profile loaded:", { 
          hasProfile: !!profile,
          onboardingComplete: profile?.onboarding_completed 
        });

        // Check if onboarding is needed
        const needsOnboarding = !profile?.onboarding_completed;

        if (needsOnboarding) {
          console.log("[Auth Callback] Redirecting to onboarding");
          router.replace("/onboarding");
        } else {
          console.log("[Auth Callback] Redirecting to today");
          router.replace("/today");
        }

      } catch (error) {
        console.error("[Auth Callback] Error:", error);

        if (mounted) {
          setStatus("error");
          setErrorMessage(error instanceof Error ? error.message : "An error occurred during authentication.");
        }
      }
    }

    handleCallback();

    return () => {
      mounted = false;
    };
  }, [router]);

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 via-white to-orange-50">
        <div className="text-center max-w-md px-4">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Authentication Error</h2>
          <p className="text-gray-600 mb-6">{errorMessage}</p>
          <button
            onClick={() => router.push("/login")}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-cyan-700 transition-all"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      <div className="text-center">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-indigo-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg mb-6 animate-pulse">
          <Loader2 className="h-8 w-8 text-white animate-spin" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Completing Sign In</h2>
        <p className="text-gray-600">Please wait while we set up your account...</p>
        <div className="mt-8 flex items-center justify-center space-x-2">
          <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>
    </div>
  );
}