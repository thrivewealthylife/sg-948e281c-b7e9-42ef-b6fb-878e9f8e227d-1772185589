import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { useRouter } from "next/router";
import type { Database } from "@/integrations/supabase/types";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasAccess: (requiredPlan?: "free" | "premium" | "lifetime") => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ ok: boolean; error?: string; code?: string }>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  checkUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const loadProfile = async (userId: string, retryCount = 0): Promise<Profile | null> => {
    try {
      console.log("[AuthContext] Loading profile for user:", userId);
      const fullProfile = await profileService.getOrCreateProfile(userId);
      
      if (!fullProfile && retryCount < 2) {
        // Retry once after a short delay if profile loading fails
        console.log("[AuthContext] Profile load failed, retrying...", retryCount + 1);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return loadProfile(userId, retryCount + 1);
      }
      
      if (fullProfile) {
        console.log("[AuthContext] Profile loaded successfully:", {
          id: fullProfile.id,
          email: fullProfile.email,
          name: fullProfile.full_name,
          plan: fullProfile.plan,
          role: fullProfile.role
        });
      } else {
        console.error("[AuthContext] Failed to load profile after retries");
      }
      
      return fullProfile ?? null;
    } catch (error) {
      console.error("[AuthContext] loadProfile error:", error);
      
      // Retry on error if we haven't exceeded retry limit
      if (retryCount < 2) {
        console.log("[AuthContext] Retrying after error...", retryCount + 1);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return loadProfile(userId, retryCount + 1);
      }
      
      return null;
    }
  };

  const initialise = async () => {
    setIsLoading(true);
    try {
      console.log("[AuthContext] Initializing auth...");
      
      // Add a small delay to ensure session is fully established
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const currentSession = await authService.getCurrentSession();
      
      if (currentSession?.user) {
        console.log("[AuthContext] Session found, loading user data...");
        setSession(currentSession);
        setUser(currentSession.user);
        
        // Load profile with retry logic
        const userProfile = await loadProfile(currentSession.user.id);
        
        if (userProfile) {
          setProfile(userProfile);
          console.log("[AuthContext] Initialization complete with profile");
        } else {
          console.warn("[AuthContext] Initialization complete but profile loading failed");
          setProfile(null);
        }
      } else {
        console.log("[AuthContext] No active session found");
        setSession(null);
        setUser(null);
        setProfile(null);
      }
    } catch (error) {
      console.error("[AuthContext] init error:", error);
      setSession(null);
      setUser(null);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initialise();
  }, []);

  useEffect(() => {
    const subscription = authService.onAuthStateChange(
      async (event, currentSession) => {
        try {
          if (event === "SIGNED_IN" && currentSession?.user) {
            setSession(currentSession);
            setUser(currentSession.user);
            const userProfile = await loadProfile(currentSession.user.id);
            setProfile(userProfile);

            const url = new URL(window.location.href);
            const redirectParam =
              url.searchParams.get("redirect") ??
              sessionStorage.getItem("redirectAfterLogin") ??
              "/today";
            sessionStorage.removeItem("redirectAfterLogin");
            router.push(redirectParam);
          }

          if (event === "SIGNED_OUT") {
            setSession(null);
            setUser(null);
            setProfile(null);
            const url = new URL(window.location.href);
            const redirectParam = url.searchParams.get("redirect") || "/welcome";
            router.push(redirectParam);
          }

          if (event === "TOKEN_REFRESHED" && currentSession) {
            setSession(currentSession);
            if (currentSession.user) {
              setUser(currentSession.user);
            }
          }
        } catch (error) {
          console.error("[AuthContext] onAuthStateChange handler error:", error);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { error } = await authService.signIn(email, password);
      if (error) {
        throw new Error(error.message);
      }
      // Don't set loading to false here - let the auth state change handler do it
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  const register = async (
    email: string,
    password: string,
    fullName: string
  ): Promise<{ ok: boolean; error?: string; code?: string }> => {
    setIsLoading(true);
    try {
      const { error } = await authService.signUp(email, password, {
        full_name: fullName,
      });

      if (error) {
        return { ok: false, error: error.message, code: error.code };
      }

      return { ok: true };
    } catch (e: any) {
      return {
        ok: false,
        error: e?.message ?? "Failed to create account",
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      const { error } = await authService.signOut();
      if (error) {
        throw new Error(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithProvider = async (provider: "google" | "facebook") => {
    const fn =
      provider === "google"
        ? authService.signInWithGoogle
        : authService.signInWithFacebook;

    const { error } = await fn();
    if (error) {
      throw new Error(error.message);
    }
  };

  const signInWithGoogle = () => signInWithProvider("google");
  const signInWithFacebook = () => signInWithProvider("facebook");

  const checkUser = async () => {
    if (!user) return;
    console.log("[AuthContext] Refreshing profile data...");
    const freshProfile = await loadProfile(user.id);
    if (freshProfile) {
      setProfile(freshProfile);
      console.log("[AuthContext] Profile refreshed successfully");
    } else {
      console.warn("[AuthContext] Profile refresh failed");
    }
  };

  const isAuthenticated = Boolean(user && session);

  const hasAccess = (requiredPlan: "free" | "premium" | "lifetime" = "free") => {
    if (!profile?.plan) return false;
    const planHierarchy = { free: 0, premium: 1, lifetime: 2 };
    const userPlanLevel =
      planHierarchy[profile.plan as keyof typeof planHierarchy] ?? 0;
    const requiredPlanLevel = planHierarchy[requiredPlan];
    return userPlanLevel >= requiredPlanLevel;
  };

  const value: AuthContextType = {
    user,
    profile,
    session,
    isLoading,
    isAuthenticated,
    hasAccess,
    login,
    register,
    logout,
    signInWithGoogle,
    signInWithFacebook,
    checkUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
