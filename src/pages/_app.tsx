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
  // Register service worker with improved error handling
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      // Wait a bit before registering to ensure app is fully loaded
      const registerSW = async () => {
        try {
          const registration = await navigator.serviceWorker.register("/service-worker.js", { 
            scope: "/",
            type: "classic" // Explicitly use classic type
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

          // Cleanup interval on unmount
          return () => clearInterval(updateInterval);
        } catch (error) {
          // Log error but don't crash the app
          console.warn("[PWA] Service Worker registration failed:", error);
          // Continue without PWA functionality
        }
      };

      // Register after a short delay to ensure proper initialization
      const timer = setTimeout(registerSW, 1000);
      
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
        clearTimeout(timer);
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      };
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
                <Component {...pageProps} />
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
