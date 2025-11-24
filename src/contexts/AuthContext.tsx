import { createContext, useContext, useState, useEffect, ReactNode, useRef } from "react";
import { Session, User } from "@supabase/supabase-js";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";
import { useRouter } from "next/router";
import type { Database } from "@/integrations/supabase/types";
import { crmService } from "@/services/crmService";
import { tarventService } from "@/services/tarventService";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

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

// CRITICAL: Maximum time to wait for auth check before marking as ready
const MAX_AUTH_WAIT_TIME = 3000; // 3 seconds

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
  const authCheckTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper to restore session from localStorage immediately
  const restoreSessionFromCache = (): Session | null => {
    try {
      const cachedSession = localStorage.getItem('sb-session');
      if (cachedSession) {
        const parsed = JSON.parse(cachedSession);
        // Only use if not expired
        if (parsed.expires_at && parsed.expires_at * 1000 > Date.now()) {
          return parsed;
        }
      }
    } catch (error) {
      console.error('[AuthContext] Error restoring session from cache:', error);
    }
    return null;
  };

  // Helper to cache session to localStorage
  const cacheSession = (session: Session | null) => {
    try {
      if (session) {
        localStorage.setItem('sb-session', JSON.stringify(session));
      } else {
        localStorage.removeItem('sb-session');
      }
    } catch (error) {
      console.error('[AuthContext] Error caching session:', error);
    }
  };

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

  const loadProfile = async (userId: string): Promise<Profile | null> => {
    try {
      // Use cached profile if available
      if (profileCacheRef.current?.userId === userId) {
        return profileCacheRef.current.profile;
      }
      
      const fullProfile = await profileService.getOrCreateProfile(userId);
      if (fullProfile) {
        profileCacheRef.current = { userId, profile: fullProfile };
        return fullProfile;
      }
      
      return null;
    } catch (error) {
      console.error("[AuthContext] Error loading profile:", error);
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
        // CRITICAL FIX: Set a timeout to prevent infinite loading
        authCheckTimeoutRef.current = setTimeout(() => {
          if (mounted && isLoading) {
            console.warn('[AuthContext] Auth check timeout - marking as ready');
            setIsLoading(false);
          }
        }, MAX_AUTH_WAIT_TIME);

        // STEP 1: Try to restore session from cache immediately for faster UI response
        const cachedSession = restoreSessionFromCache();
        if (cachedSession?.user && mounted) {
          console.log('[AuthContext] Restored session from cache');
          setUser(cachedSession.user);
          setSession(cachedSession);
          setIsLoading(false); // Mark as ready immediately
          
          // Load profile in background
          loadProfile(cachedSession.user.id).then(userProfile => {
            if (mounted) {
              setProfile(userProfile);
            }
          });
          
          scheduleTokenRefresh(cachedSession.expires_at);
        }

        // STEP 2: Verify with Supabase (happens in background if cache was used)
        const currentSession = await authService.getCurrentSession();
        
        // Clear timeout if we got a response
        if (authCheckTimeoutRef.current) {
          clearTimeout(authCheckTimeoutRef.current);
          authCheckTimeoutRef.current = null;
        }
        
        if (!mounted) return;

        if (currentSession?.user) {
          const currentUser = currentSession.user;
          
          // Cache the fresh session
          cacheSession(currentSession);
          
          // Update state
          setUser(currentUser);
          setSession(currentSession);
          
          // Schedule token refresh
          scheduleTokenRefresh(currentSession.expires_at);
          
          // Load profile if not already loaded
          if (!profile || profile.id !== currentUser.id) {
            const userProfile = await loadProfile(currentUser.id);
            if (mounted) {
              setProfile(userProfile);
            }
          }
          
          // Mark as ready if not already
          if (mounted && isLoading) {
            setIsLoading(false);
          }
        } else {
          // No session - clear cache and mark as ready
          cacheSession(null);
          if (mounted) {
            setIsLoading(false);
          }
        }
      } catch (error: any) {
        console.error('[AuthContext] Error initializing auth:', error);
        
        // Clear timeout on error
        if (authCheckTimeoutRef.current) {
          clearTimeout(authCheckTimeoutRef.current);
          authCheckTimeoutRef.current = null;
        }
        
        // Only clear session on explicit auth errors, not network errors
        if (error?.message?.includes('refresh_token') || 
            error?.message?.includes('Invalid Refresh Token') ||
            error?.message?.includes('Session Expired')) {
          setUser(null);
          setProfile(null);
          setSession(null);
          profileCacheRef.current = null;
          cacheSession(null);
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
      if (authCheckTimeoutRef.current) {
        clearTimeout(authCheckTimeoutRef.current);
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
            
            // Cache the session
            cacheSession(currentSession);
            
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
            cacheSession(null);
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
            cacheSession(currentSession);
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
            cacheSession(null);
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

      // After successful sign up, sync user to CRM and Tarvent
      try {
        const sessionResult = await authService.getCurrentSession();
        const currentUser = sessionResult?.user;

        if (currentUser) {
          const nameToSend =
            fullName ||
            currentUser.user_metadata?.full_name ||
            (currentUser.email ? currentUser.email.split("@")[0] : "New User");

          // Sync to NinjaPipe CRM
          void crmService
            .syncUserToNinjaPipe(currentUser.id, {
              email: currentUser.email || email,
              name: nameToSend,
              phone: undefined,
              goals: [],
              focusArea: undefined,
              preferences: {}
            })
            .catch((err) => {
              console.error("[CRM] Failed to sync new user to NinjaPipe:", err);
            });

          // Sync to Tarvent email marketing
          void tarventService
            .syncUserOnRegistration(
              currentUser.id,
              currentUser.email || email,
              nameToSend,
              undefined
            )
            .catch((err) => {
              console.error("[Tarvent] Failed to sync new user to Tarvent:", err);
            });

          // Send welcome email via Tarvent
          void tarventService
            .sendWelcomeEmail(
              currentUser.email || email,
              fullName.split(" ")[0]
            )
            .catch((err) => {
              console.error("[Tarvent] Failed to send welcome email:", err);
            });
        }
      } catch (integrationError) {
        console.error("[Integration] Unexpected error during post-signup sync:", integrationError);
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
      cacheSession(null);
      const { error } = await authService.signOut();
      if (error) throw new Error(error.message);
      // Listener will handle state updates
    } catch (error) {
      console.error("[AuthContext] Logout error:", error);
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
