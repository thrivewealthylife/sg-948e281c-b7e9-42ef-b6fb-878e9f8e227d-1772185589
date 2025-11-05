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


export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const checkUser = async () => {
    try {
      setIsLoading(true);
      
      // Get the current session - this will automatically restore from localStorage
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error("Session error:", sessionError);
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        return;
      }
      
      if (!session) {
        console.log("No active session found");
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        return;
      }

      console.log("Session restored successfully for user:", session.user.email);
      
      // Set the authenticated user
      const authUser = session.user;
      setUser(authUser);
      
      if (authUser) {
        const userProfile = await getOrCreateProfile(authUser);
        setProfile(userProfile);
        console.log("Profile loaded:", userProfile?.full_name);
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error("Error checking user:", error);
      setUser(null);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    // Check for existing session on mount
    checkUser();
    
    // Listen for auth state changes (login, logout, token refresh)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("Auth state changed:", event);
      setIsLoading(true);
      
      const authUser = session?.user;
      setUser(authUser || null);
      
      if (authUser) {
        const userProfile = await getOrCreateProfile(authUser);
        setProfile(userProfile);
      } else {
        setProfile(null);
      }
      
      setIsLoading(false);
    });
    
    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await authService.signIn(email, password);
    if (error) throw new Error(error.message);
  };

  const register = async (email: string, password: string, name: string) => {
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
  };

  const logout = async () => {
    await authService.signOut();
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
