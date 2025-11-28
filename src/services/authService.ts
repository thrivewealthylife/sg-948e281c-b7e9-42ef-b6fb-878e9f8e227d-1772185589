import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000;

export interface AuthError {
  message: string;
  code?: string;
}

export interface OAuthClient {
  client_id: string;
  name: string;
  description: string;
  redirect_uris: string[];
  icon_url?: string;
  website_url?: string;
}

export interface OAuthToken {
  token: string;
  client_id: string;
  scope: string;
  expires_at: string;
  created_at: string | null;
}

// Simple helper for redirect base URL
const getURL = () => {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/`;
  }

  const url =
    process?.env?.NEXT_PUBLIC_SITE_URL ??
    process?.env?.NEXT_PUBLIC_VERCEL_URL ??
    process?.env?.VERCEL_URL ??
    "http://localhost:3000";

  if (!url.startsWith("http")) {
    return `https://${url}`;
  }

  return url.endsWith("/") ? url : `${url}/`;
};

export const authService = {
  // CRITICAL FIX: Increase cache TTL to 3 minutes (from 30 seconds)
  // This reduces excessive session validation requests
  sessionCache: {
    data: null as Session | null,
    timestamp: 0,
    ttl: 180000, // 3 minutes (increased from 30 seconds)
  },

  async getCurrentUser(): Promise<User | null> {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.error("[Auth] getCurrentUser error:", error);
      return null;
    }
    return data.user ?? null;
  },

  async getCurrentSession(): Promise<Session | null> {
    try {
      const now = Date.now();

      // 1) If we have a cached session and it's still within TTL, always return it
      if (
        this.sessionCache.data &&
        now - this.sessionCache.timestamp < this.sessionCache.ttl
      ) {
        return this.sessionCache.data;
      }

      // 2) Try to fetch a fresh session, but with a short timeout
      const sessionPromise = supabase.auth.getSession();
      const timeoutPromise = new Promise<{ data: { session: null }; error: null }>((resolve) =>
        setTimeout(() => {
          console.warn("[authService] Session check timed out after 2 seconds");
          resolve({ data: { session: null }, error: null });
        }, 2000)
      );

      const { data, error } = await Promise.race([sessionPromise, timeoutPromise]);

      // 3) If Supabase returned an error, log it but DO NOT immediately log the user out.
      if (error) {
        console.error("[authService] getCurrentSession error:", error);

        // If we have a previously valid session, keep using it
        if (this.sessionCache.data) {
          console.warn("[authService] Using last known session after error");
          return this.sessionCache.data;
        }

        return null;
      }

      // 4) If we got a real session, update cache
      if (data.session) {
        this.sessionCache.data = data.session;
        this.sessionCache.timestamp = now;
        return data.session;
      }

      // 5) No session was returned. Before we drop to null, see if we had a previous one.
      if (this.sessionCache.data) {
        console.warn("[authService] No session from Supabase, but using last known session");
        return this.sessionCache.data;
      }

      // Truly no session at all
      return null;
    } catch (error) {
      console.error("[authService] getCurrentSession exception:", error);

      // On unexpected exceptions, also keep the last known session if we have one
      if (this.sessionCache.data) {
        console.warn("[authService] Using last known session after exception");
        return this.sessionCache.data;
      }

      return null;
    }
  },

  async getCurrentSessionWithRetry(retries = 0): Promise<Session | null> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        if (retries < MAX_RETRIES) {
          const delay = INITIAL_RETRY_DELAY * Math.pow(2, retries);
          await new Promise(resolve => setTimeout(resolve, delay));
          return this.getCurrentSessionWithRetry(retries + 1);
        }
        throw error;
      }
      
      return session;
    } catch (error) {
      console.error("Session retrieval failed after retries:", error);
      return null;
    }
  },

  async validateAndRefreshSession(): Promise<Session | null> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error || !session) {
        return null;
      }

      const expiresAt = session.expires_at;
      if (!expiresAt) return session;

      const expiresAtMs = expiresAt * 1000;
      const now = Date.now();
      const timeUntilExpiry = expiresAtMs - now;
      const REFRESH_THRESHOLD = 5 * 60 * 1000;

      if (timeUntilExpiry < REFRESH_THRESHOLD) {
        const { data: { session: refreshedSession }, error: refreshError } = 
          await supabase.auth.refreshSession();
        
        if (refreshError || !refreshedSession) {
          console.error("Session refresh failed:", refreshError);
          return null;
        }
        
        return refreshedSession;
      }

      return session;
    } catch (error) {
      console.error("Session validation error:", error);
      return null;
    }
  },

  async signUp(
    email: string,
    password: string,
    metadata?: { [key: string]: any }
  ): Promise<{ user: User | null; error: AuthError | null }> {
    try {
      const redirectUrl = `${getURL()}auth/callback`;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: metadata,
        },
      });

      if (error) {
        console.error("[Auth] signUp error:", error);
        let friendly: AuthError = {
          message: error.message,
          code: error.status?.toString(),
        };

        if (error.message.includes("User already registered")) {
          friendly = {
            message: "This email is already registered. Please sign in instead.",
            code: "email_already_exists",
          };
        }

        return { user: null, error: friendly };
      }

      if (data.user && !data.session) {
        return {
          user: data.user,
          error: {
            message: "Please check your email to confirm your account before signing in.",
            code: "email_confirmation_required",
          },
        };
      }

      return { user: data.user, error: null };
    } catch (e: any) {
      console.error("[Auth] unexpected signUp error:", e);
      return {
        user: null,
        error: {
          message: e?.message ?? "An unexpected error occurred during sign up. Please try again.",
        },
      };
    }
  },

  async signIn(
    email: string,
    password: string
  ): Promise<{ user: User | null; error: AuthError | null }> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error("[Auth] signIn error:", error);
        let friendly: AuthError = {
          message: error.message,
          code: error.status?.toString(),
        };

        if (error.message.toLowerCase().includes("invalid login credentials")) {
          friendly = {
            message: "Invalid email or password. Please check your credentials and try again.",
            code: "invalid_credentials",
          };
        }

        if (error.message.toLowerCase().includes("email not confirmed")) {
          friendly = {
            message: "Please confirm your email address before signing in.",
            code: "email_not_confirmed",
          };
        }

        return { user: null, error: friendly };
      }

      if (!data.session) {
        return {
          user: null,
          error: {
            message: "Authentication succeeded but session creation failed. Please try again.",
            code: "session_creation_failed",
          },
        };
      }

      return { user: data.user, error: null };
    } catch (e: any) {
      console.error("[Auth] unexpected signIn error:", e);
      return {
        user: null,
        error: {
          message: e?.message ?? "An unexpected error occurred during sign in. Please try again.",
        },
      };
    }
  },

  // Clear session cache on sign out
  async signOut() {
    this.sessionCache.data = null;
    this.sessionCache.timestamp = 0;
    return supabase.auth.signOut();
  },

  // OPTIMIZED: Instant sign out with no-wait option
  async signOutFast() {
    // Clear cache immediately
    this.sessionCache.data = null;
    this.sessionCache.timestamp = 0;
    
    // Fire and forget - don't wait for Supabase response
    supabase.auth.signOut().catch(err => {
      console.error("[Auth] Background signOut error (non-blocking):", err);
    });
  },

  async resetPassword(email: string): Promise<{ error: AuthError | null }> {
    try {
      // CRITICAL: Use /auth/callback as redirect URL (must match Supabase Auth settings)
      const redirectUrl = `${getURL()}auth/callback`;
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });

      if (error) {
        console.error("[Auth] resetPassword error:", error);
        return { error: { message: error.message } };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Auth] unexpected resetPassword error:", e);
      return {
        error: {
          message:
            e?.message ?? "An unexpected error occurred while requesting a password reset.",
        },
      };
    }
  },

  // Use getCurrentSession inside the auth state callback to avoid touching payload.session
  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    const { data } = supabase.auth.onAuthStateChange(async (event) => {
      try {
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          const { data: sessionData } = await supabase.auth.getSession();
          callback(event, sessionData.session ?? null);
        } else if (event === "SIGNED_OUT") {
          callback(event, null);
        } else {
          callback(event, null);
        }
      } catch (error) {
        console.error("[Auth] onAuthStateChange getSession error:", error);
        callback(event, null);
      }
    });
    return data.subscription;
  },

  async signInWithGoogle(): Promise<{ error: AuthError | null }> {
    try {
      const redirectUrl = `${getURL()}auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) {
        console.error("[Auth] signInWithGoogle error:", error);
        return { error: { message: error.message } };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Auth] unexpected signInWithGoogle error:", e);
      return {
        error: {
          message:
            e?.message ?? "An unexpected error occurred during Google sign in. Please try again.",
        },
      };
    }
  },

  async signInWithFacebook(): Promise<{ error: AuthError | null }> {
    try {
      const redirectUrl = `${getURL()}auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "facebook",
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) {
        console.error("[Auth] signInWithFacebook error:", error);
        return { error: { message: error.message } };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Auth] unexpected signInWithFacebook error:", e);
      return {
        error: {
          message:
            e?.message ??
            "An unexpected error occurred during Facebook sign in. Please try again.",
        },
      };
    }
  },

  // OAuth Client Management Methods
  async getAuthorizedClients(userId: string): Promise<OAuthClient[]> {
    try {
      const { data, error } = await supabase
        .from("oauth_access_tokens")
        .select(`
          client_id,
          oauth_clients!inner (
            client_id,
            name,
            description,
            redirect_uris,
            icon_url,
            website_url
          )
        `)
        .eq("user_id", userId)
        .eq("revoked", false);

      if (error) {
        console.error("[Auth] getAuthorizedClients error:", error);
        return [];
      }

      // Deduplicate clients
      const uniqueClients = new Map<string, OAuthClient>();
      data?.forEach((item: any) => {
        const client = item.oauth_clients;
        if (client && !uniqueClients.has(client.client_id)) {
          uniqueClients.set(client.client_id, client);
        }
      });

      return Array.from(uniqueClients.values());
    } catch (e: any) {
      console.error("[Auth] unexpected getAuthorizedClients error:", e);
      return [];
    }
  },

  async revokeClientAccess(userId: string, clientId: string): Promise<{ error: AuthError | null }> {
    try {
      // Revoke all access tokens for this user and client
      const { error: accessError } = await supabase
        .from("oauth_access_tokens")
        .update({ revoked: true })
        .eq("user_id", userId)
        .eq("client_id", clientId);

      if (accessError) {
        console.error("[Auth] revokeClientAccess access token error:", accessError);
        return { error: { message: "Failed to revoke access tokens" } };
      }

      // Revoke all refresh tokens for this user and client
      const { error: refreshError } = await supabase
        .from("oauth_refresh_tokens")
        .update({ revoked: true })
        .eq("user_id", userId)
        .eq("client_id", clientId);

      if (refreshError) {
        console.error("[Auth] revokeClientAccess refresh token error:", refreshError);
        return { error: { message: "Failed to revoke refresh tokens" } };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Auth] unexpected revokeClientAccess error:", e);
      return {
        error: {
          message: e?.message ?? "An unexpected error occurred while revoking access.",
        },
      };
    }
  },

  async getActiveTokensForClient(userId: string, clientId: string): Promise<OAuthToken[]> {
    try {
      const { data, error } = await supabase
        .from("oauth_access_tokens")
        .select("token, client_id, scope, expires_at, created_at")
        .eq("user_id", userId)
        .eq("client_id", clientId)
        .eq("revoked", false)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });

      if (error) {
        console.error("[Auth] getActiveTokensForClient error:", error);
        return [];
      }

      return (data as OAuthToken[]) || [];
    } catch (e: any) {
      console.error("[Auth] unexpected getActiveTokensForClient error:", e);
      return [];
    }
  },
};