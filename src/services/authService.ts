import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface AuthError {
  message: string;
  code?: string;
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
  async getCurrentUser(): Promise<User | null> {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.error("[Auth] getCurrentUser error:", error);
      return null;
    }
    return data.user ?? null;
  },

  async getCurrentSession(): Promise<Session | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.error("[Auth] getCurrentSession error:", error);
      return null;
    }
    return data.session ?? null;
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

  async signOut(): Promise<{ error: AuthError | null }> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("[Auth] signOut error:", error);
        return { error: { message: error.message } };
      }
      return { error: null };
    } catch (e: any) {
      console.error("[Auth] unexpected signOut error:", e);
      return {
        error: {
          message: e?.message ?? "An unexpected error occurred during sign out.",
        },
      };
    }
  },

  async resetPassword(email: string): Promise<{ error: AuthError | null }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${getURL()}auth/callback`,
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
};