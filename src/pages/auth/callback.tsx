
import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Loader2 } from "lucide-react";

export default function AuthCallback() {
  const router = useRouter();
  const { checkUser } = useAuth();

  useEffect(() => {
    // When the page loads, the user is redirected from the OAuth provider.
    // The session is set in the background by the Supabase client library.
    // We just need to check the user session and redirect them.
    const handleAuthCallback = async () => {
      await checkUser(); // This will update the AuthContext
      router.push("/"); // Redirect to the main app page
    };

    handleAuthCallback();
  }, [router, checkUser]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex flex-col items-center justify-center p-6 text-white">
        <div className="flex items-center space-x-3">
            <Loader2 className="h-8 w-8 animate-spin" />
            <h1 className="text-2xl font-semibold">Authenticating...</h1>
        </div>
        <p className="mt-4 text-white/70">Please wait while we securely sign you in.</p>
    </div>
  );
}
