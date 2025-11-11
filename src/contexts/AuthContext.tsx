import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { createClient, Session, User } from "@supabase/supabase-js";
import { authService } from "@/services/authService";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

// Define a consistent profile type based on the 'profiles' table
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

// Helper to get or create a user profile
const getOrCreateProfile = async (authUser: User): Promise<UserProfile | null> => {
  try {
    // 1. Check if profile exists
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .single();

    if (profileError && profileError.code !== "PGRST116") { // PGRST116 is "Row not found"
      console.error("Error fetching profile:", profileError);
      return null;
    }

    // 2. Create profile if it doesn't exist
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

// Helper to safely check localStorage availability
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
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  
  const checkUser = async () => {
    // Only run initial check once
    if (hasCheckedSession) return;
    
    try {
      console.log("[Auth] Checking user session...");
      
      // Check if localStorage is accessible
      const storageAvailable = canAccessLocalStorage();
      
      if (!storageAvailable) {
        console.warn("[Auth] localStorage is blocked - attempting alternative session recovery");
        
        // Try to get user directly without relying on localStorage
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
        
        // If we can't get the user, assume they're not logged in (don't sign them out)
        console.log("[Auth] No session found (storage blocked) - treating as logged out");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        setHasCheckedSession(true);
        return;
      }
      
      // Standard session check when localStorage is available
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error("[Auth] Session error:", sessionError);
        
        // Don't immediately sign out - try to recover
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
        
        // Only clear session if we're certain there's no valid session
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
      
      // Set the authenticated user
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
      // Don't clear session on error - preserve current state
      setIsLoading(false);
      setHasCheckedSession(true);
    }
  };
  
  useEffect(() => {
    // Only check for existing session once on mount
    checkUser();
    
    // Listen for auth state changes (login, logout, token refresh)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("[Auth] Auth state changed:", event);
      
      // Handle specific auth events
      if (event === 'SIGNED_OUT') {
        console.log("[Auth] User signed out");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        return;
      }
      
      // For SIGNED_IN and TOKEN_REFRESHED, update user state
      // but DON'T set isLoading=true to avoid race conditions
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        console.log(`[Auth] ${event} - updating user state`);
      }
      
      const authUser = session?.user;
      setUser(authUser || null);
      
      if (authUser) {
        const userProfile = await getOrCreateProfile(authUser);
        setProfile(userProfile);
      } else {
        setProfile(null);
      }
      
      // Don't set isLoading here to prevent race conditions with login redirect
    });
    
    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []); // Only run once on mount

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
      // The onAuthStateChange listener will handle the rest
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
    // OAuth redirect will handle the rest
  };

  const signInWithFacebook = async () => {
    const { error } = await authService.signInWithFacebook();
    if (error) {
      console.error("Facebook Sign-In Error:", error.message);
      throw new Error(error.message);
    }
    // OAuth redirect will handle the rest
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
