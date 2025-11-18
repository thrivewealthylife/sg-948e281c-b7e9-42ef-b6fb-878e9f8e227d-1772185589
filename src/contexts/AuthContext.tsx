import { createContext, useContext, useState, useEffect, ReactNode, useRef } from "react";
import { Session, User } from "@supabase/supabase-js";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";
import { useRouter } from "next/router";
import type { Database } from "@/integrations/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"] & {
  plan?: "free" | "premium" | "lifetime"; // Explicitly add plan
  subscription_tier?: string; // For legacy or other uses
};

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasAccess: (requiredPlan?: "free" | "premium" | "lifetime") => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<{ ok: boolean; error?: string; code?: string }>;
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
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  
  const isProcessingAuthRef = useRef(false);
  const profileCacheRef = useRef<{ userId: string; profile: Profile } | null>(null);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastRefreshRef = useRef<number>(0);

  // Aggressive token refresh - refresh token every 45 minutes (before 1 hour expiry)
  const scheduleTokenRefresh = (expiresAt?: number) => {
    // Clear existing timer
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }

    // Calculate time until refresh (45 minutes or 75% of token lifetime)
    const now = Date.now() / 1000;
    const timeUntilExpiry = expiresAt ? expiresAt - now : 3600;
    const refreshInterval = Math.max(timeUntilExpiry * 0.75, 2700); // 45 min minimum
    
    console.log('[AuthContext] Scheduling token refresh in', Math.floor(refreshInterval / 60), 'minutes');

    refreshTimerRef.current = setTimeout(async () => {
      const timeSinceLastRefresh = Date.now() - lastRefreshRef.current;
      
      // Prevent refresh spam (min 5 minutes between refreshes)
      if (timeSinceLastRefresh < 300000) {
        console.log('[AuthContext] Skipping refresh - too soon since last refresh');
        scheduleTokenRefresh(expiresAt);
        return;
      }

      console.log('[AuthContext] Performing scheduled token refresh');
      try {
        const refreshedSession = await authService.getCurrentSession();
        
        if (!refreshedSession) {
          console.error('[AuthContext] Token refresh failed: No session returned.');
          // Don't log out on refresh failure - might be temporary network issue
          // Try again in 5 minutes
          scheduleTokenRefresh(Date.now() / 1000 + 300);
          return;
        }

        if (refreshedSession) {
          lastRefreshRef.current = Date.now();
          setSession(refreshedSession);
          console.log('[AuthContext] Token refreshed successfully');
          scheduleTokenRefresh(refreshedSession.expires_at);
        }
      } catch (error) {
        console.error('[AuthContext] Unexpected error during token refresh:', error);
        scheduleTokenRefresh(Date.now() / 1000 + 300);
      }
    }, refreshInterval * 1000);
  };

  const loadProfile = async (userId: string) => {
    try {
      // Use cached profile if available
      if (profileCacheRef.current?.userId === userId) {
        return profileCacheRef.current.profile;
      }
      
      // Fetch or create profile, ensuring plan is selected
      const { data: fetchedProfile, error } = await authService.getProfile(userId);
      
      if (error) {
        console.error('[AuthContext] Error loading profile:', error);
        return null;
      }

      if (fetchedProfile) {
        // Also fetch from userContentService if needed, or getOrCreateProfile
        const fullProfile = await profileService.getOrCreateProfile(userId);
        if(fullProfile) {
            profileCacheRef.current = { userId, profile: fullProfile };
            return fullProfile;
        }
      }
      return null;
    } catch (error) {
      console.error('[AuthContext] Error loading profile:', error);
      return null;
    }
  };

  const checkUser = async () => {
    if (!user) return;
    try {
      profileCacheRef.current = null;
      const freshProfile = await loadProfile(user.id);
      if (freshProfile) {
        setProfile(freshProfile);
      }
    } catch (error) {
      console.error('[AuthContext] Error refreshing profile:', error);
    }
  };

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        const currentSession = await authService.getCurrentSession();
        if (!mounted) return;

        if (currentSession?.user) {
          const currentUser = currentSession.user;
          setUser(currentUser);
          setSession(currentSession);
          
          // Schedule token refresh
          scheduleTokenRefresh(currentSession.expires_at);
          
          // CRITICAL: Wait for profile to be fully loaded before marking as ready
          const userProfile = await loadProfile(currentUser.id);
          if (mounted) {
            setProfile(userProfile);
            setIsLoading(false);
          }
        } else {
          // No session, mark as loaded immediately
          if (mounted) {
            setIsLoading(false);
          }
        }
      } catch (error: any) {
        console.error('[AuthContext] Error initializing auth:', error);
        
        // Only clear session on explicit auth errors, not network errors
        if (error?.message?.includes('refresh_token') || 
            error?.message?.includes('Invalid Refresh Token') ||
            error?.message?.includes('Session Expired')) {
          setUser(null);
          setProfile(null);
          setSession(null);
          profileCacheRef.current = null;
          sessionStorage.setItem('sessionExpired', 'true');
        } else {
          // Network error or other issue - keep trying
          console.warn('[AuthContext] Non-fatal init error, will retry');
        }
        
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      mounted = false;
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const { data: { subscription } } = authService.onAuthStateChange(
      async (event, currentSession) => {
        if (isProcessingAuthRef.current) return;
        isProcessingAuthRef.current = true;

        setIsLoading(true);
        try {
          console.log('[AuthContext] Auth event:', event);
          
          if (event === "SIGNED_IN" && currentSession?.user) {
            const currentUser = currentSession.user;
            setUser(currentUser);
            setSession(currentSession);
            scheduleTokenRefresh(currentSession.expires_at);
            const userProfile = await loadProfile(currentUser.id);
            setProfile(userProfile);

            const redirectPath = sessionStorage.getItem("redirectAfterLogin");
            sessionStorage.removeItem("redirectAfterLogin");

            if (
              redirectPath ||
              router.pathname.includes("/login") ||
              router.pathname.includes("/register") ||
              router.pathname.includes("/welcome")
            ) {
              router.push(redirectPath || "/");
            }
          } else if (event === 'SIGNED_OUT') {
            setUser(null);
            setProfile(null);
            setSession(null);
            profileCacheRef.current = null;
            if (refreshTimerRef.current) {
              clearTimeout(refreshTimerRef.current);
            }
            router.push('/welcome');
          } else if (event === 'TOKEN_REFRESHED' && currentSession) {
            console.log('[AuthContext] Token refreshed via auth state change');
            lastRefreshRef.current = Date.now();
            setSession(currentSession);
            scheduleTokenRefresh(currentSession.expires_at);
            if (currentSession.user) {
              setUser(currentSession.user);
            }
          } else if (event === 'USER_UPDATED' && currentSession?.user) {
            setUser(currentSession.user);
          }
        } catch (error: any) {
          console.error('[AuthContext] Error handling auth state change:', error);
          
          // Only handle critical auth errors, not network issues
          if (error?.message?.includes('refresh_token') || 
              error?.message?.includes('Invalid Refresh Token') ||
              error?.message?.includes('Session Expired')) {
            setUser(null);
            setProfile(null);
            setSession(null);
            profileCacheRef.current = null;
            sessionStorage.setItem('sessionExpired', 'true');
            
            if (!router.pathname.includes('/welcome') && 
                !router.pathname.includes('/login') && 
                !router.pathname.includes('/register')) {
              router.push('/welcome');
            }
          } else {
            console.warn('[AuthContext] Non-fatal auth event error, maintaining session');
          }
        } finally {
          setIsLoading(false);
          isProcessingAuthRef.current = false;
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
      // Listener will handle redirect and state updates
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  const register = async (email: string, password: string, fullName: string): Promise<{ ok: boolean; error?: string; code?: string }> => {
    setIsLoading(true);
    try {
      const { error } = await authService.signUp(email, password, { full_name: fullName });
      if (error) {
        if (error.code === "email_confirmation_required") {
          return { ok: true, code: error.code };
        }
        return { ok: false, error: error.message, code: error.code };
      }
      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e?.message || "Failed to create account" };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      const { error } = await authService.signOut();
      if (error) throw new Error(error.message);
      // Listener will handle state updates
    } catch (error) {
      console.error('[AuthContext] Logout error:', error);
      throw error;
    }
  };

  const signInWithSocialProvider = async (provider: "google" | "facebook") => {
    try {
      const { error } = provider === 'google' 
        ? await authService.signInWithGoogle() 
        : await authService.signInWithFacebook();
      if (error) throw new Error(error.message);
    } catch (error) {
      throw error;
    }
  };

  const signInWithGoogle = () => signInWithSocialProvider("google");
  const signInWithFacebook = () => signInWithSocialProvider("facebook");

  const isAuthenticated = !!user && !!session;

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
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
