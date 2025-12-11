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
import { withTimeout } from "./performance";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
}

// 🚀 OPTIMIZATION: Persistent storage keys
const STORAGE_KEYS = {
  AUTH_STATE: 'twl_auth_state',
  LAST_SYNC: 'twl_auth_last_sync'
};

let authState: AuthState = {
  user: null,
  profile: null,
  session: null,
  loading: true,
};

// 🚀 OPTIMIZATION: Extended memory cache for faster subsequent loads
let authStateCache: AuthState | null = null;
let lastCacheTime = 0;
const CACHE_DURATION = 60000; // 60 seconds cache (increased from 30s)

const authChangeCallbacks: Array<(state: AuthState) => void> = [];

// 🚀 NEW: Load cached auth state from localStorage on startup
function loadCachedAuthState(): AuthState | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const cached = localStorage.getItem(STORAGE_KEYS.AUTH_STATE);
    const lastSync = localStorage.getItem(STORAGE_KEYS.LAST_SYNC);
    
    if (!cached || !lastSync) return null;
    
    const syncTime = parseInt(lastSync, 10);
    const now = Date.now();
    
    // Use cache if less than 5 minutes old
    if (now - syncTime < 300000) {
      const parsed = JSON.parse(cached) as AuthState;
      console.log("[UAC] ⚡ Restored auth state from localStorage:", {
        hasUser: !!parsed.user,
        hasProfile: !!parsed.profile,
        age: Math.round((now - syncTime) / 1000) + 's'
      });
      return parsed;
    }
  } catch (error) {
    console.warn("[UAC] Failed to load cached auth state:", error);
  }
  
  return null;
}

// 🚀 NEW: Save auth state to localStorage for instant restoration
function saveCachedAuthState(state: AuthState) {
  if (typeof window === 'undefined') return;
  
  try {
    // Only cache authenticated states
    if (state.user && state.profile) {
      localStorage.setItem(STORAGE_KEYS.AUTH_STATE, JSON.stringify(state));
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC, Date.now().toString());
      console.log("[UAC] 💾 Saved auth state to localStorage");
    }
  } catch (error) {
    console.warn("[UAC] Failed to save cached auth state:", error);
  }
}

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
  
  // Save to localStorage for future quick loads
  saveCachedAuthState(authState);
  
  notifyAuthChange();
}

/**
 * 🚀 OPTIMIZED: Fetch profile with aggressive timeout and fallback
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

    if (userEmail && isSuperAdmin(userEmail)) {
      console.log("[UAC] 🚀 SUPER ADMIN DETECTED - Fetching real profile with admin privileges");
    }

    // 🚀 REDUCED TIMEOUT: 5 seconds max (was 8) for faster failure
    const PROFILE_FETCH_TIMEOUT = 5000;
    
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
      console.error("[UAC] ⏱️ Profile fetch timed out after 5 seconds");
      
      // 🚀 CRITICAL: Create minimal fallback profile for functionality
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
 * 🚀 OPTIMIZED: Force refresh with cache update
 */
export async function refreshProfile(): Promise<void> {
  if (!authState.user?.id) {
    console.log("[UAC] No user to refresh profile for");
    return;
  }

  try {
    console.log("[UAC] 🔄 Refreshing profile...");
    const freshProfile = await profileService.getProfile(authState.user.id);
    authState.profile = freshProfile;
    
    // Update both memory and localStorage cache
    authStateCache = { ...authState };
    lastCacheTime = Date.now();
    saveCachedAuthState(authState);
    
    notifyAuthChange();
    console.log("[UAC] Profile refreshed successfully");
  } catch (error) {
    console.error("[UAC] Failed to refresh profile:", error);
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
 * 🚀 OPTIMIZED: Initialize with instant cache restoration and background sync
 */
let initializePromise: Promise<void> | null = null;
let authStateChangeListener: { data: { subscription: any } } | null = null;

export async function initialize(): Promise<void> {
  if (initializePromise) {
    console.log("[Universal Auth] Already initializing, waiting...");
    return initializePromise;
  }

  initializePromise = (async () => {
    try {
      console.log("[Universal Auth] 🚀 Starting OPTIMIZED initialization...");
      
      // 🚀 STEP 1: Instantly restore cached state (synchronous)
      const cachedState = loadCachedAuthState();
      if (cachedState) {
        console.log("[Universal Auth] ⚡ INSTANT: Using cached state");
        authState = cachedState;
        authStateCache = cachedState;
        lastCacheTime = Date.now();
        notifyAuthChange(); // Immediately notify with cached data
        
        // Continue to verify/refresh in background
        console.log("[Universal Auth] 🔄 Verifying cached state in background...");
      } else {
        updateAuthState({ loading: true });
      }

      // 🚀 STEP 2: Verify/refresh session with aggressive timeout (3s)
      const sessionPromise = supabase.auth.getSession();
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Session fetch timeout")), 3000)
      );

      const { data: { session }, error } = await Promise.race([
        sessionPromise,
        timeoutPromise
      ]) as { data: { session: Session | null }, error: any };

      if (error) {
        console.error("[Universal Auth] Session fetch error:", error);
        // If we have cached state, keep using it
        if (cachedState) {
          console.log("[Universal Auth] ⚡ Keeping cached state due to session error");
          updateAuthState({ loading: false });
          return;
        }
        updateAuthState({ session: null, user: null, profile: null, loading: false });
        return;
      }

      const updates: Partial<AuthState> = {
        session: session,
        user: session?.user || null
      };

      if (session?.user) {
        console.log("[Universal Auth] ✅ Session verified");
        
        // 🚀 STEP 3: Fetch profile with timeout (only if different from cache)
        if (!cachedState || cachedState.user?.id !== session.user.id) {
          console.log("[Universal Auth] 📦 Fetching fresh profile...");
          try {
            const profilePromise = profileService.getProfile(session.user.id);
            const profileTimeoutPromise = new Promise((_, reject) => 
              setTimeout(() => reject(new Error("Profile fetch timeout")), 2000)
            );

            updates.profile = await Promise.race([
              profilePromise,
              profileTimeoutPromise
            ]) as Profile | null;

            console.log("[Universal Auth] ✅ Fresh profile loaded");
          } catch (profileError) {
            console.error("[Universal Auth] Profile fetch failed:", profileError);
            // Use cached profile if available
            if (cachedState?.profile) {
              console.log("[Universal Auth] ⚡ Using cached profile");
              updates.profile = cachedState.profile;
            } else {
              updates.profile = null;
            }
          }
        } else {
          console.log("[Universal Auth] ⚡ Using cached profile (same user)");
          updates.profile = cachedState.profile;
        }
      } else {
        console.log("[Universal Auth] No session found");
        updates.profile = null;
        // Clear localStorage cache when logged out
        if (typeof window !== 'undefined') {
          localStorage.removeItem(STORAGE_KEYS.AUTH_STATE);
          localStorage.removeItem(STORAGE_KEYS.LAST_SYNC);
        }
      }

      updateAuthState({ ...updates, loading: false });

      // Update memory cache
      authStateCache = { ...authState };
      lastCacheTime = Date.now();

      console.log("[Universal Auth] ✅ Initialization complete");
    } catch (error) {
      console.error("[Universal Auth] Initialization error:", error);
      // Keep cached state if available
      if (authStateCache) {
        console.log("[Universal Auth] ⚡ Keeping cached state due to init error");
        authState = authStateCache;
        updateAuthState({ loading: false });
      } else {
        updateAuthState({ session: null, user: null, profile: null, loading: false });
      }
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

    if (isUserSuperAdmin(user)) {
      console.log("🚀 SUPER ADMIN DETECTED - Using real profile with admin privileges:", user.email);
    }

    const profile = await profileService.getProfile(user.id);
    return profile ? { ...user, profile } : user;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}
