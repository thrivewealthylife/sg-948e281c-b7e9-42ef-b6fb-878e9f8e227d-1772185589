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
        return;
      }

      // 2. Wait for profile creation (trigger-based)
      // 3. Fetch the profile ONCE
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

      // 4. Save user + profile into global store (handled automatically by universal-auth)
      
      // 5. Redirect user to the new welcome page (primary post-login landing)
      router.push("/welcome");
    } catch (err) {
      console.error("Auth callback error:", err);
      setError("Authentication failed. Please try again.");
    }
  }

  // 6. If session fails → show error message
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
    </div>
  );
}