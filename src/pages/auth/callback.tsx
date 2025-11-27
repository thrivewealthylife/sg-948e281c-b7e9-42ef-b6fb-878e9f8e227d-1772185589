import React, { useEffect, useState } from "react";
import type { NextPage } from "next";
import Head from "next/head";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Lock, Eye, EyeOff, CheckCircle } from "lucide-react";

const AuthCallbackPage: NextPage = () => {
  const router = useRouter();
  const [status, setStatus] = useState<string>("Completing sign in...");
  const [error, setError] = useState<string | null>(null);
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  const [tokenExpired, setTokenExpired] = useState(false);
  
  // Password reset form state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  useEffect(() => {
    // CRITICAL: Password reset links from Supabase contain the recovery token in the URL HASH
    // Format: https://app.thrivewealthylife.com/auth/callback#access_token=xxx&refresh_token=xxx&type=recovery
    
    // Check if we've already processed this token to prevent re-use
    const tokenProcessed = sessionStorage.getItem("password_reset_token_processed");
    
    if (tokenProcessed === "true") {
      console.log("[AuthCallback] Token already processed - showing password reset form");
      setIsPasswordReset(true);
      setStatus("Please enter your new password");
      return;
    }

    // Parse URL hash parameters (this is where Supabase puts recovery tokens)
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");
    const type = hashParams.get("type");
    const errorParam = hashParams.get("error");
    const errorDescription = hashParams.get("error_description");
    
    // Check for errors in hash first
    if (errorParam) {
      console.error("[AuthCallback] Hash error:", errorParam, errorDescription);
      
      if (errorParam.includes("expired") || errorParam.includes("invalid") || 
          (errorDescription && (errorDescription.includes("expired") || errorDescription.includes("invalid")))) {
        setTokenExpired(true);
        setError("This password reset link has expired or has already been used. Please request a new password reset link.");
      } else {
        setError(errorDescription || errorParam || "Authentication failed. Please try again.");
      }
      return;
    }
    
    // CRITICAL: Handle recovery type (password reset) - tokens are in hash, not query params
    if (type === "recovery" && accessToken && refreshToken) {
      console.log("[AuthCallback] Password reset recovery token detected in hash");
      setStatus("Verifying password reset link...");
      
      // Use setSession to establish the recovery session
      supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      }).then(({ data, error: sessionError }) => {
        if (sessionError) {
          console.error("[AuthCallback] setSession error:", sessionError);
          
          if (sessionError.message.includes("expired") || sessionError.message.includes("invalid") || 
              sessionError.message.includes("not found")) {
            setTokenExpired(true);
            setError("This password reset link has expired or has already been used. Please request a new password reset link.");
          } else {
            setError(sessionError.message || "Failed to verify password reset link. Please try again.");
          }
          return;
        }
        
        if (data.session) {
          console.log("[AuthCallback] Recovery session established successfully");
          // Mark token as processed to prevent re-use on refresh
          sessionStorage.setItem("password_reset_token_processed", "true");
          setIsPasswordReset(true);
          setStatus("Please enter your new password");
        } else {
          setError("Failed to establish session. Please request a new password reset link.");
        }
      });
      
      return;
    }

    // Handle regular OAuth callback (Google, Facebook, etc.)
    const forceRedirectTimeout = setTimeout(() => {
      console.warn("[AuthCallback] OAuth callback timed out after 5 seconds - redirecting to login");
      setError("Authentication timed out. Please try signing in again.");
      router.replace("/login");
    }, 5000);

    const handleCallback = async () => {
      try {
        const { code, error: queryError, error_description } = router.query as {
          code?: string;
          error?: string;
          error_description?: string;
        };

        // Handle OAuth errors
        if (queryError) {
          console.error("[AuthCallback] OAuth error:", queryError, error_description);
          clearTimeout(forceRedirectTimeout);
          
          let errorMessage = "Authentication failed. Please try again.";
          if (typeof error_description === "string") {
            errorMessage = error_description;
          } else if (typeof queryError === "string") {
            errorMessage = queryError;
          }
          
          setError(errorMessage);
          setTimeout(() => router.replace("/login"), 3000);
          return;
        }

        // Handle OAuth code exchange
        if (code && typeof code === "string") {
          console.log("[AuthCallback] Exchanging authorization code...");
          setStatus("Exchanging authorization code...");

          const {
            data: exchangeData,
            error: exchangeError,
          } = await supabase.auth.exchangeCodeForSession(code);

          if (exchangeError) {
            console.error("[AuthCallback] exchangeCodeForSession error:", exchangeError);
            clearTimeout(forceRedirectTimeout);
            setError(`Sign in failed: ${exchangeError.message}`);
            setTimeout(() => router.replace("/login"), 3000);
            return;
          }

          if (!exchangeData.session) {
            console.error("[AuthCallback] No session returned after code exchange");
            clearTimeout(forceRedirectTimeout);
            setError("Failed to create session. Please try signing in again.");
            setTimeout(() => router.replace("/login"), 3000);
            return;
          }

          if (exchangeData.session && exchangeData.session.user) {
            console.log("[AuthCallback] Session created successfully for user:", exchangeData.session.user.id);
            
            // CRITICAL FIX: Ensure profile exists with retry logic
            const userId = exchangeData.session.user.id;
            const userEmail = exchangeData.session.user.email;
            const userName = exchangeData.session.user.user_metadata?.full_name || 
                           exchangeData.session.user.user_metadata?.name ||
                           userEmail?.split("@")[0];
            
            let profileCreated = false;
            let retryCount = 0;
            const maxRetries = 3;

            while (!profileCreated && retryCount < maxRetries) {
              // Wait for trigger to fire (increases with each retry)
              await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
              
              console.log(`[AuthCallback] Checking for profile (attempt ${retryCount + 1}/${maxRetries})...`);
              
              const { data: existingProfile, error: profileCheckError } = await supabase
                .from("profiles")
                .select("id")
                .eq("id", userId)
                .maybeSingle();
              
              if (existingProfile) {
                console.log("[AuthCallback] ✅ Profile found - created by trigger");
                profileCreated = true;
                break;
              }

              if (profileCheckError) {
                console.error("[AuthCallback] Error checking profile:", profileCheckError);
              }

              // If profile doesn't exist, try creating it manually
              if (!existingProfile) {
                console.log("[AuthCallback] Profile not found, creating manually...");
                
                const { error: profileCreateError } = await supabase
                  .from("profiles")
                  .insert({
                    id: userId,
                    email: userEmail,
                    full_name: userName,
                    role: "user",
                    plan: "free",
                    subscription_type: "free",
                    subscription_status: "active",
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                  });
                
                if (profileCreateError) {
                  console.error("[AuthCallback] Failed to create profile:", profileCreateError);
                  // If it's a duplicate key error, the trigger might have created it between checks
                  if (profileCreateError.code === "23505") {
                    console.log("[AuthCallback] Profile already exists (duplicate key) - trigger likely created it");
                    profileCreated = true;
                    break;
                  }
                } else {
                  console.log("[AuthCallback] ✅ Profile created manually");
                  profileCreated = true;
                  break;
                }
              }

              retryCount++;
            }

            if (!profileCreated && retryCount >= maxRetries) {
              console.error("[AuthCallback] ❌ Failed to create profile after multiple attempts");
            }
            
            clearTimeout(forceRedirectTimeout);
            setStatus("Success! Redirecting...");
            
            // Check for redirect parameter in sessionStorage
            const redirectPath = typeof window !== "undefined" 
              ? sessionStorage.getItem("redirectAfterLogin") 
              : null;
            
            if (redirectPath) {
              sessionStorage.removeItem("redirectAfterLogin");
              router.replace(redirectPath);
            } else {
              router.replace("/");
            }
            return;
          }
        }

        // Check for existing session
        console.log("[AuthCallback] Checking for existing session...");
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("[AuthCallback] Session check error:", sessionError);
          clearTimeout(forceRedirectTimeout);
          setError("Failed to establish session. Please try signing in again.");
          setTimeout(() => router.replace("/login"), 3000);
          return;
        }

        if (session && session.user) {
          console.log("[AuthCallback] Existing session found for user:", session.user.id);
          clearTimeout(forceRedirectTimeout);
          setStatus("Success! Redirecting...");
          
          const redirectPath = typeof window !== "undefined" 
            ? sessionStorage.getItem("redirectAfterLogin") 
            : null;
          
          if (redirectPath) {
            sessionStorage.removeItem("redirectAfterLogin");
            router.replace(redirectPath);
          } else {
            router.replace("/");
          }
          return;
        }

        // No valid session found
        console.warn("[AuthCallback] No valid session found - redirecting to login");
        clearTimeout(forceRedirectTimeout);
        setError(
          "Unable to establish session. Please try logging in with email and password."
        );
        setTimeout(() => router.replace("/login"), 3000);
      } catch (err) {
        console.error("[AuthCallback] Unexpected error in callback:", err);
        clearTimeout(forceRedirectTimeout);
        setError("An unexpected error occurred. Please try again.");
        setTimeout(() => router.replace("/login"), 3000);
      }
    };

    // Only run handleCallback if not a recovery type
    if (router.isReady && type !== "recovery") {
      void handleCallback();
    }

    return () => {
      clearTimeout(forceRedirectTimeout);
    };
  }, [router.isReady, router.query, router]);

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        console.error("Password update error:", updateError);
        setError(updateError.message || "Failed to update password. Please try again.");
        setIsSubmitting(false);
        return;
      }

      // Success! Clear the processed token flag
      sessionStorage.removeItem("password_reset_token_processed");
      setResetSuccess(true);
      setStatus("Password updated successfully!");
      
      // Redirect to homepage after 2 seconds
      setTimeout(() => {
        router.replace("/");
      }, 2000);
    } catch (err: any) {
      console.error("Unexpected error updating password:", err);
      setError(err?.message || "An unexpected error occurred. Please try again.");
      setIsSubmitting(false);
    }
  };

  // Render expired token error with option to request new link
  if (tokenExpired) {
    return (
      <>
        <Head>
          <title>Password Reset Link Expired | Thrive Wealthy Life</title>
        </Head>
        <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-900 text-slate-50 px-4">
          <Card className="w-full max-w-md bg-slate-900/90 backdrop-blur-xl shadow-2xl border-white/10">
            <div className="p-8 text-center space-y-6">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
                  <Lock className="w-8 h-8 text-red-400" />
                </div>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Link Expired</h2>
                <p className="text-white/70 text-sm leading-relaxed">
                  {error || "This password reset link has expired or has already been used. Password reset links can only be used once and expire after 1 hour."}
                </p>
              </div>
              <Button
                onClick={() => router.push("/login")}
                className="w-full h-12 bg-white hover:bg-white/90 text-slate-900 shadow-lg font-semibold transition-all"
              >
                Request New Reset Link
              </Button>
            </div>
          </Card>
        </main>
      </>
    );
  }

  // Render password reset form
  if (isPasswordReset) {
    if (resetSuccess) {
      return (
        <>
          <Head>
            <title>Password Reset Success | Thrive Wealthy Life</title>
          </Head>
          <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-900 text-slate-50 px-4">
            <Card className="w-full max-w-md bg-slate-900/90 backdrop-blur-xl shadow-2xl border-white/10">
              <div className="p-8 text-center space-y-6">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <CheckCircle className="w-8 h-8 text-emerald-400" />
                  </div>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">Password Updated!</h2>
                  <p className="text-white/70">Your password has been successfully updated. Redirecting to your dashboard...</p>
                </div>
                <div className="flex justify-center">
                  <div className="h-8 w-8 rounded-full border-4 border-emerald-400 border-t-transparent animate-spin" />
                </div>
              </div>
            </Card>
          </main>
        </>
      );
    }

    return (
      <>
        <Head>
          <title>Reset Password | Thrive Wealthy Life</title>
        </Head>
        <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-900 text-slate-50 px-4">
          <Card className="w-full max-w-md bg-slate-900/90 backdrop-blur-xl shadow-2xl border-white/10">
            <div className="p-8 space-y-6">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-white/5 backdrop-blur-xl border border-white/10">
                  <Lock className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-white">Reset Your Password</h1>
                <p className="text-white/70 text-sm">Enter your new password below</p>
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handlePasswordReset} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="flex items-center gap-2 text-sm font-medium text-white/90">
                    <Lock className="w-4 h-4 text-white/70" />
                    New Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      disabled={isSubmitting}
                      className="h-12 bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/30 focus:bg-white/10 pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={isSubmitting}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-white/50">Must be at least 6 characters</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="flex items-center gap-2 text-sm font-medium text-white/90">
                    <Lock className="w-4 h-4 text-white/70" />
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      disabled={isSubmitting}
                      className="h-12 bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/30 focus:bg-white/10 pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      disabled={isSubmitting}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 bg-white hover:bg-white/90 text-slate-900 shadow-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting}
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
                      Updating Password...
                    </>
                  ) : (
                    "Update Password"
                  )}
                </Button>
              </form>
            </div>
          </Card>
        </main>
      </>
    );
  }

  // Render loading/error state for regular auth callback
  return (
    <>
      <Head>
        <title>Authenticating | Thrive Wealthy Life</title>
        <meta
          name="description"
          content="Securely completing your sign-in with Thrive Wealthy Life."
        />
      </Head>
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-900 text-slate-50">
        <div className="text-center px-6">
          <div className="mb-8 flex justify-center">
            <div className="h-12 w-12 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin" />
          </div>
          <h1 className="text-2xl font-semibold mb-2">
            Establishing secure connection...
          </h1>
          <p className="text-slate-300 mb-4">{status}</p>
          {error && (
            <p className="mt-2 text-sm text-red-400 max-w-md mx-auto">
              {error}
            </p>
          )}
        </div>
      </main>
    </>
  );
};

export default AuthCallbackPage;
