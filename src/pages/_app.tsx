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
import { SpeedInsights } from "@vercel/speed-insights/next";

// Non-blocking auth initializer - no waiting, instant render
function AuthInitializer({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Run auth initialization completely in background, zero blocking
    if (typeof window !== 'undefined') {
      // Use requestIdleCallback to avoid blocking main thread
      const initAuth = () => {
        initializeAuth()
          .then(() => {
            console.log("[Auth] Initialized in background");
            // Start resource preloading after auth settles
            if ('requestIdleCallback' in window) {
              requestIdleCallback(() => initializePreloading());
            } else {
              setTimeout(() => initializePreloading(), 100);
            }
          })
          .catch((error) => {
            console.error("[Auth] Background initialization failed:", error);
          });
      };

      if ('requestIdleCallback' in window) {
        requestIdleCallback(initAuth, { timeout: 2000 });
      } else {
        setTimeout(initAuth, 0);
      }
    }
  }, []);

  // Render children immediately - zero waiting
  return <>{children}</>;
}

function MyApp({ Component, pageProps }: AppProps) {
  const [swRegistered, setSwRegistered] = useState(false);

  // Service Worker - completely deferred, non-blocking
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    // Defer SW registration to absolute minimum priority
    const registerSW = () => {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(async () => {
          try {
            const registration = await navigator.serviceWorker.register("/service-worker.js", { 
              scope: "/",
              type: "classic",
            });
            
            console.log("[PWA] Service Worker registered:", registration.scope);
            setSwRegistered(true);

            // Update check on low priority
            const updateCheck = () => {
              registration.update().catch(() => {});
            };
            
            const updateInterval = setInterval(updateCheck, 120000); // Every 2 minutes

            registration.addEventListener("updatefound", () => {
              const newWorker = registration.installing;
              if (newWorker) {
                newWorker.addEventListener("statechange", () => {
                  if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                    console.log("[PWA] Update available");
                    if (confirm("New version available! Reload?")) {
                      newWorker.postMessage({ type: "SKIP_WAITING" });
                      window.location.reload();
                    }
                  }
                });
              }
            });

            return () => clearInterval(updateInterval);
          } catch (error) {
            console.warn("[PWA] Registration failed:", error);
          }
        }, { timeout: 5000 });
      } else {
        // Fallback: defer 5 seconds after load
        setTimeout(async () => {
          try {
            await navigator.serviceWorker.register("/service-worker.js", { 
              scope: "/",
              type: "classic"
            });
            setSwRegistered(true);
          } catch (error) {
            console.warn("[PWA] Registration failed:", error);
          }
        }, 5000);
      }
    };

    // Only register after page is fully interactive
    if (document.readyState === 'complete') {
      registerSW();
    } else {
      window.addEventListener('load', registerSW, { once: true });
    }

    // Handle controller changes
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
                <SpeedInsights />
              </UniversalAuthProvider>
            </AuthInitializer>
          </CurrencyProvider>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default MyApp;