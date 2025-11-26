
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState<string>("Processing callback...");

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Check if this is an OAuth authorization callback
        const { code, state, redirect_uri } = router.query;
        
        if (code && typeof code === "string" && state && typeof state === "string") {
          // This is an OAuth authorization callback from the consent page
          setStatus("Completing OAuth authorization...");
          
          // Validate that we have a redirect_uri
          if (!redirect_uri || typeof redirect_uri !== "string") {
            setError("Invalid OAuth callback: missing redirect_uri");
            return;
          }

          // Build the redirect URL with the authorization code and state
          const redirectUrl = new URL(redirect_uri);
          redirectUrl.searchParams.set("code", code);
          redirectUrl.searchParams.set("state", state);

          setStatus("Authorization successful! Redirecting to application...");
          
          // Redirect to the third-party application
          setTimeout(() => {
            window.location.href = redirectUrl.toString();
          }, 1000);
          
          return;
        }

        // If not an OAuth callback, handle as regular Supabase Auth callback
        setStatus("Completing sign in...");
        
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error("Session error:", sessionError);
          
          if (sessionError.message?.includes("storage") || sessionError.message?.includes("localStorage")) {
            setStatus("Storage access blocked - attempting recovery...");
            
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            
            if (!userError && user) {
              setStatus("Session recovered successfully!");
              setTimeout(() => router.push("/today"), 1000);
              return;
            }
          }
          
          setError(sessionError.message);
          return;
        }

        if (session) {
          setStatus("Authentication successful!");
          setTimeout(() => router.push("/today"), 1000);
        } else if (retryCount < 3) {
          setStatus(`Waiting for authentication confirmation... (${retryCount + 1}/3)`);
          const delay = Math.min(1000 * Math.pow(2, retryCount), 5000);
          
          setTimeout(async () => {
            setRetryCount(prev => prev + 1);
            const { data: { session: retrySession }, error: retryError } = await supabase.auth.getSession();
            
            if (retryError) {
              console.error("Retry session error:", retryError);
              setError(retryError.message);
              return;
            }

            if (retrySession) {
              setStatus("Authentication successful!");
              setTimeout(() => router.push("/today"), 1000);
            } else if (retryCount >= 2) {
              setError("Unable to establish session. Your browser's privacy settings may be blocking authentication. Please try logging in with email and password instead.");
            }
          }, delay);
        } else {
          setError("Unable to establish session after multiple attempts. Your browser's privacy settings (tracking prevention) may be blocking authentication. Please try logging in with email and password instead.");
        }
      } catch (err) {
        console.error("Unexpected error in callback:", err);
        setError("An unexpected error occurred. Please try again.");
      }
    };

    // Only run when router is ready
    if (router.isReady) {
      handleCallback();
    }
  }, [router, router.isReady, retryCount]);

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex flex-col items-center justify-center p-6 text-white">
        <div className="max-w-md text-center space-y-6">
          <div className="flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
              <AlertCircle className="h-8 w-8 text-red-400" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-semibold mb-2">Callback Error</h1>
            <p className="text-white/70 text-sm">{error}</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-left space-y-2">
            <p className="text-sm font-semibold text-white/90">💡 Troubleshooting Tips:</p>
            <ul className="text-xs text-white/70 space-y-1 list-disc list-inside">
              <li>Try signing in with email and password instead</li>
              <li>Disable "Prevent Cross-Site Tracking" in Safari settings</li>
              <li>Try using a different browser (Chrome, Firefox)</li>
              <li>Clear your browser cache and cookies</li>
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <Link href="/login">
              <Button className="w-full bg-white hover:bg-white/90 text-slate-900">
                Try Email Login
              </Button>
            </Link>
            <Link href="/welcome">
              <Button variant="outline" className="w-full bg-white/5 border-white/10 text-white hover:bg-white/10">
                Back to Welcome
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex flex-col items-center justify-center p-6 text-white">
      <div className="flex flex-col items-center space-y-4">
        {status.includes("successful") ? (
          <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8 text-green-400" />
          </div>
        ) : (
          <Loader2 className="h-12 w-12 animate-spin text-white" />
        )}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-semibold">{status}</h1>
          <p className="text-white/70 text-sm">Please wait while we process your request.</p>
          {retryCount > 0 && (
            <p className="text-white/50 text-xs">Retrying... ({retryCount}/3)</p>
          )}
        </div>
      </div>
    </div>
  );
}
