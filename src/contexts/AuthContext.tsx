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

// Helper: Load cached profile from localStorage
const getCachedProfile = (userId: string): Profile | null => {
  try {
    const cached = localStorage.getItem(`twl-profile-${userId}`);
    if (cached) {
      const parsed = JSON.parse(cached);
      // CRITICAL: Reduce cache to 1 minute to prevent stale data
      if (Date.now() - parsed.timestamp < 60 * 1000) {
        console.log("[AuthContext] Using cached profile");
        return parsed.profile;
      } else {
        console.log("[AuthContext] Cached profile expired, will fetch fresh");
        // Clear expired cache
        localStorage.removeItem(`twl-profile-${userId}`);
      }
    }
  } catch (error) {
    console.error("[AuthContext] Failed to read cached profile:", error);
  }
  return null;
};

// Helper: Save profile to localStorage
const setCachedProfile = (userId: string, profile: Profile) => {
  try {
    localStorage.setItem(
      `twl-profile-${userId}`,
      JSON.stringify({ profile, timestamp: Date.now() })
    );
  } catch (error) {
    console.error("[AuthContext] Failed to cache profile:", error);
  }
};

// Helper function to load profile with retry logic
const loadProfileWithRetry = async (
  userId: string, 
  maxRetries: number = 2,
  timeoutMs: number = 2000
): Promise<Profile | null> => {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const profilePromise = profileService.getOrCreateProfile(userId);
      const timeoutPromise = new Promise<null>((resolve) => 
        setTimeout(() => {
          console.warn(`[AuthContext] Profile loading attempt ${attempt + 1} timed out after ${timeoutMs}ms`);
          resolve(null);
        }, timeoutMs)
      );
      
      const result = await Promise.race([profilePromise, timeoutPromise]);
      
      if (result) {
        console.log(`[AuthContext] Profile loaded successfully on attempt ${attempt + 1}`);
        return result;
      }
      
      if (attempt < maxRetries) {
        console.log(`[AuthContext] Retrying profile load... (${attempt + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, 500)); // Wait 500ms before retry
      }
    } catch (error) {
      console.error(`[AuthContext] Profile load attempt ${attempt + 1} failed:`, error);
      if (attempt === maxRetries) {
        return null;
      }
    }
  }
  return null;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const loadProfile = async (userId: string, forceRefresh: boolean = false): Promise<void> => {
    try {
      console.log("[AuthContext] Loading profile for user:", userId, "forceRefresh:", forceRefresh);
      
      // CRITICAL: If forceRefresh, skip cache entirely
      if (!forceRefresh) {
        const cached = getCachedProfile(userId);
        if (cached) {
          setProfile(cached);
        }
      } else {
        console.log("[AuthContext] Force refresh - clearing cache");
        try {
          localStorage.removeItem(`twl-profile-${userId}`);
        } catch {}
      }
      
      // Always fetch fresh data
      const fullProfile = await loadProfileWithRetry(userId);
      
      if (fullProfile) {
        console.log("[AuthContext] Profile loaded successfully:", fullProfile.plan);
        // CRITICAL FIX: Ensure plan defaults to 'free' if missing
        const profileWithPlan = {
          ...fullProfile,
          plan: fullProfile.plan || 'free'
        };
        setProfile(profileWithPlan);
        setCachedProfile(userId, profileWithPlan);
      } else {
        console.warn("[AuthContext] Profile loading failed after retries");
        // CRITICAL FIX: Set a minimal profile with free plan if loading fails
        const fallbackProfile = getCachedProfile(userId);
        if (fallbackProfile) {
          setProfile(fallbackProfile);
        } else {
          // Set absolute minimum profile to unblock UI
          setProfile({
            id: userId,
            full_name: null,
            avatar_url: null,
            plan: 'free',
            role: 'user',
            metadata: {},
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          } as Profile);
        }
      }
    } catch (error) {
      console.error("[AuthContext] loadProfile error:", error);
      // CRITICAL FIX: Set fallback profile on error
      const fallbackProfile = getCachedProfile(userId);
      if (fallbackProfile) {
        setProfile(fallbackProfile);
      } else {
        setProfile({
          id: userId,
          full_name: null,
          avatar_url: null,
          plan: 'free',
          role: 'user',
          metadata: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        } as Profile);
      }
    }
  };

  const initialise = async () => {
    console.log("[AuthContext] Initializing auth...");
    
    try {
      const currentSession = await authService.getCurrentSession();
      
      if (currentSession?.user) {
        console.log("[AuthContext] Session found:", {
          userId: currentSession.user.id,
          email: currentSession.user.email,
          expiresAt: currentSession.expires_at,
        });
        
        setSession(currentSession);
        setUser(currentSession.user);
        
        // CRITICAL: Try cached profile first for instant display
        const cached = getCachedProfile(currentSession.user.id);
        if (cached) {
          setProfile(cached);
        }
        
        // CRITICAL: Unblock UI IMMEDIATELY
        setIsLoading(false);
        
        // CRITICAL: Force refresh profile on app load to get latest plan data
        loadProfile(currentSession.user.id, true).catch(err => {
          console.error("[AuthContext] Background profile load failed:", err);
        });
        
        console.log("[AuthContext] UI unblocked, profile loading in background");
      } else {
        console.log("[AuthContext] No active session found");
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

  // CRITICAL: Add visibility change handler to refresh profile when tab becomes active
  useEffect(() => {
    if (typeof window === "undefined" || !user) return;

    const handleVisibilityChange = () => {
      if (!document.hidden && user?.id) {
        console.log("[AuthContext] Tab became visible, refreshing profile...");
        loadProfile(user.id, true).catch(err => {
          console.error("[AuthContext] Profile refresh on visibility change failed:", err);
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [user?.id]);

  // CRITICAL: Re-validate session on route changes to catch expiration
  useEffect(() => {
    const handleRouteChange = async () => {
      if (user && session) {
        console.log("[AuthContext] Route changed, validating session...");
        try {
          const currentSession = await authService.getCurrentSession();
          
          if (!currentSession) {
            console.warn("[AuthContext] Session lost during route change!");
            setSession(null);
            setUser(null);
            setProfile(null);
            router.push("/login?redirect=" + encodeURIComponent(router.asPath));
          } else if (currentSession.user.id !== user.id) {
            console.warn("[AuthContext] User ID mismatch, refreshing auth state");
            setSession(currentSession);
            setUser(currentSession.user);
            loadProfile(currentSession.user.id);
          }
        } catch (error) {
          console.error("[AuthContext] Route change session validation failed:", error);
        }
      }
    };

    router.events.on("routeChangeComplete", handleRouteChange);
    return () => {
      router.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [user, session, router]);

  useEffect(() => {
    const subscription = authService.onAuthStateChange(
      async (event, currentSession) => {
        try {
          console.log("[AuthContext] Auth state changed:", event, {
            hasSession: !!currentSession,
            userId: currentSession?.user?.id,
          });
          
          if (event === "SIGNED_IN" && currentSession?.user) {
            setSession(currentSession);
            setUser(currentSession.user);
            
            // Load profile in background, don't block navigation
            loadProfile(currentSession.user.id).catch(err => {
              console.error("[AuthContext] Profile load failed:", err);
            });

            const url = new URL(window.location.href);
            const redirectParam =
              url.searchParams.get("redirect") ??
              sessionStorage.getItem("redirectAfterLogin") ??
              "/";
            sessionStorage.removeItem("redirectAfterLogin");
            
            console.log("[AuthContext] Redirecting to:", redirectParam);
            router.push(redirectParam);
          }

          if (event === "SIGNED_OUT") {
            console.log("[AuthContext] User signed out");
            setSession(null);
            setUser(null);
            setProfile(null);
            const url = new URL(window.location.href);
            const redirectParam = url.searchParams.get("redirect") || "/welcome";
            router.push(redirectParam);
          }

          if (event === "TOKEN_REFRESHED" && currentSession) {
            console.log("[AuthContext] Token refreshed, updating session");
            setSession(currentSession);
            if (currentSession.user) {
              setUser(currentSession.user);
            }
          }
          
          if (event === "USER_UPDATED" && currentSession) {
            console.log("[AuthContext] User updated, refreshing profile");
            setSession(currentSession);
            if (currentSession.user) {
              setUser(currentSession.user);
              loadProfile(currentSession.user.id);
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
      
      // Clear cached profile on logout
      if (user?.id) {
        try {
          localStorage.removeItem(`twl-profile-${user.id}`);
        } catch {}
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
    console.log("[AuthContext] Force refreshing profile data...");
    // CRITICAL: Always force refresh when explicitly requested
    await loadProfile(user.id, true);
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
