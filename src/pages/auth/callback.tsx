import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { getSession, fetchProfile, getAuthState } from "@/lib/universal-auth";
import { Loader2 } from "lucide-react";

export default function AuthCallback() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    let retryCount = 0;
    const MAX_RETRIES = 5;
    const RETRY_DELAY = 1000;

    async function handleCallback() {
      try {
        // Wait for the OAuth flow to complete
        await new Promise(resolve => setTimeout(resolve, 500));

        // Get the session
        const session = await getSession();

        if (!session?.user) {
          if (retryCount < MAX_RETRIES) {
            retryCount++;
            console.log(`Retry ${retryCount}/${MAX_RETRIES}: Session not ready yet`);
            setTimeout(handleCallback, RETRY_DELAY);
            return;
          }

          if (mounted) {
            setStatus("error");
            setErrorMessage("Authentication failed. Please try again.");
          }
          return;
        }

        console.log("Session established:", session.user.id);

        // CRITICAL: Ensure auth state is fully updated before redirecting
        // Wait a moment for the auth state to propagate through the system
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Verify auth state is actually set
        const authState = getAuthState();
        if (!authState.user) {
          console.warn("Auth state not set yet, waiting longer...");
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Try to fetch profile with retries
        let profile = null;
        let profileRetries = 0;
        const MAX_PROFILE_RETRIES = 3;

        while (!profile && profileRetries < MAX_PROFILE_RETRIES) {
          profile = await fetchProfile();
          
          if (!profile) {
            profileRetries++;
            console.log(`Profile retry ${profileRetries}/${MAX_PROFILE_RETRIES}`);
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }

        if (!mounted) return;

        // Check onboarding status
        const needsOnboarding = !profile?.onboarding_completed;

        if (needsOnboarding) {
          console.log("Redirecting to onboarding");
          router.replace("/onboarding");
        } else {
          console.log("Redirecting to today - NEVER to /welcome");
          // CRITICAL: Always redirect to /today, never to /welcome
          router.replace("/today");
        }

      } catch (error) {
        console.error("Callback error:", error);
        
        if (retryCount < MAX_RETRIES) {
          retryCount++;
          console.log(`Retry ${retryCount}/${MAX_RETRIES} after error`);
          setTimeout(handleCallback, RETRY_DELAY);
          return;
        }

        if (mounted) {
          setStatus("error");
          setErrorMessage("An error occurred during authentication. Please try again.");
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
