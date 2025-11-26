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

  const loadProfile = async (userId: string): Promise<Profile | null> => {
    try {
      const fullProfile = await profileService.getOrCreateProfile(userId);
      return fullProfile ?? null;
    } catch (error) {
      console.error("[AuthContext] loadProfile error:", error);
      return null;
    }
  };

  const initialise = async () => {
    setIsLoading(true);
    try {
      const currentSession = await authService.getCurrentSession();
      if (currentSession?.user) {
        setSession(currentSession);
        setUser(currentSession.user);
        const userProfile = await loadProfile(currentSession.user.id);
        setProfile(userProfile);
      } else {
        setSession(null);
        setUser(null);
        setProfile(null);
      }
    } catch (error) {
      console.error("[AuthContext] init error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initialise();
  }, []);

  useEffect(() => {
    const { data: { subscription } } = authService.onAuthStateChange(
      async (event, currentSession) => {
        try {
          if (event === "SIGNED_IN" && currentSession?.user) {
            setSession(currentSession);
            setUser(currentSession.user);
            const userProfile = await loadProfile(currentSession.user.id);
            setProfile(userProfile);

            const url = new URL(window.location.href);
            const redirectParam = url.searchParams.get("redirect");
            const redirectPath = redirectParam || "/today";
            router.push(redirectPath);
          }

          if (event === "SIGNED_OUT") {
            setSession(null);
            setUser(null);
            setProfile(null);
            const url = new URL(window.location.href);
            const redirectParam = url.searchParams.get("redirect");
            router.push(redirectParam || "/welcome");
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
      // Redirect handled in onAuthStateChange
    } finally {
      setIsLoading(false);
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
      // Redirect handled in onAuthStateChange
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
    const freshProfile = await loadProfile(user.id);
    setProfile(freshProfile);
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
