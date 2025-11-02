import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Get the code from the URL (Supabase OAuth flow)
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error("Session error:", sessionError);
          setError(sessionError.message);
          return;
        }

        if (session) {
          // Session established successfully, redirect to home
          router.push("/");
        } else {
          // No session yet, wait a bit and try again
          setTimeout(async () => {
            const { data: { session: retrySession }, error: retryError } = await supabase.auth.getSession();
            
            if (retryError) {
              console.error("Retry session error:", retryError);
              setError(retryError.message);
              return;
            }

            if (retrySession) {
              router.push("/");
            } else {
              setError("Unable to establish session. Please try logging in again.");
            }
          }, 2000);
        }
      } catch (err) {
        console.error("Unexpected error in auth callback:", err);
        setError("An unexpected error occurred. Please try logging in again.");
      }
    };

    handleAuthCallback();
  }, [router]);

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
            <h1 className="text-2xl font-semibold mb-2">Authentication Error</h1>
            <p className="text-white/70">{error}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Link href="/login">
              <Button className="w-full bg-white hover:bg-white/90 text-slate-900">
                Try Again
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
        <Loader2 className="h-12 w-12 animate-spin text-white" />
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-semibold">Completing Sign In...</h1>
          <p className="text-white/70">Please wait while we securely authenticate your account.</p>
        </div>
      </div>
    </div>
  );
}
