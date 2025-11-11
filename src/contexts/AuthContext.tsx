import { createContext, useContext, useState, useEffect, ReactNode, useRef } from "react";
import { Session, User } from "@supabase/supabase-js";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";
import { useRouter } from "next/router";
import type { Database } from "@/integrations/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasAccess: (requiredPlan?: "free" | "premium" | "lifetime") => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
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
  
  // Prevent duplicate operations
  const isProcessingAuthRef = useRef(false);
  const profileCacheRef = useRef<{ userId: string; profile: Profile } | null>(null);

  // Load profile with caching
  const loadProfile = async (userId: string) => {
    try {
      // Return cached profile if available
      if (profileCacheRef.current?.userId === userId) {
        console.log('[AuthContext] Using cached profile');
        return profileCacheRef.current.profile;
      }

      console.log('[AuthContext] Fetching profile for user:', userId);
      const fetchedProfile = await profileService.getOrCreateProfile(userId);
      
      if (fetchedProfile) {
        // Update cache
        profileCacheRef.current = { userId, profile: fetchedProfile };
        return fetchedProfile;
      }
      
      return null;
    } catch (error) {
      console.error('[AuthContext] Error loading profile:', error);
      return null;
    }
  };

  // Refresh profile (exposed to components)
  const checkUser = async () => {
    if (!user) return;
    
    try {
      // Clear cache to force fresh fetch
      profileCacheRef.current = null;
      const freshProfile = await loadProfile(user.id);
      if (freshProfile) {
        setProfile(freshProfile);
      }
    } catch (error) {
      console.error('[AuthContext] Error refreshing profile:', error);
    }
  };

  // Initialize auth state on mount
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        console.log('[AuthContext] Initializing auth state...');
        
        const currentUser = await authService.getCurrentUser();
        const currentSession = await authService.getCurrentSession();

        if (!mounted) return;

        if (currentUser && currentSession) {
          console.log('[AuthContext] Found existing session for:', currentUser.email);
          setUser(currentUser);
          setSession(currentSession);
          
          // Load profile in parallel
          const userProfile = await loadProfile(currentUser.id);
          if (mounted && userProfile) {
            setProfile(userProfile);
          }
        } else {
          console.log('[AuthContext] No active session found');
        }
      } catch (error) {
        console.error('[AuthContext] Error initializing auth:', error);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      mounted = false;
    };
  }, []);

  // Handle auth state changes with optimization
  useEffect(() => {
    console.log('[AuthContext] Setting up auth state listener');
    
    const { data: { subscription } } = authService.onAuthStateChange(
      async (event, currentSession) => {
        console.log('[AuthContext] Auth event:', event);

        // Prevent concurrent processing
        if (isProcessingAuthRef.current) {
          console.log('[AuthContext] Already processing auth event, skipping');
          return;
        }

        isProcessingAuthRef.current = true;

        try {
          if (event === 'SIGNED_IN') {
            console.log('[AuthContext] User signed in via listener');
            
            if (currentSession?.user) {
              // Set auth state immediately
              setUser(currentSession.user);
              setSession(currentSession);
              setIsLoading(false);
              
              // Load profile asynchronously (non-blocking)
              loadProfile(currentSession.user.id).then(userProfile => {
                if (userProfile) {
                  setProfile(userProfile);
                }
              });

              // Redirect after state is set
              setTimeout(() => {
                const redirectPath = sessionStorage.getItem('redirectAfterLogin') || '/';
                sessionStorage.removeItem('redirectAfterLogin');
                console.log('[AuthContext] Redirecting to:', redirectPath);
                router.push(redirectPath);
              }, 100);
            }
          } else if (event === 'SIGNED_OUT') {
            console.log('[AuthContext] User signed out');
            setUser(null);
            setProfile(null);
            setSession(null);
            profileCacheRef.current = null;
            setIsLoading(false);
            router.push('/welcome');
          } else if (event === 'TOKEN_REFRESHED') {
            console.log('[AuthContext] Token refreshed');
            if (currentSession) {
              setSession(currentSession);
            }
          } else if (event === 'USER_UPDATED') {
            console.log('[AuthContext] User updated');
            if (currentSession?.user) {
              setUser(currentSession.user);
            }
          }
        } catch (error) {
          console.error('[AuthContext] Error handling auth state change:', error);
          setIsLoading(false);
        } finally {
          isProcessingAuthRef.current = false;
        }
      }
    );

    return () => {
      console.log('[AuthContext] Cleaning up auth listener');
      subscription.unsubscribe();
    };
  }, [router]);

  // Login function with immediate state update
  const login = async (email: string, password: string) => {
    console.log('[AuthContext] Login attempt for:', email);
    setIsLoading(true);

    try {
      const { user: signedInUser, error } = await authService.signIn(email, password);

      if (error) {
        console.error('[AuthContext] Login error:', error);
        setIsLoading(false);
        throw new Error(error.message);
      }

      if (!signedInUser) {
        console.error('[AuthContext] No user returned from signIn');
        setIsLoading(false);
        throw new Error('Sign in failed - no user returned');
      }

      console.log('[AuthContext] Sign in successful, setting state immediately');

      // CRITICAL FIX: Set auth state immediately, don't wait for listener
      const currentSession = await authService.getCurrentSession();
      
      if (currentSession) {
        setUser(signedInUser);
        setSession(currentSession);
        
        // Load profile in background
        loadProfile(signedInUser.id).then(userProfile => {
          if (userProfile) {
            setProfile(userProfile);
          }
        });

        // Unblock UI immediately
        setIsLoading(false);
        
        // Redirect after brief delay to ensure state propagates
        setTimeout(() => {
          const redirectPath = sessionStorage.getItem('redirectAfterLogin') || '/';
          sessionStorage.removeItem('redirectAfterLogin');
          console.log('[AuthContext] Redirecting to:', redirectPath);
          router.push(redirectPath);
        }, 200);
      } else {
        console.warn('[AuthContext] Session not found after sign in');
        setIsLoading(false);
        throw new Error('Failed to establish session');
      }
    } catch (error) {
      console.error('[AuthContext] Login exception:', error);
      setIsLoading(false);
      throw error;
    }
  };

  // Register function
  const register = async (email: string, password: string, fullName: string) => {
    setIsLoading(true);

    try {
      const { user: newUser, error } = await authService.signUp(email, password, { full_name: fullName });

      if (error) {
        setIsLoading(false);
        throw new Error(error.message);
      }

      if (!newUser) {
        setIsLoading(false);
        throw new Error('Registration failed');
      }

      setIsLoading(false);
      // Don't set user state yet - wait for email confirmation
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      const { error } = await authService.signOut();
      
      if (error) {
        throw new Error(error.message);
      }

      // Auth state change listener will handle state updates
    } catch (error) {
      console.error('[AuthContext] Logout error:', error);
      throw error;
    }
  };

  // Social login functions
  const signInWithGoogle = async () => {
    try {
      const { error } = await authService.signInWithGoogle();
      
      if (error) {
        throw new Error(error.message);
      }
      
      // OAuth will redirect to callback page
    } catch (error) {
      throw error;
    }
  };

  const signInWithFacebook = async () => {
    try {
      const { error } = await authService.signInWithFacebook();
      
      if (error) {
        throw new Error(error.message);
      }
      
      // OAuth will redirect to callback page
    } catch (error) {
      throw error;
    }
  };

  const isAuthenticated = !!user && !!session;

  const hasAccess = (requiredPlan: "free" | "premium" | "lifetime" = "free") => {
    if (!profile?.plan) return false;
    const planHierarchy = {
      free: 0,
      premium: 1,
      lifetime: 2,
    };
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
