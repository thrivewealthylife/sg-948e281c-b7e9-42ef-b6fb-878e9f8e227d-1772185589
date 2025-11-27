import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Mail, Lock, User as UserIcon, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function RegisterPage() {
  const router = useRouter();
  const { register, signInWithGoogle, signInWithFacebook, isLoading } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      setIsSubmitting(false);
      return;
    }

    try {
      console.log("[Register] Starting registration process...");
      const result = await register(email, password, name);

      if (!result.ok) {
        if (result.code === "email_already_exists") {
          setError("This email is already registered. Please sign in or use a different email.");
        } else {
          setError(result.error || "Failed to create account. Please try again.");
        }
        setIsSubmitting(false);
        return;
      }

      console.log("[Register] Registration successful, verifying profile creation...");

      // CRITICAL FIX: Ensure profile is created with retry logic
      let profileCreated = false;
      let retryCount = 0;
      const maxRetries = 3;

      while (!profileCreated && retryCount < maxRetries) {
        // Wait for trigger to fire (increases with each retry)
        await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
        
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          console.warn("[Register] No user found after registration");
          break;
        }

        console.log(`[Register] Checking for profile (attempt ${retryCount + 1}/${maxRetries})...`);
        
        const { data: existingProfile, error: profileCheckError } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", user.id)
          .maybeSingle();
        
        if (existingProfile) {
          console.log("[Register] ✅ Profile found - created by trigger");
          profileCreated = true;
          break;
        }

        if (profileCheckError) {
          console.error("[Register] Error checking profile:", profileCheckError);
        }

        // If profile doesn't exist and this is not the last retry, try creating it manually
        if (!existingProfile && retryCount < maxRetries - 1) {
          console.log("[Register] Profile not found, creating manually...");
          
          const { error: profileCreateError } = await supabase
            .from("profiles")
            .insert({
              id: user.id,
              email: email,
              full_name: name,
              role: "user",
              plan: "free",
              subscription_type: "free",
              subscription_status: "active",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          
          if (profileCreateError) {
            console.error("[Register] Failed to create profile:", profileCreateError);
            // If it's a duplicate key error, the trigger might have created it between checks
            if (profileCreateError.code === "23505") {
              console.log("[Register] Profile already exists (duplicate key) - trigger likely created it");
              profileCreated = true;
              break;
            }
          } else {
            console.log("[Register] ✅ Profile created manually");
            profileCreated = true;
            break;
          }
        }

        retryCount++;
      }

      if (!profileCreated && retryCount >= maxRetries) {
        console.error("[Register] ❌ Failed to create profile after multiple attempts");
        toast({
          title: "Warning",
          description: "Account created but profile setup incomplete. Please contact support if you experience issues.",
          variant: "destructive"
        });
      }

      setSuccess("Account created! Please check your email to verify your account.");
      toast({
        title: "Account created!",
        description: "Please check your email to verify your account.",
      });

      setTimeout(() => {
        router.push("/login");
      }, 3000);
    } catch (err: any) {
      console.error("Registration error:", err);
      setError(err?.message || "Failed to create account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocialLogin = async (provider: "google" | "facebook") => {
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      if (provider === "google") {
        await signInWithGoogle();
      } else {
        await signInWithFacebook();
      }
    } catch (err: any) {
      setError(err?.message || "Social sign up failed. Please try again.");
      setIsSubmitting(false);
    }
  };

  const passwordStrength =
    password.length >= 8 ? "strong" : password.length >= 6 ? "medium" : "weak";

  const disabled = isSubmitting || isLoading;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-6 sm:space-y-8">
          <div className="text-center space-y-3 sm:space-y-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Create Your Account
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">
                Start your transformation journey today
              </p>
            </div>
          </div>

          <Card className="bg-card backdrop-blur-xl shadow-2xl">
            <div className="p-6 sm:p-8 space-y-5 sm:space-y-6">
              <form onSubmit={handleRegister} className="space-y-4 sm:space-y-5">
                {error && (
                  <div className="p-3 sm:p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs sm:text-sm leading-relaxed">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-3 sm:p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-600 dark:text-green-400 text-xs sm:text-sm leading-relaxed">
                    {success}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="name" className="flex items-center gap-2 text-sm font-medium">
                    <UserIcon className="w-4 h-4 text-brand-primary" />
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    disabled={disabled}
                    className="h-11 sm:h-12 bg-background border-2 focus:border-brand-primary text-sm sm:text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-2 text-sm font-medium">
                    <Mail className="w-4 h-4 text-brand-primary" />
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
                    className="h-11 sm:h-12 bg-background border-2 focus:border-brand-primary text-sm sm:text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="flex items-center gap-2 text-sm font-medium">
                    <Lock className="w-4 h-4 text-brand-primary" />
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={disabled}
                      className="h-11 sm:h-12 bg-background border-2 focus:border-brand-primary pr-12 text-sm sm:text-base"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={disabled}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {password && (
                    <div className="flex gap-1 mt-2">
                      <div
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          passwordStrength === "weak" ? "bg-red-500" : "bg-muted"
                        }`}
                      ></div>
                      <div
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          passwordStrength === "medium" || passwordStrength === "strong"
                            ? "bg-yellow-500"
                            : "bg-muted"
                        }`}
                      ></div>
                      <div
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          passwordStrength === "strong" ? "bg-green-500" : "bg-muted"
                        }`}
                      ></div>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 sm:h-12 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 shadow-lg text-sm sm:text-base font-semibold transition-all"
                  disabled={disabled}
                >
                  {isSubmitting ? "Creating account..." : "Create Free Account"}
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2" />
                </Button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-xs sm:text-sm">
                  <span className="px-3 sm:px-4 bg-card text-muted-foreground">
                    Or sign up with
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-12 text-xs sm:text-sm transition-all"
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
                  className="h-11 sm:h-12 text-xs sm:text-sm transition-all"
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

              <div className="text-center text-xs sm:text-sm">
                <p className="text-muted-foreground mb-2">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="text-brand-primary hover:underline font-semibold transition-colors"
                  >
                    Sign in
                  </Link>
                </p>
                <Link
                  href="/welcome"
                  className="block text-brand-primary hover:underline font-medium transition-colors"
                >
                  Back to welcome
                </Link>
              </div>
            </div>
          </Card>

          <div className="text-center px-4">
            <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
              By creating an account, you agree to our{" "}
              <Link href="/legal" className="underline hover:text-foreground/80 transition-colors">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/legal" className="underline hover:text-foreground/80 transition-colors">
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>
      </div>

      <footer className="py-6 sm:py-8 px-4 border-t border-border bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6">
            <p className="text-sm sm:text-base text-muted-foreground text-center">
              © {new Date().getFullYear()} Thrive Wealthy Life
            </p>
            <div className="hidden sm:block w-px h-4 bg-border"></div>
            <div className="flex items-center gap-4 text-xs sm:text-sm text-muted-foreground">
              <Link href="/legal" className="hover:text-foreground transition-colors">
                Terms
              </Link>
              <span className="text-border">•</span>
              <Link href="/legal" className="hover:text-foreground transition-colors">
                Privacy
              </Link>
              <span className="text-border">•</span>
              <Link href="/help" className="hover:text-foreground transition-colors">
                Help
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
