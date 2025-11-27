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

// Helper function to load profile with timeout
const loadProfileWithTimeout = async (userId: string, timeoutMs: number = 3000): Promise<Profile | null> => {
  return Promise.race([
    profileService.getOrCreateProfile(userId),
    new Promise<null>((resolve) => 
      setTimeout(() => {
        console.warn("[AuthContext] Profile loading timed out after", timeoutMs, "ms");
        resolve(null);
      }, timeoutMs)
    )
  ]);
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const loadProfile = async (userId: string): Promise<Profile | null> => {
    try {
      console.log("[AuthContext] Loading profile for user:", userId);
      // Reduced timeout from 8000ms to 3000ms for faster failure
      const fullProfile = await loadProfileWithTimeout(userId, 3000);
      
      if (fullProfile) {
        console.log("[AuthContext] Profile loaded successfully");
      } else {
        console.warn("[AuthContext] Profile loading failed or timed out");
      }
      
      return fullProfile ?? null;
    } catch (error) {
      console.error("[AuthContext] loadProfile error:", error);
      return null;
    }
  };

  const initialise = async () => {
    setIsLoading(true);
    
    // CRITICAL: Reduce timeout to 3 seconds for faster failure
    const initTimeout = setTimeout(() => {
      console.warn("[AuthContext] Initialization timed out after 3 seconds, proceeding anyway");
      setIsLoading(false);
    }, 3000);
    
    try {
      console.log("[AuthContext] Initializing auth...");
      
      const currentSession = await authService.getCurrentSession();
      
      if (currentSession?.user) {
        console.log("[AuthContext] Session found, setting user...");
        setSession(currentSession);
        setUser(currentSession.user);
        
        // CRITICAL FIX: Unblock UI IMMEDIATELY - don't wait for profile
        setIsLoading(false);
        clearTimeout(initTimeout);
        
        // Load profile in background WITHOUT blocking
        console.log("[AuthContext] Loading profile in background...");
        loadProfile(currentSession.user.id)
          .then(userProfile => {
            if (userProfile) {
              console.log("[AuthContext] Background profile load complete");
              setProfile(userProfile);
            } else {
              console.warn("[AuthContext] Background profile load returned null");
            }
          })
          .catch(err => {
            console.error("[AuthContext] Background profile load failed:", err);
          });
        
        console.log("[AuthContext] Initialization complete (profile loading in background)");
      } else {
        console.log("[AuthContext] No active session found");
        setSession(null);
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        clearTimeout(initTimeout);
      }
    } catch (error) {
      console.error("[AuthContext] init error:", error);
      setSession(null);
      setUser(null);
      setProfile(null);
      setIsLoading(false);
      clearTimeout(initTimeout);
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
            
            // Load profile in background, don't block navigation
            loadProfile(currentSession.user.id).then(userProfile => {
              setProfile(userProfile);
            });

            const url = new URL(window.location.href);
            const redirectParam =
              url.searchParams.get("redirect") ??
              sessionStorage.getItem("redirectAfterLogin") ??
              "/";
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
