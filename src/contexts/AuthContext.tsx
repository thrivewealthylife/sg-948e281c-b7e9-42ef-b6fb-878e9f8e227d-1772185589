import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { useRouter } from "next/router";
import type { Database } from "@/integrations/supabase/types";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";
import { realtimeService } from "@/services/realtimeService";
import { useToast } from "@/hooks/use-toast";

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
  forceRefreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();
  const { toast } = useToast();

  /**
   * Load user profile - OPTIMIZED with instant cache + background refresh
   */
  const loadProfile = async (userId: string, userEmail: string, useCache = true): Promise<void> => {
    try {
      console.log("[Auth] Loading profile for user:", userId);
      
      // STEP 1: Try instant cache load (no network delay)
      if (useCache) {
        const cachedProfile = profileService.getCachedProfile(userId);
        if (cachedProfile) {
          console.log("[Auth] ⚡ Instant cache hit! Setting profile immediately");
          setProfile(cachedProfile);
          
          // Continue to refresh in background (don't await)
          profileService.getProfile(userId).then(freshProfile => {
            if (freshProfile && JSON.stringify(freshProfile) !== JSON.stringify(cachedProfile)) {
              console.log("[Auth] 🔄 Background refresh: profile updated");
              setProfile(freshProfile);
            }
          }).catch(err => {
            console.error("[Auth] Background refresh failed:", err);
          });
          
          // Exit early - we already have usable data
          return;
        }
      }
      
      // STEP 2: No cache - fetch fresh (only on first load)
      console.log("[Auth] No cache, fetching fresh profile...");
      let userProfile = await profileService.getProfile(userId);
      
      // If no profile exists, create one
      if (!userProfile) {
        console.log("[Auth] Profile not found, creating new profile...");
        userProfile = await profileService.createProfile(userId, userEmail);
      }
      
      if (userProfile) {
        console.log("[Auth] ✅ Profile loaded successfully:", {
          email: userProfile.email,
          name: userProfile.full_name,
          role: userProfile.role,
          plan: userProfile.plan,
        });
        setProfile(userProfile);
      } else {
        console.error("[Auth] ❌ Failed to load or create profile");
        // Set minimal fallback so app doesn't break
        setProfile({
          id: userId,
          email: userEmail,
          full_name: userEmail.split("@")[0],
          avatar_url: null,
          plan: "free",
          role: "user",
          subscription_type: "free",
          subscription_status: "inactive",
          metadata: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          birthday: null,
          crm_lead_id: null,
          email_bounce_reason: null,
          email_bounced: false,
          email_unsubscribed: false,
          email_unsubscribed_at: null,
          last_email_engagement: null,
          phone: null,
          tts_preferences: {},
        } as Profile);
      }
    } catch (error) {
      console.error("[Auth] Error loading profile:", error);
      // Set fallback profile
      setProfile({
        id: userId,
        email: userEmail,
        full_name: userEmail.split("@")[0],
        avatar_url: null,
        plan: "free",
        role: "user",
        subscription_type: "free",
        subscription_status: "inactive",
        metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        birthday: null,
        crm_lead_id: null,
        email_bounce_reason: null,
        email_bounced: false,
        email_unsubscribed: false,
        email_unsubscribed_at: null,
        last_email_engagement: null,
        phone: null,
        tts_preferences: {},
      } as Profile);
    }
  };

  /**
   * Initialize auth state on mount - OPTIMIZED for speed
   */
  const initialize = async () => {
    console.log("[Auth] 🚀 Fast initialization starting...");
    
    try {
      const currentSession = await authService.getCurrentSession();
      
      if (currentSession?.user) {
        console.log("[Auth] ✅ Session found");
        setSession(currentSession);
        setUser(currentSession.user);
        
        // CRITICAL: Unblock UI IMMEDIATELY
        setIsLoading(false);
        
        // Load profile with cache (instant if available)
        await loadProfile(currentSession.user.id, currentSession.user.email || "", true);
      } else {
        console.log("[Auth] No active session");
        setSession(null);
        setUser(null);
        setProfile(null);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("[Auth] Initialization error:", error);
      setSession(null);
      setUser(null);
      setProfile(null);
      setIsLoading(false);
    }
  };

  // Initialize on mount
  useEffect(() => {
    initialize();
  }, []);

  /**
   * Monitor auth state changes
   */
  useEffect(() => {
    const subscription = authService.onAuthStateChange(
      async (event, currentSession) => {
        try {
          console.log("[Auth] State changed:", event);
          
          if (event === "SIGNED_IN" && currentSession?.user) {
            setSession(currentSession);
            setUser(currentSession.user);
            
            // Load profile (will use cache if available)
            await loadProfile(currentSession.user.id, currentSession.user.email || "", true);

            // Redirect after login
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
            
            // Clear cached profile on logout
            if (user?.id) {
              profileService.clearCachedProfile(user.id);
            }
            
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
          
          if (event === "USER_UPDATED" && currentSession?.user) {
            setSession(currentSession);
            setUser(currentSession.user);
            // Force fresh fetch on user update
            await loadProfile(currentSession.user.id, currentSession.user.email || "", false);
          }
        } catch (error) {
          console.error("[Auth] State change error:", error);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [router, user?.id]);

  /**
   * Subscribe to realtime profile updates to keep plan and role in sync
   */
  useEffect(() => {
    if (user?.id) {
      console.log(`[Auth] Subscribing to profile updates for user: ${user.id}`);
      const subscription = realtimeService.subscribeToProfile(
        user.id,
        (payload) => {
          console.log("[Auth] Realtime profile update received:", payload.new);
          
          // CRITICAL FIX: Update profile state directly instead of triggering full re-fetch
          // This prevents the circular loop: update → realtime → checkUser → update → ...
          if (payload.new) {
            setProfile(payload.new as any);
          }
        }
      );

      // Cleanup subscription on component unmount or user change
      return () => {
        console.log(`[Auth] Unsubscribing from profile updates for user: ${user.id}`);
        subscription.unsubscribe();
      };
    }
  }, [user?.id]);

  // Auth operations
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

  /**
   * Force refresh profile data - NUCLEAR OPTION
   */
  const checkUser = async () => {
    if (!user) {
      console.warn("[Auth] No user to refresh");
      return;
    }
    
    console.log("[Auth] 🔄 FORCE REFRESH - Bypassing cache");
    
    // Clear cache first
    profileService.clearCachedProfile(user.id);
    
    // Force fresh load (no cache)
    await loadProfile(user.id, user.email || "", false);
    
    toast({
      title: "Profile refreshed! ✅",
      description: "Your latest data has been loaded.",
      duration: 3000,
    });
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
    forceRefreshProfile: checkUser,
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
