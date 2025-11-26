
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState&lt;string | null&gt;(null);
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState&lt;string&gt;("Processing callback...");

  useEffect(() =&gt; {
    const handleCallback = async () =&gt; {
      try {
        // Pure Supabase Auth callback: no OAuth-Server handling
        setStatus("Completing sign in...");

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("Session error:", sessionError);

          if (
            sessionError.message?.includes("storage") ||
            sessionError.message?.includes("localStorage")
          ) {
            setStatus("Storage access blocked - attempting recovery...");

            const {
              data: { user },
              error: userError,
            } = await supabase.auth.getUser();

            if (!userError && user) {
              setStatus("Session recovered successfully!");
              setTimeout(() =&gt; router.push("/today"), 1000);
              return;
            }
          }

          setError(sessionError.message);
          return;
        }

        if (session) {
          setStatus("Authentication successful!");
          setTimeout(() =&gt; router.push("/today"), 1000);
        } else if (retryCount &lt; 3) {
          setStatus(
            `Waiting for authentication confirmation... (${retryCount + 1}/3)`
          );
          const delay = Math.min(1000 * Math.pow(2, retryCount), 5000);

          setTimeout(async () =&gt; {
            setRetryCount((prev) =&gt; prev + 1);
            const {
              data: { session: retrySession },
              error: retryError,
            } = await supabase.auth.getSession();

            if (retryError) {
              console.error("Retry session error:", retryError);
              setError(retryError.message);
              return;
            }

            if (retrySession) {
              setStatus("Authentication successful!");
              setTimeout(() =&gt; router.push("/today"), 1000);
            } else if (retryCount &gt;= 2) {
              setError(
                "Unable to establish session. Your browser's privacy settings may be blocking authentication. Please try logging in with email and password instead."
              );
            }
          }, delay);
        } else {
          setError(
            "Unable to establish session after multiple attempts. Your browser's privacy settings (tracking prevention) may be blocking authentication. Please try logging in with email and password instead."
          );
        }
      } catch (err) {
        console.error("Unexpected error in callback:", err);
        setError("An unexpected error occurred. Please try again.");
      }
    };

    if (router.isReady) {
      handleCallback();
    }
  }, [router, router.isReady, retryCount]);

  if (error) {
    return (
      &lt;div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex flex-col items-center justify-center p-6 text-white"&gt;
        &lt;div className="max-w-md text-center space-y-6"&gt;
          &lt;div className="flex items-center justify-center"&gt;
            &lt;div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center"&gt;
              &lt;AlertCircle className="h-8 w-8 text-red-400" /&gt;
            &lt;/div&gt;
          &lt;/div&gt;
          &lt;div&gt;
            &lt;h1 className="text-2xl font-semibold mb-2"&gt;Callback Error&lt;/h1&gt;
            &lt;p className="text-white/70 text-sm"&gt;{error}&lt;/p&gt;
          &lt;/div&gt;
          &lt;div className="bg-white/5 border border-white/10 rounded-lg p-4 text-left space-y-2"&gt;
            &lt;p className="text-sm font-semibold text-white/90"&gt;
              💡 Troubleshooting Tips:
            &lt;/p&gt;
            &lt;ul className="text-xs text-white/70 space-y-1 list-disc list-inside"&gt;
              &lt;li&gt;Try signing in with email and password instead&lt;/li&gt;
              &lt;li&gt;Disable "Prevent Cross-Site Tracking" in Safari settings&lt;/li&gt;
              &lt;li&gt;Try using a different browser (Chrome, Firefox)&lt;/li&gt;
              &lt;li&gt;Clear your browser cache and cookies&lt;/li&gt;
            &lt;/ul&gt;
          &lt;/div&gt;
          &lt;div className="flex flex-col gap-3"&gt;
            &lt;Link href="/login"&gt;
              &lt;Button className="w-full bg-white hover:bg-white/90 text-slate-900"&gt;
                Try Email Login
              &lt;/Button&gt;
            &lt;/Link&gt;
            &lt;Link href="/welcome"&gt;
              &lt;Button
                variant="outline"
                className="w-full bg-white/5 border-white/10 text-white hover:bg-white/10"
              &gt;
                Back to Welcome
              &lt;/Button&gt;
            &lt;/Link&gt;
          &lt;/div&gt;
        &lt;/div&gt;
      &lt;/div&gt;
    );
  }

  return (
    &lt;div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex flex-col items-center justify-center p-6 text-white"&gt;
      &lt;div className="flex flex-col items-center space-y-4"&gt;
        {status.includes("successful") ? (
          &lt;div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center"&gt;
            &lt;CheckCircle2 className="h-8 w-8 text-green-400" /&gt;
          &lt;/div&gt;
        ) : (
          &lt;Loader2 className="h-12 w-12 animate-spin text-white" /&gt;
        )}
        &lt;div className="text-center space-y-2"&gt;
          &lt;h1 className="text-2xl font-semibold"&gt;{status}&lt;/h1&gt;
          &lt;p className="text-white/70 text-sm"&gt;
            Please wait while we process your request.
          &lt;/p&gt;
          {retryCount &gt; 0 &amp;&amp; (
            &lt;p className="text-white/50 text-xs"&gt;
              Retrying... ({retryCount}/3)
            &lt;/p&gt;
          )}
        &lt;/div&gt;
      &lt;/div&gt;
    &lt;/div&gt;
  );
}
  