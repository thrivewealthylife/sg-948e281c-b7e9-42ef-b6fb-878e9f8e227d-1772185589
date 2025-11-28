import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/router";
import {
  initialize,
  onAuthChange,
  loginWithGoogle,
  loginWithEmail as uamLoginWithEmail,
  logout as uamLogout,
  getUser,
  getProfile,
  isAuthenticated as uamIsAuthenticated,
  getAuthState,
  signUpWithEmail as uamSignUpWithEmail,
} from "@/lib/universal-auth";
import type { User, Session } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isOnline: boolean;
  loginWithGoogle: () => Promise<{ error: Error | null }>;
  loginWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PUBLIC_ROUTES = [
  "/login",
  "/register",
  "/",
  "/pricing",
  "/legal",
  "/terms",
  "/privacy",
  "/cookies",
  "/help",
  "/auth/callback",
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState(() => getAuthState());
  const [isOnline, setIsOnline] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    initialize().then(() => setInitialized(true));

    const unsubscribe = onAuthChange((newState) => {
      setState(newState);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!initialized || state.loading) return;

    const isPublicRoute = PUBLIC_ROUTES.some((route) =>
      router.pathname === route || router.pathname.startsWith(route)
    );

    if (!state.user && !isPublicRoute) {
      router.push("/login");
    } else if (state.user && (router.pathname === "/login" || router.pathname === "/register")) {
      router.push("/welcome");
    }
  }, [state.user, state.loading, router.pathname, initialized]);

  const handleLogout = async () => {
    const { error } = await uamLogout();
    if (!error) {
      router.push("/login");
    }
  };

  const refreshProfile = async () => {
    const profile = await getProfile();
    if (profile) {
      setState((prev) => ({ ...prev, profile }));
    }
  };

  const contextValue: AuthContextType = {
    session: state.session,
    user: state.user,
    profile: state.profile,
    loading: state.loading,
    isAuthenticated: uamIsAuthenticated(),
    isOnline,
    loginWithGoogle,
    loginWithEmail: uamLoginWithEmail,
    signUpWithEmail: uamSignUpWithEmail,
    logout: handleLogout,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
