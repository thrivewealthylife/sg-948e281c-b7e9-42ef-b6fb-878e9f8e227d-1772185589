import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/services/authService";

export default function LoginPage() {
  const router = useRouter();
  const { login, signInWithGoogle, signInWithFacebook, isLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    // If there is a redirect param, preserve it in sessionStorage for after OAuth
    if (typeof window !== "undefined") {
      const redirect = typeof router.query.redirect === "string" ? router.query.redirect : "";
      if (redirect) {
        sessionStorage.setItem("redirectAfterLogin", redirect);
      }
    }
  }, [router.query.redirect]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResetMessage("");
    setIsSubmitting(true);

    try {
      // OPTIMIZED: Login with minimal blocking
      await login(email, password);
      
      // Show immediate success feedback while redirect happens
      setResetMessage("✅ Login successful! Redirecting...");
      
      // onAuthStateChange will handle redirect
    } catch (err: any) {
      const message = err?.message ?? "Failed to sign in. Please try again.";
      if (message.toLowerCase().includes("invalid email or password")) {
        setError("Invalid email or password. Please check your credentials.");
      } else if (message.toLowerCase().includes("confirm your email")) {
        setError("Please confirm your email address before signing in. Check your inbox for the confirmation link.");
      } else {
        setError(message);
      }
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setError("");
    setResetMessage("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your email address first, then click “Forgot password?”.");
      return;
    }

    setIsResetting(true);
    try {
      const { error: resetError } = await authService.resetPassword(trimmedEmail);
      if (resetError) {
        setError(resetError.message || "Unable to start password reset. Please try again.");
      } else {
        setResetMessage("If an account exists with this email, a password reset link has been sent to your inbox.");
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred while requesting password reset.");
    } finally {
      setIsResetting(false);
    }
  };

  const handleSocialLogin = async (provider: "google" | "facebook") => {
    setError("");
    setResetMessage("");
    setIsSubmitting(true);

    try {
      if (provider === "google") {
        await signInWithGoogle();
      } else {
        await signInWithFacebook();
      }
      // Supabase will redirect away
    } catch (err: any) {
      setError(err?.message || "Social login failed. Please try again.");
      setIsSubmitting(false);
    }
  };

  const disabled = isSubmitting || isResetting || isLoading;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex flex-col">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-purple-900/10 to-transparent"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80"></div>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-6 sm:space-y-8">
          <div className="text-center space-y-3 sm:space-y-4">
            <div className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl">
              <svg className="w-7 h-7 sm:w-8 sm:h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Welcome Back</h1>
              <p className="text-white/70 mt-2 text-sm sm:text-base">Sign in to continue your transformation</p>
            </div>
          </div>

          <Card className="bg-slate-900/90 backdrop-blur-xl shadow-2xl border-white/10">
            <div className="p-6 sm:p-8 space-y-5 sm:space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                {(error || resetMessage) && (
                  <div
                    className={`p-3 sm:p-4 rounded-xl text-xs sm:text-sm leading-relaxed ${
                      error
                        ? "bg-red-500/10 border border-red-500/20 text-red-400"
                        : "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                    }`}
                  >
                    {error || resetMessage}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-2 text-sm font-medium text-white/90">
                    <Mail className="w-4 h-4 text-white/70" />
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={disabled}
                    className="h-11 sm:h-12 bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/30 focus:bg-white/10 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="flex items-center gap-2 text-sm font-medium text-white/90">
                    <Lock className="w-4 h-4 text-white/70" />
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={disabled}
                      className="h-11 sm:h-12 bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/30 focus:bg-white/10 pr-12 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={disabled}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors disabled:opacity-50"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      disabled={disabled}
                      className="text-xs sm:text-sm text-white/70 hover:text-white underline-offset-2 hover:underline transition-colors disabled:opacity-50"
                    >
                      {isResetting ? "Sending reset link..." : "Forgot password?"}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="max-w-sm mx-auto w-full h-11 sm:h-12 bg-white hover:bg-white/90 text-slate-900 shadow-lg text-sm sm:text-base font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={disabled}
                >
                  {isSubmitting ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-2 h-5 w-5 text-slate-900"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2" />
                    </>
                  )}
                </Button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10"></div>
                </div>
                <div className="relative flex justify-center text-xs sm:text-sm">
                  <span className="px-3 sm:px-4 bg-slate-900/90 text-white/60">Or continue with</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-3 max-w-sm mx-auto">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-12 bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white hover:border-white/20 transition-all text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleSocialLogin("google")}
                  disabled={disabled}
                >
                  {/* Google icon */}
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="currentColor"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-12 bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white hover:border-white/20 transition-all text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleSocialLogin("facebook")}
                  disabled={disabled}
                >
                  {/* Facebook icon */}
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  Facebook
                </Button>
              </div>

              <div className="text-center text-xs sm:text-sm space-y-2">
                <p className="text-white/60">
                  New to Thrive Wealthy Life?{" "}
                  <Link
                    href="/register"
                    className="text-white hover:underline font-semibold transition-colors"
                  >
                    Create free account
                  </Link>
                </p>
                <Link
                  href="/welcome"
                  className="block text-white/80 hover:underline font-medium transition-colors"
                >
                  Back to welcome
                </Link>
              </div>
            </div>
          </Card>

          <div className="text-center px-4">
            <p className="text-xs text-white/40 max-w-md mx-auto leading-relaxed">
              By continuing, you agree to our{" "}
              <Link
                href="/legal"
                className="underline hover:text-white/60 transition-colors"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/legal"
                className="underline hover:text-white/60 transition-colors"
              >
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>
      </div>

      <footer className="relative z-10 py-6 sm:py-8 px-4 border-t border-white/5 bg-black/20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6">
            <p className="text-sm sm:text-base text-white/60 text-center">
              © {new Date().getFullYear()} Thrive Wealthy Life
            </p>
            <div className="hidden sm:block w-px h-4 bg-white/20"></div>
            <div className="flex items-center gap-4 text-xs sm:text-sm text-white/50">
              <Link href="/legal" className="hover:text-white/80 transition-colors">
                Terms
              </Link>
              <span className="text-white/20">•</span>
              <Link href="/legal" className="hover:text-white/80 transition-colors">
                Privacy
              </Link>
              <span className="text-white/20">•</span>
              <Link href="/help" className="hover:text-white/80 transition-colors">
                Help
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
