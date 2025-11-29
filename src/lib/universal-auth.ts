
import { supabase } from "@/integrations/supabase/client";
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
const SESSION_CACHE_TTL = 30000; // 30 seconds

const authChangeCallbacks: Array<(state: AuthState) => void> = [];

function notifyAuthChange() {
  authChangeCallbacks.forEach((callback) => {
    try {
      callback({ ...authState });
    } catch (error) {
      console.error("Auth callback error:", error);
    }
  });
}

function updateAuthState(updates: Partial<AuthState>) {
  authState = { ...authState, ...updates };
  notifyAuthChange();
}

export async function loginWithGoogle(): Promise<{ error: Error | null }> {
  try {
    // CRITICAL: Set loading state immediately to provide instant feedback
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

    // OAuth redirect will happen automatically - don't set loading to false
    // The callback page will handle the session initialization
    return { error: null };
  } catch (error) {
    console.error("Google login error:", error);
    updateAuthState({ loading: false });
    return { error: error as Error };
  }
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<{ error: Error | null }> {
  try {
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

      await fetchProfile();
    }

    return { error: null };
  } catch (error) {
    console.error("Email login error:", error);
    return { error: error as Error };
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string
): Promise<{ error: Error | null }> {
  try {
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
    
    // After sign up, the user is automatically signed in, so we update the auth state
    if (data.session && data.user) {
      sessionCache = { session: data.session, timestamp: Date.now() };
      updateAuthState({
        user: data.user,
        session: data.session,
        loading: false,
      });
      // The profile will be created by a DB trigger and fetched by the callback page
    }

    return { error: null };
  } catch (error) {
    console.error("Email sign up error:", error);
    return { error: error as Error };
  }
}

export async function logout(): Promise<{ error: Error | null }> {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    sessionCache = null;
    updateAuthState({
      user: null,
      profile: null,
      session: null,
      loading: false,
    });

    return { error: null };
  } catch (error) {
    console.error("Logout error:", error);
    return { error: error as Error };
  }
}

export async function getSession(): Promise<Session | null> {
  // OPTIMIZATION: Increase cache TTL to match authService (3 minutes)
  const CACHE_TTL = 180000; // 3 minutes

  if (sessionCache && Date.now() - sessionCache.timestamp < CACHE_TTL) {
    return sessionCache.session;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    sessionCache = { session: data.session, timestamp: Date.now() };
    
    // CRITICAL: Immediately update auth state when we fetch a new session
    // This ensures the state is available for components checking authentication
    if (data.session?.user) {
      updateAuthState({
        user: data.session.user,
        session: data.session,
        loading: false,
      });
      
      // Force a brief delay to ensure state propagation
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return data.session;
  } catch (error) {
    console.error("Get session error:", error);
    // Return cached session on error if available
    return sessionCache?.session ?? null;
  }
}

export function getUser(): User | null {
  return authState.user;
}

export function getProfile(): Profile | null {
  return authState.profile;
}

export async function fetchProfile(): Promise<Profile | null> {
  const user = authState.user;
  if (!user) {
    return null;
  }

  // Return cached profile if available
  if (authState.profile) {
    return authState.profile;
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error) {
      // If profile not found, return null but don't throw
      // This allows the callback page to handle profile creation timing
      if (error.code === 'PGRST116') {
        console.warn("Profile not found yet, will retry");
        return null;
      }
      throw error;
    }

    updateAuthState({ profile: data });
    return data;
  } catch (error) {
    console.error("Fetch profile error:", error);
    return null;
  }
}

export async function refreshProfile(): Promise<void> {
  const user = authState.user;
  if (!user) {
    console.warn("[universal-auth] refreshProfile called without a user.");
    return;
  }

  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error) {
      console.error("[universal-auth] Error fetching profile on refresh:", error);
      // Even if it fails, notify to potentially clear a stale profile
      updateAuthState({ profile: null });
      return;
    }

    console.log("[universal-auth] Profile refreshed, notifying listeners.");
    updateAuthState({ profile });
  } catch (err) {
    console.error("[universal-auth] Unexpected error in refreshProfile:", err);
    updateAuthState({ profile: null });
  }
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

export async function initialize(): Promise<void> {
  try {
    // OPTIMIZATION: Use optimistic loading state
    updateAuthState({ loading: true });

    const session = await getSession();

    if (session?.user) {
      updateAuthState({
        user: session.user,
        session: session,
        loading: false,
      });

      // Fetch profile asynchronously - don't block on it
      fetchProfile().catch(err => {
        console.error("Background profile fetch error:", err);
      });
    } else {
      updateAuthState({
        user: null,
        profile: null,
        session: null,
        loading: false,
      });
    }

    // Set up auth state listener
    supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("Auth state changed:", event);

      sessionCache = session ? { session, timestamp: Date.now() } : null;

      if (session?.user) {
        updateAuthState({
          user: session.user,
          session: session,
          loading: false,
        });

        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          // Fetch profile asynchronously
          fetchProfile().catch(err => {
            console.error("Background profile fetch error:", err);
          });
        }
      } else {
        updateAuthState({
          user: null,
          profile: null,
          session: null,
          loading: false,
        });
      }
    });
  } catch (error) {
    console.error("Auth initialization error:", error);
    updateAuthState({ loading: false });
  }
}

export function getAuthState(): AuthState {
  return { ...authState };
}
