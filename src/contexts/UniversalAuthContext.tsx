import { createContext, useContext, useEffect, useState } from "react";
import {
  initialize,
  onAuthChange,
  loginWithGoogle,
  loginWithEmail,
  logout,
  getUser,
  getProfile,
  isAuthenticated,
  getAuthState,
} from "@/lib/universal-auth";
import type { User, Session } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface UniversalAuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAuthenticated: boolean;
  loginWithGoogle: () => Promise<{ error: Error | null }>;
  loginWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<{ error: Error | null }>;
}

const UniversalAuthContext = createContext<UniversalAuthContextType | undefined>(undefined);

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
  };

  return (
    <UniversalAuthContext.Provider value={contextValue}>
      {children}
    </UniversalAuthContext.Provider>
  );
}

export function useUniversalAuth() {
  const context = useContext(UniversalAuthContext);
  if (!context) {
    throw new Error("useUniversalAuth must be used within UniversalAuthProvider");
  }
  return context;
}
