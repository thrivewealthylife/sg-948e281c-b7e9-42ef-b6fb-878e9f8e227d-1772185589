import { createContext, useContext, useState, useEffect, ReactNode, useRef } from "react";
import { useRouter } from "next/router";
import { createClient, Session, User } from "@supabase/supabase-js";
import { authService } from "@/services/authService";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type UserProfile = Tables<"profiles">;

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  checkUser: () => Promise<void>;
  hasAccess: (requiredPlan: "free" | "premium" | "lifetime") => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Profile cache to prevent redundant fetches
const profileCache = new Map<string, { profile: UserProfile | null; timestamp: number }>();
const CACHE_TTL = 60000; // 1 minute cache

const getOrCreateProfile = async (authUser: User): Promise<UserProfile | null> => {
  try {
    // Check cache first
    const cached = profileCache.get(authUser.id);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log("[Auth] Using cached profile");
      return cached.profile;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .single();

    if (profileError && profileError.code !== "PGRST116") {
      console.error("Error fetching profile:", profileError);
      return null;
    }

    if (!profile) {
      console.log("Profile not found, creating one...");
      const { data: newProfile, error: createError } = await supabase
        .from("profiles")
        .insert({
          id: authUser.id,
          email: authUser.email,
          full_name: authUser.user_metadata?.full_name || authUser.email?.split("@")[0] || "New User",
          plan: 'free',
        })
        .select("*")
        .single();
      
      if (createError) {
        console.error("Error creating profile:", createError);
        return null;
      }
      
      // Cache the new profile
      profileCache.set(authUser.id, { profile: newProfile, timestamp: Date.now() });
      return newProfile;
    }

    // Cache the fetched profile
    profileCache.set(authUser.id, { profile, timestamp: Date.now() });
    return profile;
  } catch (error) {
    console.error("Unexpected error in getOrCreateProfile:", error);
    return null;
  }
};

const canAccessLocalStorage = (): boolean => {
  try {
    if (typeof window === 'undefined') return false;
    const test = '__storage_test__';
    window.localStorage.setItem(test, test);
    window.localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const isNavigatingRef = useRef(false);
  const authStateDebounceRef = useRef<NodeJS.Timeout | null>(null);
  
  // HMR-resilient navigation state
  const hasNavigatedThisSession = () => {
    if (typeof window === 'undefined') return false;
    try {
      return sessionStorage.getItem('auth_navigated') === 'true';
    } catch {
      return false;
    }
  };
  
  const markNavigated = () => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.setItem('auth_navigated', 'true');
    } catch {
      // Ignore storage errors
    }
  };
  
  const clearNavigationFlag = () => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.removeItem('auth_navigated');
    } catch {
      // Ignore storage errors
    }
  };

  const checkUser = async () => {
    if (hasCheckedSession) return;
    
    try {
      console.log("[Auth] Checking user session...");
      
      const storageAvailable = canAccessLocalStorage();
      
      if (!storageAvailable) {
        console.warn("[Auth] localStorage blocked - attempting recovery");
        
        const { data: { user: directUser }, error: userError } = await supabase.auth.getUser();
        
        if (!userError && directUser) {
          console.log("[Auth] Session recovered (storage blocked)");
          setUser(directUser);
          const userProfile = await getOrCreateProfile(directUser);
          setProfile(userProfile);
          setIsLoading(false);
          setHasCheckedSession(true);
          return;
        }
        
        console.log("[Auth] No session found (storage blocked)");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        setHasCheckedSession(true);
        return;
      }
      
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error("[Auth] Session error:", sessionError);
        
        if (sessionError.message?.includes('storage') || sessionError.message?.includes('localStorage')) {
          const { data: { user: directUser }, error: userError } = await supabase.auth.getUser();
          
          if (!userError && directUser) {
            console.log("[Auth] Session recovered after storage error");
            setUser(directUser);
            const userProfile = await getOrCreateProfile(directUser);
            setProfile(userProfile);
            setIsLoading(false);
            setHasCheckedSession(true);
            return;
          }
        }
        
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        setHasCheckedSession(true);
        return;
      }
      
      if (!session) {
        console.log("[Auth] No active session");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        setHasCheckedSession(true);
        return;
      }

      console.log("[Auth] Session restored:", session.user.email);
      
      setUser(session.user);
      
      // Load profile in parallel with setting user
      getOrCreateProfile(session.user).then(userProfile => {
        setProfile(userProfile);
        console.log("[Auth] Profile loaded:", userProfile?.full_name);
      });
      
      setIsLoading(false);
      setHasCheckedSession(true);
    } catch (error) {
      console.error("[Auth] Error checking user:", error);
      setIsLoading(false);
      setHasCheckedSession(true);
    }
  };
  
  useEffect(() => {
    checkUser();
    
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("[Auth] Auth state changed:", event);
      
      // Debounce rapid auth state changes (like token refreshes)
      if (authStateDebounceRef.current) {
        clearTimeout(authStateDebounceRef.current);
      }
      
      if (event === 'SIGNED_OUT') {
        console.log("[Auth] User signed out");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        clearNavigationFlag();
        // Clear profile cache on sign out
        profileCache.clear();
        return;
      }
      
      if (event === 'SIGNED_IN') {
        console.log("[Auth] User signed in");
        const authUser = session?.user;
        
        if (!authUser) {
          setUser(null);
          setProfile(null);
          return;
        }
        
        // Set user immediately for faster UI update
        setUser(authUser);
        
        // Load profile asynchronously
        getOrCreateProfile(authUser).then(userProfile => {
          setProfile(userProfile);
        });
        
        // Handle navigation without blocking
        if (!isNavigatingRef.current && 
            !hasNavigatedThisSession() && 
            router.pathname === '/login') {
          isNavigatingRef.current = true;
          markNavigated();
          console.log("[Auth] Redirecting to /today");
          
          router.replace('/today').finally(() => {
            isNavigatingRef.current = false;
          });
        }
        return;
      }
      
      if (event === 'TOKEN_REFRESHED') {
        // Debounce profile refresh on token refresh (happens frequently)
        authStateDebounceRef.current = setTimeout(async () => {
          console.log("[Auth] Token refreshed - updating session");
          const authUser = session?.user;
          
          if (authUser && authUser.id !== user?.id) {
            setUser(authUser);
            // Only fetch profile if user changed
            const userProfile = await getOrCreateProfile(authUser);
            setProfile(userProfile);
          }
        }, 500);
      }
    });
    
    return () => {
      authListener?.subscription.unsubscribe();
      if (authStateDebounceRef.current) {
        clearTimeout(authStateDebounceRef.current);
      }
    };
  }, [router, user]);

  const login = async (email: string, password: string) => {
    try {
      const { error } = await authService.signIn(email, password);
      if (error) throw new Error(error.message);
      // The onAuthStateChange listener will handle the rest
    } catch (error) {
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      });
      if (error) throw new Error(error.message);
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  const logout = async () => {
    setIsLoading(true);
    await authService.signOut();
    setUser(null);
    setProfile(null);
    profileCache.clear();
    setIsLoading(false);
  };
  
  const signInWithGoogle = async () => {
    const { error } = await authService.signInWithGoogle();
    if (error) {
      console.error("Google Sign-In Error:", error.message);
      throw new Error(error.message);
    }
  };

  const signInWithFacebook = async () => {
    const { error } = await authService.signInWithFacebook();
    if (error) {
      console.error("Facebook Sign-In Error:", error.message);
      throw new Error(error.message);
    }
  };

  const hasAccess = (requiredPlan: "free" | "premium" | "lifetime") => {
    if (!profile || !profile.plan) return false;
    const planHierarchy = { free: 0, premium: 1, lifetime: 2 };
    return planHierarchy[profile.plan] >= planHierarchy[requiredPlan];
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        signInWithGoogle,
        signInWithFacebook,
        checkUser,
        hasAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
