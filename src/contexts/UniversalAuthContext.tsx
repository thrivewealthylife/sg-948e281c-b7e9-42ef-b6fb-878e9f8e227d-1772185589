import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  initialize,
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
    console.log("[UAC Provider] Initializing...");
    initialize();

    const unsubscribe = onAuthChange((newState) => {
      console.log("[UAC Provider] State updated:", {
        hasUser: !!newState.user,
        hasProfile: !!newState.profile,
        plan: newState.profile?.plan,
        role: newState.profile?.role,
        loading: newState.loading
      });
      setState(newState);
    });

    return () => {
      console.log("[UAC Provider] Cleaning up...");
      unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    console.log("[UAC Provider] refreshProfile called");
    await refreshProfileCore();
  }, []);

  const contextValue: UniversalAuthContextType = {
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
  };

  return (
    <UniversalAuthContext.Provider value={contextValue}>
      {children}
    </UniversalAuthContext.Provider>
  );
}
