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
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error("Google login error:", error);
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
  if (sessionCache && Date.now() - sessionCache.timestamp < SESSION_CACHE_TTL) {
    return sessionCache.session;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    sessionCache = { session: data.session, timestamp: Date.now() };
    return data.session;
  } catch (error) {
    console.error("Get session error:", error);
    return null;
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

  if (authState.profile) {
    return authState.profile;
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error) throw error;

    updateAuthState({ profile: data });
    return data;
  } catch (error) {
    console.error("Fetch profile error:", error);
    return null;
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
    const session = await getSession();

    if (session?.user) {
      updateAuthState({
        user: session.user,
        session: session,
        loading: false,
      });

      await fetchProfile();
    } else {
      updateAuthState({
        user: null,
        profile: null,
        session: null,
        loading: false,
      });
    }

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
          await fetchProfile();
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
