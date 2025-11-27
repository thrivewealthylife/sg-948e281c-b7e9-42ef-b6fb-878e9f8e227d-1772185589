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

  // CRITICAL: Simple, fast profile loading - no caching, no retries, no complexity
  const loadProfile = async (userId: string): Promise<void> => {
    try {
      console.log("[AuthContext] Loading profile for:", userId);
      
      const fullProfile = await profileService.getOrCreateProfile(userId);
      
      if (fullProfile) {
        console.log("[AuthContext] Profile loaded successfully");
        setProfile(fullProfile);
      } else {
        console.warn("[AuthContext] Profile loading failed");
        // Set minimal fallback profile so UI doesn't break
        setProfile({
          id: userId,
          full_name: null,
          email: null,
          avatar_url: null,
          plan: 'free',
          role: 'user',
          metadata: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        } as Profile);
      }
    } catch (error) {
      console.error("[AuthContext] loadProfile error:", error);
      // Set minimal fallback profile
      setProfile({
        id: userId,
        full_name: null,
        email: null,
        avatar_url: null,
        plan: 'free',
        role: 'user',
        metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as Profile);
    }
  };

  // Initialize auth state on mount
  const initialise = async () => {
    console.log("[AuthContext] Initializing auth...");
    
    try {
      const currentSession = await authService.getCurrentSession();
      
      if (currentSession?.user) {
        console.log("[AuthContext] Session found");
        
        setSession(currentSession);
        setUser(currentSession.user);
        
        // CRITICAL: Unblock UI immediately
        setIsLoading(false);
        
        // Load profile in background - don't block UI
        loadProfile(currentSession.user.id).catch(err => {
          console.error("[AuthContext] Background profile load failed:", err);
        });
      } else {
        console.log("[AuthContext] No active session");
        setSession(null);
        setUser(null);
        setProfile(null);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("[AuthContext] init error:", error);
      setSession(null);
      setUser(null);
      setProfile(null);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initialise();
  }, []);

  // Refresh profile when tab becomes visible
  useEffect(() => {
    if (typeof window === "undefined" || !user) return;

    const handleVisibilityChange = () => {
      if (!document.hidden && user?.id) {
        console.log("[AuthContext] Tab visible, refreshing profile...");
        loadProfile(user.id).catch(err => {
          console.error("[AuthContext] Visibility refresh failed:", err);
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [user?.id]);

  // Monitor auth state changes
  useEffect(() => {
    const subscription = authService.onAuthStateChange(
      async (event, currentSession) => {
        try {
          console.log("[AuthContext] Auth state changed:", event);
          
          if (event === "SIGNED_IN" && currentSession?.user) {
            setSession(currentSession);
            setUser(currentSession.user);
            
            // Load profile in background
            loadProfile(currentSession.user.id).catch(err => {
              console.error("[AuthContext] Profile load failed:", err);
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
          
          if (event === "USER_UPDATED" && currentSession) {
            setSession(currentSession);
            if (currentSession.user) {
              setUser(currentSession.user);
              loadProfile(currentSession.user.id);
            }
          }
        } catch (error) {
          console.error("[AuthContext] onAuthStateChange error:", error);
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
      if (error) throw new Error(error.message);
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
      const { error } = await authService.signUp(email, password, { full_name: fullName });

      if (error) {
        return { ok: false, error: error.message, code: error.code };
      }

      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e?.message ?? "Failed to create account" };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      const { error } = await authService.signOut();
      if (error) throw new Error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithProvider = async (provider: "google" | "facebook") => {
    const fn = provider === "google"
      ? authService.signInWithGoogle
      : authService.signInWithFacebook;

    const { error } = await fn();
    if (error) throw new Error(error.message);
  };

  const signInWithGoogle = () => signInWithProvider("google");
  const signInWithFacebook = () => signInWithProvider("facebook");

  // Force refresh profile data
  const checkUser = async () => {
    if (!user) return;
    console.log("[AuthContext] Force refreshing profile...");
    await loadProfile(user.id);
  };

  const isAuthenticated = Boolean(user && session);

  const hasAccess = (requiredPlan: "free" | "premium" | "lifetime" = "free") => {
    if (!profile?.plan) return false;
    const planHierarchy = { free: 0, premium: 1, lifetime: 2 };
    const userPlanLevel = planHierarchy[profile.plan as keyof typeof planHierarchy] ?? 0;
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