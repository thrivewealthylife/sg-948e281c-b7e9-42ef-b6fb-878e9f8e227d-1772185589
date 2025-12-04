import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { loginWithEmail, loginWithGoogle, isAuthenticated, loading: authLoading } = useUniversalAuth();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // CRITICAL: Default redirect should be /today (which redirects to homepage)
  // This matches the OAuth callback flow: /auth/callback → /today → /
  const redirectPath = typeof router.query.redirect === "string" ? router.query.redirect : "/today";

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace(redirectPath);
    }
  }, [authLoading, isAuthenticated, redirectPath, router]);

  async function handleEmailLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setEmailSubmitting(true);

    try {
      const { error } = await loginWithEmail(email, password);
      
      if (error) {
        setError(error.message || "Invalid email or password");
        setEmailSubmitting(false);
      } else {
        // Success - redirect handled by auth context
        router.push(redirectPath);
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
      setEmailSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setGoogleSubmitting(true);

    try {
      const { error } = await loginWithGoogle();
      
      if (error) {
        setError(error.message || "Google sign-in failed");
        setGoogleSubmitting(false);
      }
      // Success - OAuth redirect will happen automatically
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
      setGoogleSubmitting(false);
    }
  }

  const isBusy = emailSubmitting || googleSubmitting || authLoading;

  // Show loading state while checking auth
  if (authLoading && !isBusy) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-indigo-600" />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 bg-white backdrop-blur-sm">
        <CardHeader className="space-y-3 pb-8 pt-8">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-indigo-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <CardTitle className="text-3xl font-bold text-center bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
            Welcome Back
          </CardTitle>
          <CardDescription className="text-center text-base text-gray-700">
            Sign in to continue your journey
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6 pb-8">
          {error && (
            <Alert variant="destructive" className="animate-in fade-in slide-in-from-top-2 duration-300 border-red-200 bg-red-50">
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Google Sign In Button */}
          <Button
            type="button"
            variant="outline"
            className="w-full h-12 text-base font-semibold text-gray-700 border-2 hover:border-indigo-300 hover:bg-indigo-50 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleGoogleLogin}
            disabled={isBusy}
          >
            {googleSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin mr-2 text-gray-700" />
                <span className="text-gray-700">Connecting...</span>
              </>
            ) : (
              <>
                <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span className="text-gray-700">Continue with Google</span>
              </>
            )}
          </Button>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-4 text-gray-600 font-medium tracking-wide">Or sign in with email</span>
            </div>
          </div>

          {/* Email Login Form */}
          <form onSubmit={handleEmailLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold text-gray-900">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isBusy}
                className="h-11 text-gray-900 border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 placeholder:text-gray-500 bg-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-semibold text-gray-900">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isBusy}
                className="h-11 text-gray-900 border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 placeholder:text-gray-500 bg-white"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 transition-all duration-200 active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed" 
              disabled={isBusy}
            >
              {emailSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin mr-2 text-white" />
                  <span className="text-white">Signing in...</span>
                </>
              ) : (
                <span className="text-white">Sign In</span>
              )}
            </Button>
          </form>

          {/* Register Link */}
          <div className="text-center text-sm pt-2">
            <span className="text-gray-700">Don&apos;t have an account? </span>
            <Link 
              href="/register" 
              className="text-indigo-600 hover:text-indigo-700 hover:underline font-semibold transition-colors"
            >
              Create one now
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}