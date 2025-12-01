import { supabase } from "@/integrations/supabase/client";
import { profileService } from "@/services/profileService";
import { 
  isSuperAdmin, 
  isUserSuperAdmin, 
  getSuperAdminProfile,
  superAdminBypass 
} from "@/lib/super-admin";
import type { User, Session } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
}

let authState: AuthState = {
  user: null,
  profile: null,
  session: null,
  loading: true,
};

const authChangeCallbacks: Array<(state: AuthState) => void> = [];

function notifyAuthChange() {
  authChangeCallbacks.forEach((callback) => {
    try {
      callback({ ...authState });
    } catch (error) {
      console.error("[UAC] Auth callback error:", error);
    }
  });
}

function updateAuthState(updates: Partial<AuthState>) {
  authState = { ...authState, ...updates };
  console.log("[UAC] State updated:", {
    hasUser: !!authState.user,
    hasProfile: !!authState.profile,
    email: authState.user?.email,
    role: authState.profile?.role,
    plan: authState.profile?.plan,
    loading: authState.loading
  });
  notifyAuthChange();
}

/**
 * SIMPLIFIED: Fetch profile (email-based lookup with UUID fallback)
 */
export async function fetchProfile(userId?: string): Promise<Profile | null> {
  const targetUserId = userId || authState.user?.id;
  const userEmail = authState.user?.email;
  
  if (!targetUserId) {
    console.warn("[UAC] Cannot fetch profile without userId");
    return null;
  }

  try {
    console.log("[UAC] 📦 Fetching profile for:", { 
      userId: targetUserId, 
      email: userEmail,
      isSuperAdmin: userEmail ? isSuperAdmin(userEmail) : false 
    });

    // 🚀 SUPER ADMIN FAST PATH: Bypass database for super admins
    if (userEmail && isSuperAdmin(userEmail)) {
      console.log("[UAC] 🚀 SUPER ADMIN DETECTED - Using override profile");
      const superAdminProfile = getSuperAdminProfile(userEmail);
      updateAuthState({ profile: superAdminProfile as any, loading: false });
      return superAdminProfile as any;
    }

    // Try standard UUID lookup first
    const profile = await profileService.getProfile(targetUserId);

    if (profile) {
      console.log("[UAC] ✅ Profile loaded:", {
        email: profile.email,
        role: profile.role,
        plan: profile.plan,
        isAdmin: isUserSuperAdmin({ email: profile.email })
      });
      
      updateAuthState({ profile, loading: false });
      return profile;
    }

    // Profile not found - try to create it if we have email
    if (userEmail) {
      console.log("[UAC] 📝 Profile not found, creating from email...");
      const newProfile = await profileService.createProfile(
        targetUserId,
        userEmail,
        authState.user?.user_metadata?.full_name
      );
      
      if (newProfile) {
        console.log("[UAC] ✅ Profile created successfully");
        updateAuthState({ profile: newProfile, loading: false });
        return newProfile;
      }
    }

    console.warn("[UAC] ⚠️ Profile not found and cannot create");
    updateAuthState({ profile: null, loading: false });
    return null;

  } catch (error) {
    console.error("[UAC] ❌ Fetch profile error:", error);
    updateAuthState({ profile: null, loading: false });
    return null;
  }
}

/**
 * SIMPLIFIED: Force refresh profile
 */
export async function refreshProfile(): Promise<void> {
  const userId = authState.user?.id;
  
  if (!userId) {
    console.warn("[UAC] refreshProfile called without a user");
    return;
  }

  try {
    console.log("[UAC] 🔄 Refreshing profile...");
    
    const freshProfile = await profileService.forceRefreshProfile(userId);

    if (freshProfile) {
      console.log("[UAC] ✅ Profile refreshed:", {
        role: freshProfile.role,
        plan: freshProfile.plan
      });
      updateAuthState({ profile: freshProfile });
    } else {
      console.error("[UAC] ❌ Refresh failed - profile not found");
      updateAuthState({ profile: null });
    }
  } catch (error) {
    console.error("[UAC] ❌ Unexpected error in refreshProfile:", error);
    updateAuthState({ profile: null });
  }
}

/**
 * Login with Google OAuth
 */
export async function loginWithGoogle(): Promise<{ error: Error | null }> {
  try {
    updateAuthState({ loading: true });

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      updateAuthState({ loading: false });
      throw error;
    }

    return { error: null };
  } catch (error) {
    console.error("[UAC] Google login error:", error);
    updateAuthState({ loading: false });
    return { error: error as Error };
  }
}

/**
 * Login with email/password
 */
export async function loginWithEmail(
  email: string,
  password: string
): Promise<{ error: Error | null }> {
  try {
    updateAuthState({ loading: true });

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    if (data.session && data.user) {
      updateAuthState({
        user: data.user,
        session: data.session,
        loading: true, // Keep loading until profile loads
      });

      await fetchProfile(data.user.id);
    }

    return { error: null };
  } catch (error) {
    console.error("[UAC] Email login error:", error);
    updateAuthState({ loading: false });
    return { error: error as Error };
  }
}

/**
 * Sign up with email/password
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string
): Promise<{ error: Error | null }> {
  try {
    updateAuthState({ loading: true });

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) throw error;
    
    if (data.session && data.user) {
      updateAuthState({
        user: data.user,
        session: data.session,
        loading: true,
      });
      
      await fetchProfile(data.user.id);
    }

    return { error: null };
  } catch (error) {
    console.error("[UAC] Email sign up error:", error);
    updateAuthState({ loading: false });
    return { error: error as Error };
  }
}

/**
 * Logout
 */
export async function logout(): Promise<{ error: Error | null }> {
  try {
    console.log("[UAC] 🚪 Logging out...");

    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    profileService.clearCache();

    updateAuthState({
      user: null,
      profile: null,
      session: null,
      loading: false,
    });

    console.log("[UAC] ✅ Logout complete");
    return { error: null };
  } catch (error) {
    console.error("[UAC] Logout error:", error);
    return { error: error as Error };
  }
}

/**
 * Get current session - IMPROVED with better error handling
 */
export async function getSession(): Promise<Session | null> {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.error("[UAC] Error getting session:", error);
      return null;
    }

    return data.session;
  } catch (error) {
    console.error("[UAC] Get session error:", error);
    return null;
  }
}

export function getUser(): User | null {
  return authState.user;
}

export function getProfile(): Profile | null {
  return authState.profile;
}

export function onAuthChange(callback: (state: AuthState) => void): () => void {
  authChangeCallbacks.push(callback);
  callback({ ...authState });

  return () => {
    const index = authChangeCallbacks.indexOf(callback);
    if (index > -1) {
      authChangeCallbacks.splice(index, 1);
    }
  };
}

export function isAuthenticated(): boolean {
  return !!authState.user && !!authState.session;
}

/**
 * IMPROVED: Initialize UAC with better session restoration
 */
let initializePromise: Promise<void> | null = null;
let authStateChangeListener: { data: { subscription: any } } | null = null;

export async function initialize(): Promise<void> {
  // Prevent multiple simultaneous initializations
  if (initializePromise) {
    console.log("[UAC] Initialization already in progress, waiting...");
    return initializePromise;
  }

  initializePromise = (async () => {
    try {
      console.log("[UAC] 🚀 Initializing...");
      updateAuthState({ loading: true });

      // Set up auth state change listener FIRST to catch any auth events
      if (!authStateChangeListener) {
        authStateChangeListener = supabase.auth.onAuthStateChange(async (event, session) => {
          console.log("[UAC] 🔔 Auth state changed:", event, { hasSession: !!session });

          if (event === "SIGNED_OUT") {
            console.log("[UAC] User signed out");
            profileService.clearCache();
            updateAuthState({
              user: null,
              profile: null,
              session: null,
              loading: false,
            });
            return;
          }

          if (session?.user) {
            console.log("[UAC] Session available:", { email: session.user.email });
            
            // Update auth state with session info
            updateAuthState({
              user: session.user,
              session: session,
              loading: true, // Keep loading while we fetch profile
            });

            // Fetch profile for token refresh and sign in events
            if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
              await fetchProfile(session.user.id);
            }
          } else if (event !== "SIGNED_OUT") {
            // No session but not a sign out event - clear state but don't log out
            console.log("[UAC] No session in auth state change");
            updateAuthState({
              user: null,
              profile: null,
              session: null,
              loading: false,
            });
          }
        });
      }

      // Get the current session
      const session = await getSession();

      if (session?.user) {
        console.log("[UAC] ✅ Session restored from storage:", { email: session.user.email });
        
        // Update state with restored session
        updateAuthState({
          user: session.user,
          session: session,
          loading: true, // Keep loading while we fetch profile
        });

        // Fetch the user's profile
        await fetchProfile(session.user.id);
        
        console.log("[UAC] ✅ Initialization complete with session");
      } else {
        console.log("[UAC] ℹ️ No session found - user not logged in");
        updateAuthState({
          user: null,
          profile: null,
          session: null,
          loading: false,
        });
      }
    } catch (error) {
      console.error("[UAC] ❌ Auth initialization error:", error);
      updateAuthState({ 
        user: null,
        profile: null,
        session: null,
        loading: false 
      });
    } finally {
      initializePromise = null;
    }
  })();

  return initializePromise;
}

export function getAuthState(): AuthState {
  return { ...authState };
}

async function getCurrentUser() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) throw error;
    if (!user) return null;

    // 🚀 SUPER ADMIN BYPASS: Check before any database queries
    if (isUserSuperAdmin(user)) {
      console.log("🚀 SUPER ADMIN DETECTED - Bypassing all checks:", user.email);
      const superAdminProfile = getSuperAdminProfile(user.email!);
      return {
        ...user,
        profile: superAdminProfile
      };
    }

    // Normal users: fetch profile from database
    const profile = await profileService.getProfile(user.id);
    return profile ? { ...user, profile } : user;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}
