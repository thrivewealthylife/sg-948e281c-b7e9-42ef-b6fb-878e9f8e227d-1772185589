import "@/lib/i18n";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import { Toaster } from "@/components/ui/toaster";
import { I18nProvider } from "@/contexts/I18nContext";
import { UniversalAuthProvider } from "@/contexts/UniversalAuthContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { useEffect, useState } from "react";
import { initialize as initializeAuth } from "@/lib/universal-auth";
import { initializePreloading } from "@/lib/preload";
import { ErrorBoundary } from "@/components/ErrorBoundary";

import SEO from "@/components/SEO";

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    console.log("[AuthInitializer] Starting non-blocking auth initialization...");
    
    // Reduce timeout to 1 second for faster initial experience
    const timeout = setTimeout(() => {
      console.warn("[AuthInitializer] Auth initialization timed out, continuing anyway");
      setAuthReady(true);
    }, 1000); // Reduced from 3s to 1s
    
    // Run initialization in background without blocking
    initializeAuth()
      .then(() => {
        console.log("[AuthInitializer] Auth initialization complete");
        clearTimeout(timeout);
        setAuthReady(true);
        // Start preloading resources once auth is settled
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          requestIdleCallback(() => {
            initializePreloading();
          });
        }
      })
      .catch((error: any) => {
        console.error("[AuthInitializer] Initialization failed:", error);
        clearTimeout(timeout);
        setAuthReady(true); // Continue even on error
      });

    return () => clearTimeout(timeout);
  }, []);

  // Render children immediately - don't wait for auth
  return <>{children}</>;
}

function MyApp({ Component, pageProps }: AppProps) {
  // Register service worker with improved error handling and non-blocking
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      // Defer service worker registration to not block initial render
      const registerSW = () => {
        // Use requestIdleCallback to register during idle time
        const register = async () => {
          try {
            const registration = await navigator.serviceWorker.register("/service-worker.js", { 
              scope: "/",
              type: "classic"
            });
            
            console.log("[PWA] Service Worker registered successfully:", registration.scope);

            // Check for updates periodically
            const updateInterval = setInterval(() => {
              registration.update().catch((err) => {
                console.warn("[PWA] Update check failed:", err);
              });
            }, 60000); // Check every minute

            // Listen for updates
            registration.addEventListener("updatefound", () => {
              const newWorker = registration.installing;
              if (newWorker) {
                newWorker.addEventListener("statechange", () => {
                  if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                    console.log("[PWA] New version available!");
                    
                    // Optional: Show update notification to user
                    if (confirm("A new version is available! Reload to update?")) {
                      newWorker.postMessage({ type: "SKIP_WAITING" });
                      window.location.reload();
                    }
                  }
                });
              }
            });

            return () => clearInterval(updateInterval);
          } catch (error) {
            console.warn("[PWA] Service Worker registration failed:", error);
          }
        };

        if ('requestIdleCallback' in window) {
          requestIdleCallback(() => register());
        } else {
          setTimeout(register, 2000); // Fallback for browsers without requestIdleCallback
        }
      };

      registerSW();
      
      // Handle service worker updates
      let refreshing = false;
      const handleControllerChange = () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      };
      
      navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

      return () => {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      };
    }
  }, []);

  return (
    <ErrorBoundary>
      <SEO />
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <I18nProvider>
          <CurrencyProvider>
            <AuthInitializer>
              <UniversalAuthProvider>
                <Component {...pageProps} />
                <Toaster />
                <PWAInstallPrompt />
              </UniversalAuthProvider>
            </AuthInitializer>
          </CurrencyProvider>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default MyApp;
