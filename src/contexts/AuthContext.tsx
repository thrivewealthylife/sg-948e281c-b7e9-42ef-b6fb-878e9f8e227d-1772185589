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

const getOrCreateProfile = async (authUser: User): Promise<UserProfile | null> => {
  try {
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
      console.log("Profile not found for user, creating one...");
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
      return newProfile;
    }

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
  const mountTimeRef = useRef<number>(Date.now());
  
  // HMR-resilient navigation state using sessionStorage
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
    
    // Stabilization delay: wait 100ms after mount to let iframe settle
    const timeSinceMount = Date.now() - mountTimeRef.current;
    if (timeSinceMount < 100) {
      await new Promise(resolve => setTimeout(resolve, 100 - timeSinceMount));
    }
    
    try {
      console.log("[Auth] Checking user session...");
      
      const storageAvailable = canAccessLocalStorage();
      
      if (!storageAvailable) {
        console.warn("[Auth] localStorage is blocked - attempting alternative session recovery");
        
        const { data: { user: directUser }, error: userError } = await supabase.auth.getUser();
        
        if (!userError && directUser) {
          console.log("[Auth] Session recovered via direct user check (storage blocked)");
          setUser(directUser);
          const userProfile = await getOrCreateProfile(directUser);
          setProfile(userProfile);
          setIsLoading(false);
          setHasCheckedSession(true);
          return;
        }
        
        console.log("[Auth] No session found (storage blocked) - treating as logged out");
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
          console.log("[Auth] Storage error detected - attempting recovery");
          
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
        console.log("[Auth] No active session found");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        setHasCheckedSession(true);
        return;
      }

      console.log("[Auth] Session restored successfully for user:", session.user.email);
      
      const authUser = session.user;
      setUser(authUser);
      
      if (authUser) {
        const userProfile = await getOrCreateProfile(authUser);
        setProfile(userProfile);
        console.log("[Auth] Profile loaded:", userProfile?.full_name);
      } else {
        setProfile(null);
      }
      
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
      
      if (event === 'SIGNED_OUT') {
        console.log("[Auth] User signed out");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        clearNavigationFlag();
        return;
      }
      
      if (event === 'SIGNED_IN') {
        console.log("[Auth] User signed in");
        const authUser = session?.user;
        setUser(authUser || null);
        
        if (authUser) {
          const userProfile = await getOrCreateProfile(authUser);
          setProfile(userProfile);
          
          // HMR-resilient navigation: check if we've already navigated this session
          if (!isNavigatingRef.current && 
              !hasNavigatedThisSession() && 
              router.pathname === '/login') {
            isNavigatingRef.current = true;
            markNavigated();
            console.log("[Auth] Redirecting to /today");
            
            // Small delay to ensure state is settled
            await new Promise(resolve => setTimeout(resolve, 100));
            await router.replace('/today');
            
            // Reset flag after navigation completes
            setTimeout(() => {
              isNavigatingRef.current = false;
            }, 500);
          }
        } else {
          setProfile(null);
        }
        return;
      }
      
      if (event === 'TOKEN_REFRESHED') {
        console.log("[Auth] Token refreshed");
        const authUser = session?.user;
        setUser(authUser || null);
        
        if (authUser) {
          const userProfile = await getOrCreateProfile(authUser);
          setProfile(userProfile);
        } else {
          setProfile(null);
        }
      }
    });
    
    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [router]);

  const login = async (email: string, password: string) => {
    try {
      const { error } = await authService.signIn(email, password);
      if (error) throw new Error(error.message);
      // The onAuthStateChange listener will handle the rest including navigation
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
