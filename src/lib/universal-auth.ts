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
 * 🚀 OPTIMIZED: Fetch profile with timeout protection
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

    // 🚀 SUPER ADMIN NOTE: Super admins still fetch their real profile from database
    // The super admin bypass only applies to permission checks, not profile data
    if (userEmail && isSuperAdmin(userEmail)) {
      console.log("[UAC] 🚀 SUPER ADMIN DETECTED - Fetching real profile with admin privileges");
    }

    // 🚀 REDUCED TIMEOUT: 8 seconds max (was 15)
    const PROFILE_FETCH_TIMEOUT = 8000;
    
    const fetchPromise = profileService.getProfile(targetUserId);
    const timeoutPromise = new Promise<null>((_, reject) => 
      setTimeout(() => reject(new Error("Profile fetch timeout")), PROFILE_FETCH_TIMEOUT)
    );

    const profile = await Promise.race([fetchPromise, timeoutPromise]);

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

    // Profile not found - create it if we have email
    if (userEmail) {
      console.log("[UAC] 📝 Profile not found, creating from email...");
      
      // For super admins, create with admin privileges
      const newProfile = await profileService.createProfile(
        targetUserId,
        userEmail,
        authState.user?.user_metadata?.full_name || (isSuperAdmin(userEmail) ? "Super Admin" : undefined)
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
    if (error instanceof Error && error.message === "Profile fetch timeout") {
      console.error("[UAC] ⏱️ Profile fetch timed out after 8 seconds");
      
      // 🚀 CRITICAL FIX: Create a minimal fallback profile so TTS can work
      // This allows voice features to function even if database is slow
      const fallbackProfile = {
        id: targetUserId,
        email: userEmail || "",
        full_name: authState.user?.user_metadata?.full_name || "User",
        role: "user",
        plan: "free",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        avatar_url: null,
        metadata: null,
        tts_preferences: null
      } as unknown as Profile;
      
      console.warn("[UAC] 🔄 Using fallback profile for authentication");
      updateAuthState({ profile: fallbackProfile, loading: false });
      return fallbackProfile;
    } else {
      console.error("[UAC] ❌ Fetch profile error:", error);
      updateAuthState({ profile: null, loading: false });
    }
    return null;
  }
}

/**
 * 🚀 OPTIMIZED: Force refresh with better performance
 */
export async function refreshProfile(): Promise<void> {
  const userId = authState.user?.id;
  
  if (!userId) {
    console.warn("[UAC] refreshProfile called without a user");
    return;
  }

  // Check if there's an active session before proceeding
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    console.warn("[UAC] Cannot refresh profile - no active session");
    updateAuthState({ profile: null, loading: false });
    return;
  }

  try {
    console.log("[UAC] 🔄 Refreshing profile...");
    
    // 🚀 TIMEOUT PROTECTION
    const REFRESH_TIMEOUT = 8000; // 8 seconds max
    
    const refreshPromise = profileService.forceRefreshProfile(userId);
    const timeoutPromise = new Promise<null>((_, reject) => 
      setTimeout(() => reject(new Error("Refresh timeout")), REFRESH_TIMEOUT)
    );

    const freshProfile = await Promise.race([refreshPromise, timeoutPromise]);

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
    if (error instanceof Error && error.message === "Refresh timeout") {
      console.error("[UAC] ⏱️ Profile refresh timed out after 8 seconds");
    } else {
      console.error("[UAC] ❌ Unexpected error in refreshProfile:", error);
    }
    // Don't clear profile on timeout - keep existing data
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

    // Check if there's an active session before attempting to sign out
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      // Only call signOut if there's an active session
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } else {
      console.log("[UAC] ℹ️ No active session to sign out from");
    }

    // Clear local state regardless of whether there was a session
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
    
    // Even if logout fails, clear local state to ensure user is logged out locally
    profileService.clearCache();
    updateAuthState({
      user: null,
      profile: null,
      session: null,
      loading: false,
    });
    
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
  if (initializePromise) {
    return initializePromise;
  }

  initializePromise = (async () => {
    try {
      console.log("[UAC] 🚀 Initializing auth state...");
      updateAuthState({ loading: true });

      // Setup listener first to catch all events
      if (!authStateChangeListener) {
        authStateChangeListener = supabase.auth.onAuthStateChange(async (event, session) => {
          console.log("[UAC] 🔔 Auth state changed:", event, { hasSession: !!session });

          if (session?.user) {
            updateAuthState({
              user: session.user,
              session: session,
              loading: !authState.profile || authState.profile.id !== session.user.id,
            });
            
            // Fetch profile for these events
            if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED" || event === "INITIAL_SESSION") {
              await fetchProfile(session.user.id);
            }
          } else if (event === "SIGNED_OUT") {
            // Only clear on explicit sign out
            profileService.clearCache();
            updateAuthState({ user: null, profile: null, session: null, loading: false });
          }
        });
      }

      // CRITICAL: Get current session with retries for OAuth callback
      let session = null;
      let attempts = 0;
      const maxAttempts = 3;

      while (!session && attempts < maxAttempts) {
        attempts++;
        console.log(`[UAC] Attempting to get session (attempt ${attempts}/${maxAttempts})...`);
        
        const { data: { session: currentSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error(`[UAC] ❌ Error getting session (attempt ${attempts}):`, error);
          if (attempts < maxAttempts) {
            // Wait before retrying
            await new Promise(resolve => setTimeout(resolve, 1000));
            continue;
          }
        }

        session = currentSession;
        break;
      }

      if (session?.user) {
        console.log("[UAC] ✅ Session restored:", { email: session.user.email });
        updateAuthState({ user: session.user, session: session, loading: true });
        await fetchProfile(session.user.id);
      } else {
        console.log("[UAC] ℹ️ No active session on initial load.");
        updateAuthState({ user: null, profile: null, session: null, loading: false });
      }
      
      console.log("[UAC] ✅ Initialization complete.");
    } catch (error) {
      console.error("[UAC] ❌ Auth initialization failed:", error);
      updateAuthState({ user: null, profile: null, session: null, loading: false });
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

    // 🚀 SUPER ADMIN NOTE: Super admins use their real profile from database
    // Super admin privileges apply to permission checks only
    if (isUserSuperAdmin(user)) {
      console.log("🚀 SUPER ADMIN DETECTED - Using real profile with admin privileges:", user.email);
    }

    // Fetch profile from database for all users (including super admins)
    const profile = await profileService.getProfile(user.id);
    return profile ? { ...user, profile } : user;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}
