import { createContext, useContext, useEffect, useState } from "react";
import {
  initialize,
  onAuthChange,
  loginWithGoogle,
  loginWithEmail,
  logout,
  isAuthenticated,
  getAuthState,
  refreshProfile,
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
  logout: () => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

export const UniversalAuthContext = createContext<UniversalAuthContextType | undefined>(undefined);

export function UniversalAuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(() => getAuthState());

  useEffect(() => {
    initialize();

    const unsubscribe = onAuthChange((newState) => {
      setState(newState);
    });

    return unsubscribe;
  }, []);

  const contextValue: UniversalAuthContextType = {
    session: state.session,
    user: state.user,
    profile: state.profile,
    loading: state.loading,
    isAuthenticated: isAuthenticated(),
    loginWithGoogle,
    loginWithEmail,
    logout,
    refreshProfile,
  };

  return (
    <UniversalAuthContext.Provider value={contextValue}>
      {children}
    </UniversalAuthContext.Provider>
  );
}
