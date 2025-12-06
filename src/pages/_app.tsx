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

import SEO from "@/components/SEO";

function AuthInitializer({ children }: { children: React.ReactNode }) {
  // We don't block rendering anymore - we let the app render in 'loading' state
  // This eliminates the white screen on initial load
  useEffect(() => {
    console.log("[AuthInitializer] Starting auth initialization...");
    
    // Run initialization in background
    initializeAuth()
      .then(() => {
        console.log("[AuthInitializer] Auth initialization complete");
        // Start preloading resources once auth is settled
        initializePreloading();
      })
      .catch((error: any) => {
        console.error("[AuthInitializer] Initialization failed:", error);
      });
  }, []);

  // Render children immediately so skeleton UIs can show
  return <>{children}</>;
}


function MyApp({ Component, pageProps }: AppProps) {
  // Register service worker
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/service-worker.js", { scope: "/" })
        .then((registration) => {
          console.log("[PWA] Service Worker registered:", registration.scope);

          // Check for updates periodically
          setInterval(() => {
            registration.update();
          }, 60000); // Check every minute

          // Listen for updates
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                  // New service worker available, notify user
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
        })
        .catch((error) => {
          console.error("[PWA] Service Worker registration failed:", error);
        });

      // Handle service worker updates
      let refreshing = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    }
  }, []);

  return (
    <>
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
                <div suppressHydrationWarning>
                  <Component {...pageProps} />
                </div>
                <Toaster />
                <PWAInstallPrompt />
              </UniversalAuthProvider>
            </AuthInitializer>
          </CurrencyProvider>
        </I18nProvider>
      </ThemeProvider>
    </>
  );
}

export default MyApp;
