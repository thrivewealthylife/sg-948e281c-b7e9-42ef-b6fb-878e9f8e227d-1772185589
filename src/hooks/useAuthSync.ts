import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/router";

export function useAuthSync() {
  const { user, loading, refreshProfile } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const syncOnVisibilityChange = () => {
      if (document.visibilityState === "visible" && user) {
        void refreshProfile();
      }
    };

    document.addEventListener("visibilitychange", syncOnVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", syncOnVisibilityChange);
    };
  }, [user, refreshProfile]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldSync = params.get("refresh_auth") === "true" || 
                       params.get("session_id") !== null ||
                       params.get("success") === "true";

    if (shouldSync && user && !loading) {
      void refreshProfile();
      
      const url = new URL(window.location.href);
      url.searchParams.delete("refresh_auth");
      url.searchParams.delete("session_id");
      url.searchParams.delete("success");
      window.history.replaceState({}, "", url.toString());
    }
  }, [router.asPath, user, loading, refreshProfile]);
}
