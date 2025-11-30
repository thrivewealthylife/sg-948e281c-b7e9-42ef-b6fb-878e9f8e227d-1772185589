import { supabase } from "@/integrations/supabase/client";
import { profileService } from "@/services/profileService";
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

let sessionCache: { session: Session | null; timestamp: number } | null = null;
const SESSION_CACHE_TTL = 180000; // 3 minutes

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
    plan: authState.profile?.plan,
    loading: authState.loading
  });
  notifyAuthChange();
}

/**
 * ENHANCED: Fetch profile with profileService integration + Admin Auto-Upgrade
 * Uses cache-first strategy for instant loading, then validates in background
 * Automatically upgrades admin users to lifetime plan
 */
export async function fetchProfile(userId?: string): Promise<Profile | null> {
  const targetUserId = userId || authState.user?.id;
  
  if (!targetUserId) {
    console.warn("[UAC] Cannot fetch profile without userId");
    return null;
  }

  try {
    console.log("[UAC] 📦 Fetching profile for user:", targetUserId);

    // STEP 1: Try cached profile first (instant)
    const cachedProfile = profileService.getCachedProfile(targetUserId);
    if (cachedProfile) {
      console.log("[UAC] ✅ Using cached profile (instant):", {
        plan: cachedProfile.plan,
        role: cachedProfile.role,
        subscription_type: cachedProfile.subscription_type
      });
      
      // Update state immediately with cached profile
      updateAuthState({ profile: cachedProfile, loading: false });
      
      // Check if admin needs plan upgrade (in background, non-blocking)
      profileService.ensureAdminHasLifetimePlan(targetUserId, cachedProfile.role, cachedProfile.plan)
        .then(upgraded => {
          if (upgraded) {
            console.log("[UAC] 🔄 Admin plan upgraded in background, refreshing...");
            profileService.forceRefreshProfile(targetUserId)
              .then(freshProfile => {
                if (freshProfile) {
                  updateAuthState({ profile: freshProfile });
                }
              });
          }
        })
        .catch(err => console.error("[UAC] Admin upgrade check error:", err));
      
      return cachedProfile;
    }

    // STEP 2: No cache, fetch from database (block until complete)
    console.log("[UAC] 🔍 No cache, fetching from database...");
    const freshProfile = await profileService.getProfile(targetUserId);

    if (freshProfile) {
      console.log("[UAC] ✅ Profile fetched from database:", {
        plan: freshProfile.plan,
        role: freshProfile.role,
        subscription_type: freshProfile.subscription_type
      });

      // Update state immediately
      updateAuthState({ profile: freshProfile, loading: false });

      // STEP 3: Check if admin needs plan upgrade (blocking to ensure correct state)
      const upgraded = await profileService.ensureAdminHasLifetimePlan(
        targetUserId, 
        freshProfile.role, 
        freshProfile.plan
      );

      if (upgraded) {
        console.log("[UAC] 🔄 Admin plan upgraded, fetching updated profile...");
        // Fetch the updated profile after upgrade
        const updatedProfile = await profileService.forceRefreshProfile(targetUserId);
        if (updatedProfile) {
          updateAuthState({ profile: updatedProfile, loading: false });
          return updatedProfile;
        }
      }

      return freshProfile;
    }

    // STEP 4: Profile not found
    console.warn("[UAC] ⚠️ Profile not found for user:", targetUserId);
    updateAuthState({ profile: null, loading: false });
    return null;

  } catch (error) {
    console.error("[UAC] ❌ Fetch profile error:", error);
    updateAuthState({ profile: null, loading: false });
    return null;
  }
}

/**
 * ENHANCED: Force refresh profile bypassing all caches
 * Use this after subscription changes or when profile update is critical
 */
export async function refreshProfile(): Promise<void> {
  const userId = authState.user?.id;
  
  if (!userId) {
    console.warn("[UAC] refreshProfile called without a user");
    return;
  }

  try {
    console.log("[UAC] 🔄 FORCE REFRESH - Clearing caches and fetching fresh profile");
    
    // Clear all profile caches
    profileService.clearCachedProfile(userId);
    
    // Force fresh fetch from database
    const freshProfile = await profileService.forceRefreshProfile(userId);

    if (freshProfile) {
      console.log("[UAC] ✅ Profile force-refreshed successfully:", {
        plan: freshProfile.plan,
        role: freshProfile.role,
        subscription_type: freshProfile.subscription_type
      });
      updateAuthState({ profile: freshProfile });
    } else {
      console.error("[UAC] ❌ Force refresh failed - profile not found");
      updateAuthState({ profile: null });
    }
  } catch (error) {
    console.error("[UAC] ❌ Unexpected error in refreshProfile:", error);
    updateAuthState({ profile: null });
  }
}

/**
 * ENHANCED: Login with Google OAuth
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
 * ENHANCED: Login with email/password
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
      sessionCache = { session: data.session, timestamp: Date.now() };
      updateAuthState({
        user: data.user,
        session: data.session,
        loading: false,
      });

      // Fetch profile (with cache integration)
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
 * ENHANCED: Sign up with email/password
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
      sessionCache = { session: data.session, timestamp: Date.now() };
      updateAuthState({
        user: data.user,
        session: data.session,
        loading: false,
      });
      
      // Profile will be created by DB trigger, fetch it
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
 * ENHANCED: Logout with complete cache cleanup
 */
export async function logout(): Promise<{ error: Error | null }> {
  try {
    console.log("[UAC] 🚪 Logging out - clearing all caches");

    // Clear Supabase session
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    // Clear all profile caches
    profileService.clearCache();

    // Clear session cache
    sessionCache = null;

    // Reset auth state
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
 * Get current session with caching
 */
export async function getSession(): Promise<Session | null> {
  if (sessionCache && Date.now() - sessionCache.timestamp < SESSION_CACHE_TTL) {
    return sessionCache.session;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    sessionCache = { session: data.session, timestamp: Date.now() };
    
    if (data.session?.user) {
      updateAuthState({
        user: data.session.user,
        session: data.session,
        loading: false,
      });
      
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return data.session;
  } catch (error) {
    console.error("[UAC] Get session error:", error);
    return sessionCache?.session ?? null;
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
 * ENHANCED: Initialize UAC with profile cache integration
 * CRITICAL: Profile must load completely before initialization completes
 */
export async function initialize(): Promise<void> {
  try {
    console.log("[UAC] 🚀 Initializing Universal Auth Context...");
    updateAuthState({ loading: true });

    const session = await getSession();

    if (session?.user) {
      console.log("[UAC] ✅ Session found, loading user and profile");
      
      updateAuthState({
        user: session.user,
        session: session,
        loading: true, // Keep loading true until profile loads
      });

      // CRITICAL: Wait for profile to load completely before finishing initialization
      await fetchProfile(session.user.id);
      
      // Profile is now loaded (or confirmed to not exist)
      // fetchProfile already updated loading: false
      console.log("[UAC] ✅ Initialization complete with profile loaded");
    } else {
      console.log("[UAC] ℹ️ No session found");
      updateAuthState({
        user: null,
        profile: null,
        session: null,
        loading: false,
      });
    }

    // Set up auth state change listener
    supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("[UAC] 🔔 Auth state changed:", event);

      sessionCache = session ? { session, timestamp: Date.now() } : null;

      if (session?.user) {
        updateAuthState({
          user: session.user,
          session: session,
          loading: false,
        });

        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          // Fetch profile with cache integration
          await fetchProfile(session.user.id);
        }
      } else {
        // Clear caches on sign out
        profileService.clearCache();
        
        updateAuthState({
          user: null,
          profile: null,
          session: null,
          loading: false,
        });
      }
    });

    console.log("[UAC] ✅ Initialization complete");
  } catch (error) {
    console.error("[UAC] ❌ Auth initialization error:", error);
    updateAuthState({ loading: false });
  }
}

export function getAuthState(): AuthState {
  return { ...authState };
}
