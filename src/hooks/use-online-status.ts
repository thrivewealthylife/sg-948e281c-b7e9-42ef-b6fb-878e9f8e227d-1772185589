import { useEffect, useState } from "react";

export function useOnlineStatus() {
  // Start with true (online) to match server rendering
  // This prevents hydration mismatch as server always assumes online
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    // Set initial state
    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      console.log("[PWA] Connection restored");
      setIsOnline(true);
    };

    const handleOffline = () => {
      console.log("[PWA] Connection lost");
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
}
