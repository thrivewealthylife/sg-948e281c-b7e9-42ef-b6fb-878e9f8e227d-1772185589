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
   * Load user profile - simple and direct with AGGRESSIVE CACHE CLEARING
   */
  const loadProfile = async (userId: string, userEmail: string): Promise<void> => {
    try {
      console.log("[Auth] Loading profile for user:", userId);
      
      // CRITICAL: Clear any cached profile state first
      setProfile(null);
      
      // Force a small delay to ensure cache clear processes
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Try to get existing profile with fresh query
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
          subscription_type: userProfile.subscription_type,
          subscription_status: userProfile.subscription_status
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
   * Initialize auth state on mount
   */
  const initialize = async () => {
    console.log("[Auth] Initializing...");
    
    try {
      const currentSession = await authService.getCurrentSession();
      
      if (currentSession?.user) {
        console.log("[Auth] Session found, setting user");
        setSession(currentSession);
        setUser(currentSession.user);
        
        // Unblock UI immediately
        setIsLoading(false);
        
        // Load profile in background
        loadProfile(currentSession.user.id, currentSession.user.email || "").catch(err => {
          console.error("[Auth] Background profile load failed:", err);
        });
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
            
            // Load profile
            await loadProfile(currentSession.user.id, currentSession.user.email || "");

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
            await loadProfile(currentSession.user.id, currentSession.user.email || "");
          }
        } catch (error) {
          console.error("[Auth] State change error:", error);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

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
    
    console.log("[Auth] 🔄 FORCE REFRESH - Using nuclear fresh fetch");
    
    // Step 1: Clear current profile immediately
    setProfile(null);
    
    // Step 2: Force a delay to ensure React processes the state change
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Step 3: Use the FRESH fetch method that bypasses all caching
    try {
      console.log("[Auth] Fetching with getProfileFresh (cache bypass)...");
      const freshProfile = await profileService.getProfileFresh(user.id);
      
      if (!freshProfile) {
        console.error("[Auth] ❌ Failed to fetch fresh profile data");
        
        // Try one more time with regular getProfile as fallback
        console.log("[Auth] Trying fallback getProfile...");
        const fallbackProfile = await profileService.getProfile(user.id);
        
        if (!fallbackProfile) {
          toast({
            title: "Refresh failed",
            description: "Could not load your latest profile data. Please try logging out and back in.",
            variant: "destructive"
          });
          return;
        }
        
        setProfile(fallbackProfile);
        toast({
          title: "Profile refreshed (fallback)",
          description: `Loaded via fallback: ${fallbackProfile.plan} plan, ${fallbackProfile.role} role`,
          duration: 5000,
        });
        return;
      }
      
      console.log("[Auth] ✅ Fresh profile loaded:", {
        email: freshProfile.email,
        name: freshProfile.full_name,
        role: freshProfile.role,
        plan: freshProfile.plan,
        subscription_type: freshProfile.subscription_type,
        subscription_status: freshProfile.subscription_status
      });
      
      // Step 4: Set the fresh profile
      setProfile(freshProfile);
      
      toast({
        title: "Profile refreshed! ✅",
        description: `Loaded your latest data: ${freshProfile.plan} plan, ${freshProfile.role} role`,
        duration: 5000,
      });
    } catch (error) {
      console.error("[Auth] Error refreshing profile:", error);
      toast({
        title: "Refresh error",
        description: error instanceof Error ? error.message : "An error occurred while refreshing your profile.",
        variant: "destructive"
      });
    }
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
