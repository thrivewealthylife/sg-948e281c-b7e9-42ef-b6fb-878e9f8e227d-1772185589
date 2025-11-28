import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useRouter } from "next/router";
import type { Database } from "@/integrations/supabase/types";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";
import { realtimeService } from "@/services/realtimeService";
import { useToast } from "@/hooks/use-toast";
import { preloadService } from "@/lib/preload";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const AUTH_BROADCAST_CHANNEL = "twl-auth-sync";
const NETWORK_CHECK_INTERVAL = 30000;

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
  isOnline: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState(true);
  const [authChannel, setAuthChannel] = useState<BroadcastChannel | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  // Cross-tab auth synchronization
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;
    
    const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
    setAuthChannel(channel);

    channel.onmessage = (event) => {
      const { type, payload } = event.data;
      
      if (type === "AUTH_STATE_CHANGE") {
        if (payload.event === "SIGNED_OUT") {
          setUser(null);
          setProfile(null);
          profileService.clearCache();
          sessionStorage.removeItem("session-valid-until");
        } else if (payload.event === "SIGNED_IN" && payload.session) {
          void checkUser();
        }
      } else if (type === "PROFILE_UPDATE") {
        setProfile(payload.profile);
      }
    };

    return () => {
      channel.close();
    };
  }, []);

  // Broadcast auth changes to other tabs
  const broadcastAuthChange = (type: string, payload: unknown) => {
    if (authChannel) {
      authChannel.postMessage({ type, payload });
    }
  };

  // Network status monitoring
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void checkUser();
    };
    
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Subscription status monitoring via URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    const success = params.get("success");
    
    if (sessionId || success === "true") {
      const timer = setTimeout(() => {
        void checkUser();
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [router.asPath]);

  /**
   * Load user profile - OPTIMIZED with instant cache + aggressive refresh
   */
  const loadProfile = async (userId: string, userEmail: string, forceFresh = false): Promise<void> => {
    try {
      console.log("[Auth] Loading profile for user:", userId, "forceFresh:", forceFresh);
      
      // STEP 1: If not forcing fresh, try instant cache load (no network delay)
      if (!forceFresh) {
        const cachedProfile = profileService.getCachedProfile(userId);
        if (cachedProfile) {
          console.log("[Auth] ⚡ Instant cache hit! Setting profile immediately");
          setProfile(cachedProfile);
          
          // Continue to refresh in background (don't await)
          profileService.getProfile(userId).then(freshProfile => {
            if (freshProfile && JSON.stringify(freshProfile) !== JSON.stringify(cachedProfile)) {
              console.log("[Auth] 🔄 Background refresh: profile updated");
              setProfile(freshProfile);
              broadcastAuthChange("PROFILE_UPDATE", { profile: freshProfile });
            }
          }).catch(err => {
            console.error("[Auth] Background refresh failed:", err);
          });
          
          // Exit early - we already have usable data
          return;
        }
      }
      
      // STEP 2: Force fresh database fetch (no cache)
      console.log("[Auth] Forcing fresh database fetch...");
      const userProfile = forceFresh 
        ? await profileService.getProfileFresh(userId)
        : await profileService.getProfile(userId);
      
      // If no profile exists, create one
      if (!userProfile) {
        console.log("[Auth] Profile not found, creating new profile...");
        const newProfile = await profileService.createProfile(userId, userEmail);
        
        if (newProfile) {
          console.log("[Auth] ✅ New profile created successfully");
          setProfile(newProfile);
          broadcastAuthChange("PROFILE_UPDATE", { profile: newProfile });
          return;
        }
        
        console.error("[Auth] ❌ Failed to create profile");
        // Set minimal fallback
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
        return;
      }
      
      console.log("[Auth] ✅ Profile loaded successfully:", {
        email: userProfile.email,
        name: userProfile.full_name,
        role: userProfile.role,
        plan: userProfile.plan,
      });
      setProfile(userProfile);
      broadcastAuthChange("PROFILE_UPDATE", { profile: userProfile });
      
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
   * Monitor auth state changes - OPTIMIZED to skip unnecessary work on logout
   */
  useEffect(() => {
    const subscription = authService.onAuthStateChange(
      async (event, currentSession) => {
        try {
          console.log("[Auth] State changed:", event);
          
          // CRITICAL: Skip all processing on SIGNED_OUT - state is already cleared
          if (event === "SIGNED_OUT") {
            console.log("[Auth] ⚡ Fast logout - state already cleared");
            return;
          }
          
          if (event === "SIGNED_IN" && currentSession?.user) {
            setSession(currentSession);
            setUser(currentSession.user);
            
            // OPTIMIZED: Load profile asynchronously without blocking
            loadProfile(currentSession.user.id, currentSession.user.email || "", true).catch(err => {
              console.error("[Auth] Profile load failed (non-blocking):", err);
            });

            // Redirect after login (don't wait for profile)
            const url = new URL(window.location.href);
            const redirectParam =
              url.searchParams.get("redirect") ??
              sessionStorage.getItem("redirectAfterLogin") ??
              "/";
            sessionStorage.removeItem("redirectAfterLogin");
            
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
            // Force fresh fetch on user update (non-blocking)
            loadProfile(currentSession.user.id, currentSession.user.email || "", false).catch(err => {
              console.error("[Auth] Profile update failed (non-blocking):", err);
            });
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
          console.log("[Auth] 🔄 Realtime profile update received:", payload.new);
          
          // Update profile state directly with fresh data
          if (payload.new) {
            const freshProfile = payload.new as Profile;
            setProfile(freshProfile);
            
            // Update cache with fresh data
            profileService.cacheProfile(freshProfile);
            
            // Broadcast to other tabs
            broadcastAuthChange("PROFILE_UPDATE", { profile: freshProfile });
            
            // Show toast notification for plan changes
            if (payload.old && (payload.old as any).plan !== freshProfile.plan) {
              toast({
                title: "Plan Updated! 🎉",
                description: `Your plan has been upgraded to ${freshProfile.plan}`,
                duration: 5000,
              });
            }
          }
        }
      );

      return () => {
        console.log(`[Auth] Unsubscribing from profile updates for user: ${user.id}`);
        subscription.unsubscribe();
      };
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id && profile) {
      void preloadService.preloadCriticalData(user.id);
    }
  }, [user?.id, profile?.id]);

  // Auth operations
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { error } = await authService.signIn(email, password);
      if (error) throw new Error(error.message);
      // Don't set loading to false - let auth state change handle it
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

  // OPTIMIZED: Instant logout with optimistic UI updates
  const logout = async () => {
    try {
      console.log("[Auth] 🚀 Fast logout initiated");
      
      // STEP 1: Immediately clear UI state (optimistic update)
      const userId = user?.id;
      setUser(null);
      setProfile(null);
      setSession(null);
      
      // STEP 2: Clear caches synchronously
      if (userId) {
        profileService.clearCachedProfile(userId);
      }
      profileService.clearCache();
      sessionStorage.removeItem("session-valid-until");
      
      // STEP 3: Broadcast immediately to other tabs
      broadcastAuthChange("AUTH_STATE_CHANGE", {
        event: "SIGNED_OUT",
        session: null
      });
      
      // STEP 4: Redirect immediately (don't wait for Supabase)
      router.push("/welcome");
      
      // STEP 5: Background cleanup (fire and forget)
      authService.signOutFast().catch(err => {
        console.error("[Auth] Background signOut error (non-blocking):", err);
      });
      
      console.log("[Auth] ✅ Instant logout complete");
    } catch (error) {
      console.error("[Auth] Logout error:", error);
      // Even on error, ensure we clear state and redirect
      setUser(null);
      setProfile(null);
      setSession(null);
      router.push("/welcome");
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
   * Force refresh profile data - NUCLEAR OPTION with aggressive fresh fetch
   */
  const checkUser = async () => {
    if (!user) {
      console.warn("[Auth] No user to refresh");
      return;
    }
    
    console.log("[Auth] 🔄 FORCE REFRESH - Bypassing all caches");
    
    // Clear cache first
    profileService.clearCachedProfile(user.id);
    
    // Force aggressive fresh load (no cache, uses .single() instead of .maybeSingle())
    await loadProfile(user.id, user.email || "", true);
    
    toast({
      title: "Profile refreshed! ✅",
      description: "Your latest plan and settings have been loaded.",
      duration: 3000,
    });
  };

  // Enhanced checkUser with network awareness
  const enhancedCheckUser = async () => {
    if (!isOnline) {
      return;
    }
    await checkUser();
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
    checkUser: enhancedCheckUser,
    forceRefreshProfile: checkUser,
    isOnline,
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
