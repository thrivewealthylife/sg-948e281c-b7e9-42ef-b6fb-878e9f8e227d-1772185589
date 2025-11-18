import { createClient, Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { profileService } from "./profileService";
import { emailService } from "./emailService";
import { ninjaPipeService } from "./ninjaPipeService"; // Import NinjaPipe service

export interface AuthError {
  message: string;
  code?: string;
}

// Dynamic URL Helper with comprehensive environment detection
const getURL = () => {
  // Browser environment - most reliable
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    console.log('[Auth] Detected redirect URL (browser):', origin);
    return origin + '/';
  }
  
  // Server-side environment detection
  let url = 
    process?.env?.NEXT_PUBLIC_VERCEL_URL ?? 
    process?.env?.NEXT_PUBLIC_SITE_URL ?? 
    process?.env?.VERCEL_URL ??
    'http://localhost:3000';
  
  // Handle undefined or null
  if (!url) {
    url = 'http://localhost:3000';
  }
  
  // Ensure protocol
  url = url.startsWith('http') ? url : `https://${url}`;
  
  // Ensure trailing slash
  url = url.endsWith('/') ? url : `${url}/`;
  
  console.log('[Auth] Detected redirect URL (server):', url);
  return url;
}

// Check if localStorage is accessible
const isLocalStorageAvailable = (): boolean => {
  try {
    if (typeof window === 'undefined') return false;
    const test = '__localStorage_test__';
    window.localStorage.setItem(test, test);
    window.localStorage.removeItem(test);
    return true;
  } catch (e) {
    console.warn('[Auth] localStorage is not accessible:', e);
    return false;
  }
};

export const authService = {
  // Check if email already exists
  async checkEmailExists(email: string): Promise<{ exists: boolean; error: string | null }> {
    try {
      // Try to fetch user profile by email
      const { data, error } = await supabase
        .from("profiles")
        .select("email")
        .eq("email", email)
        .maybeSingle();

      if (error && error.code !== "PGRST116") { // PGRST116 = row not found
        console.error("[Auth] Error checking email:", error);
        return { exists: false, error: error.message };
      }

      // Email exists if we found a profile
      return { exists: !!data, error: null };
    } catch (error) {
      console.error("[Auth] Unexpected error checking email:", error);
      return { exists: false, error: "Failed to validate email" };
    }
  },

  // Get current user with retry logic
  async getCurrentUser(): Promise<User | null> {
    try {
      // Check localStorage availability
      if (!isLocalStorageAvailable()) {
        console.warn('[Auth] localStorage blocked - attempting alternative session recovery');
        
        // Try direct user fetch (works even without localStorage in some cases)
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) {
          console.error('[Auth] Failed to get user (localStorage blocked):', error);
          return null;
        }
        
        if (user) {
          console.log('[Auth] Session recovered via direct user fetch');
          return user;
        }
      }

      // Standard session check
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('[Auth] Session error:', sessionError);
        
        // If storage error, try recovery
        if (sessionError.message?.includes('storage') || sessionError.message?.includes('localStorage')) {
          const { data: { user }, error: userError } = await supabase.auth.getUser();
          if (!userError && user) {
            console.log('[Auth] Session recovered after storage error');
            return user;
          }
        }
        
        return null;
      }
      
      if (!session) {
        console.log('[Auth] No active session found');
        return null;
      }

      console.log('[Auth] Session found for user:', session.user.email);
      return session.user;
    } catch (error) {
      console.error('[Auth] Unexpected error getting current user:', error);
      return null;
    }
  },

  // Get current session with fallback
  async getCurrentSession(): Promise<Session | null> {
    try {
      if (!isLocalStorageAvailable()) {
        console.warn('[Auth] Cannot get session - localStorage blocked');
        // Try to construct session from user data
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return null;
        
        // Return minimal session object
        return {
          user,
          access_token: '', // Will be empty but prevents errors
          refresh_token: '',
          expires_in: 3600,
          expires_at: Date.now() / 1000 + 3600,
          token_type: 'bearer'
        } as Session;
      }

      const { data: { session } } = await supabase.auth.getSession();
      return session;
    } catch (error) {
      console.error('[Auth] Error getting session:', error);
      return null;
    }
  },

  // Sign up with enhanced error handling and duplicate prevention
  async signUp(email: string, password: string, metadata?: { [key: string]: any }): Promise<{ user: User | null; error: AuthError | null }> {
    try {
      console.log('[Auth] Attempting sign up for:', email);
      
      // CRITICAL: Check if email already exists BEFORE attempting signup
      const { exists, error: checkError } = await this.checkEmailExists(email);
      
      if (checkError) {
        console.error('[Auth] Error checking email existence:', checkError);
        // Continue with signup attempt even if check fails (fallback to Supabase validation)
      }
      
      if (exists) {
        console.warn('[Auth] Email already registered:', email);
        return {
          user: null,
          error: {
            message: "This email is already registered. Please sign in instead or use a different email address.",
            code: "email_already_exists"
          }
        };
      }
      
      const redirectUrl = `${getURL()}auth/callback`;
      console.log('[Auth] Sign up redirect URL:', redirectUrl);

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            ...metadata,
            email_confirmed: false
          }
        }
      });

      if (error) {
        console.error('[Auth] Sign up error:', error);
        
        // Handle specific Supabase error codes
        if (error.message.includes('User already registered')) {
          return {
            user: null,
            error: {
              message: "This email is already registered. Please sign in instead or use a different email address.",
              code: "email_already_exists"
            }
          };
        }
        
        return { user: null, error: { message: error.message, code: error.status?.toString() } };
      }

      console.log('[Auth] Sign up successful:', data.user?.email);
      
      // Check if email confirmation is required
      if (data.user && !data.session) {
        console.log('[Auth] Email confirmation required');
        return { 
          user: data.user, 
          error: { 
            message: "Please check your email to confirm your account before signing in.",
            code: "email_confirmation_required"
          } 
        };
      }

      return { user: data.user, error: null };
    } catch (error) {
      console.error('[Auth] Unexpected sign up error:', error);
      return { 
        user: null, 
        error: { message: "An unexpected error occurred during sign up. Please try again." } 
      };
    }
  },

  // Sign in with enhanced retry logic
  async signIn(email: string, password: string): Promise<{ user: User | null; error: AuthError | null }> {
    try {
      console.log("[Auth] Attempting sign in for:", email);
      
      // Check localStorage before attempting sign in
      if (!isLocalStorageAvailable()) {
        return {
          user: null,
          error: {
            message: "Browser storage is blocked. Please disable tracking prevention for this site or use a different browser.",
            code: "storage_blocked"
          }
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error("[Auth] Sign in error:", error);
        
        // Provide user-friendly error messages
        if (error.message.includes("Invalid login credentials")) {
          return { 
            user: null, 
            error: { 
              message: "Invalid email or password. Please check your credentials and try again.",
              code: error.status?.toString() 
            } 
          };
        }
        
        if (error.message.includes("Email not confirmed")) {
          return { 
            user: null, 
            error: { 
              message: "Please confirm your email address before signing in. Check your inbox for the confirmation link.",
              code: "email_not_confirmed" 
            } 
          };
        }

        return { user: null, error: { message: error.message, code: error.status?.toString() } };
      }

      console.log("[Auth] Sign in successful:", data.user?.email);
      
      // Verify session was created
      if (!data.session) {
        console.warn("[Auth] Sign in succeeded but no session created");
        return {
          user: null,
          error: {
            message: "Authentication succeeded but session creation failed. Please try again.",
            code: "session_creation_failed"
          }
        };
      }

      // Fire-and-forget welcome email trigger (server-side, authenticated)
      try {
        const token = data.session.access_token;
        void fetch("/api/email/welcome", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({}),
        }).catch(() => {});
      } catch {
        // ignore any network errors here
      }

      return { user: data.user, error: null };
    } catch (error) {
      console.error("[Auth] Unexpected sign in error:", error);
      return { 
        user: null, 
        error: { message: "An unexpected error occurred during sign in. Please try again." } 
      };
    }
  },

  // Sign out
  async signOut(): Promise<{ error: AuthError | null }> {
    try {
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        return { error: { message: error.message } };
      }

      return { error: null };
    } catch (error) {
      return { 
        error: { message: "An unexpected error occurred during sign out" } 
      };
    }
  },

  // Reset password
  async resetPassword(email: string): Promise<{ error: AuthError | null }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${getURL()}auth/reset-password`,
      });

      if (error) {
        return { error: { message: error.message } };
      }

      return { error: null };
    } catch (error) {
      return { 
        error: { message: "An unexpected error occurred during password reset" } 
      };
    }
  },

  // Confirm email (REQUIRED)
  async confirmEmail(token: string, type: 'signup' | 'recovery' | 'email_change' = 'signup'): Promise<{ user: User | null; error: AuthError | null }> {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: token,
        type: type
      });

      if (error) {
        return { user: null, error: { message: error.message, code: error.status?.toString() } };
      }

      return { user: data.user, error: null };
    } catch (error) {
      return { 
        user: null, 
        error: { message: "An unexpected error occurred during email confirmation" } 
      };
    }
  },

  // Listen to auth state changes
  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    return supabase.auth.onAuthStateChange(callback);
  },

  // Sign in with Google OAuth with improved redirect handling
  async signInWithGoogle(): Promise<{ error: AuthError | null }> {
    try {
      console.log('[Auth] Initiating Google OAuth');
      
      // Check localStorage before OAuth
      if (!isLocalStorageAvailable()) {
        return {
          error: {
            message: "Browser storage is blocked. Please disable tracking prevention for this site to use Google Sign-In.",
            code: "storage_blocked"
          }
        };
      }

      const redirectUrl = `${getURL()}auth/callback`;
      console.log('[Auth] Google OAuth redirect URL:', redirectUrl);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      });

      if (error) {
        console.error('[Auth] Google OAuth error:', error);
        return { error: { message: error.message } };
      }

      console.log('[Auth] Google OAuth redirect initiated');
      return { error: null };
    } catch (error) {
      console.error('[Auth] Unexpected Google OAuth error:', error);
      return { 
        error: { message: "An unexpected error occurred during Google sign in. Please try again." } 
      };
    }
  },

  // Sign in with Facebook OAuth with improved redirect handling
  async signInWithFacebook(): Promise<{ error: AuthError | null }> {
    try {
      console.log('[Auth] Initiating Facebook OAuth');
      
      // Check localStorage before OAuth
      if (!isLocalStorageAvailable()) {
        return {
          error: {
            message: "Browser storage is blocked. Please disable tracking prevention for this site to use Facebook Sign-In.",
            code: "storage_blocked"
          }
        };
      }

      const redirectUrl = `${getURL()}auth/callback`;
      console.log('[Auth] Facebook OAuth redirect URL:', redirectUrl);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'facebook',
        options: {
          redirectTo: redirectUrl,
        }
      });

      if (error) {
        console.error('[Auth] Facebook OAuth error:', error);
        return { error: { message: error.message } };
      }

      console.log('[Auth] Facebook OAuth redirect initiated');
      return { error: null };
    } catch (error) {
      console.error('[Auth] Unexpected Facebook OAuth error:', error);
      return { 
        error: { message: "An unexpected error occurred during Facebook sign in. Please try again." } 
      };
    }
  }
};
