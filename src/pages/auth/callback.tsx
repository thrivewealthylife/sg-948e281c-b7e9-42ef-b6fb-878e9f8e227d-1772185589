
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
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
      const session = await getSession();

      if (!session) {
        setError("Authentication failed. Please try again.");
        setTimeout(() => router.push("/login"), 2000);
        return;
      }

      const startTime = Date.now();
      const maxWaitTime = 5000;
      let profile = null;

      while (!profile && Date.now() - startTime < maxWaitTime) {
        profile = await fetchProfile();
        
        if (!profile) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      if (!profile) {
        setError("Profile creation is taking longer than expected. Redirecting...");
      }

      router.push("/welcome");
    } catch (err) {
      console.error("Callback error:", err);
      setError("Authentication failed. Please try again.");
      setTimeout(() => router.push("/login"), 2000);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="text-center space-y-4">
        {error ? (
          <>
            <div className="text-red-600 text-lg font-medium">{error}</div>
            <p className="text-gray-600">Redirecting to login...</p>
          </>
        ) : (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-purple-600 mx-auto" />
            <h2 className="text-xl font-semibold text-gray-800">
              Completing authentication...
            </h2>
            <p className="text-gray-600">Please wait a moment</p>
          </>
        )}
      </div>
    </div>
  );
}
