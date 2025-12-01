import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import {
  onAuthChange,
  loginWithGoogle,
  loginWithEmail,
  signUpWithEmail,
  logout,
  isAuthenticated,
  getAuthState,
  refreshProfile as refreshProfileCore,
} from "@/lib/universal-auth";
import type { User, Session } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export interface UniversalAuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAuthenticated: boolean;
  loginWithGoogle: () => Promise<{ error: Error | null }>;
  loginWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

export const UniversalAuthContext = createContext<UniversalAuthContextType | undefined>(undefined);

export function UniversalAuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(() => getAuthState());

  useEffect(() => {
    // The `initialize` function is now called in `AuthInitializer` in `_app.tsx`
    // to ensure it runs before the rest of the app.
    // We just need to listen for changes here.
    const unsubscribe = onAuthChange((newState) => {
      console.log("[UAC Provider] State updated from listener:", {
        hasUser: !!newState.user,
        loading: newState.loading
      });
      setState(newState);
    });

    return () => {
      console.log("[UAC Provider] Cleaning up auth listener...");
      unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    console.log("[UAC Provider] refreshProfile called");
    await refreshProfileCore();
  }, []);

  const contextValue = useMemo((): UniversalAuthContextType => ({
    session: state.session,
    user: state.user,
    profile: state.profile,
    loading: state.loading,
    isAuthenticated: isAuthenticated(),
    loginWithGoogle,
    loginWithEmail,
    signUpWithEmail,
    logout,
    refreshProfile,
  }), [state, refreshProfile]);

  return (
    <UniversalAuthContext.Provider value={contextValue}>
      {children}
    </UniversalAuthContext.Provider>
  );
}
