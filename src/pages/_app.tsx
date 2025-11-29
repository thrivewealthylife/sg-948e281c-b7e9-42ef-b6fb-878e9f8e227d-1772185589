import type { AppProps } from "next/app";
import "@/styles/globals.css";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import { UniversalAuthProvider } from "@/contexts/UniversalAuthContext";
import { Toaster } from "@/components/ui/toaster";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { I18nProvider } from "@/contexts/I18nContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DefaultErrorFallback } from "@/components/ErrorFallback";
import { useRouter } from "next/router";
import { SpeedInsights } from "@vercel/speed-insights/next";

export default function MyApp({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const resetKeys = [router.asPath];

  return (
    <I18nProvider>
      <ErrorBoundary
        fallback={(error, reset) => <DefaultErrorFallback error={error} onReset={reset} />}
        resetKeys={resetKeys}
      >
        <ThemeProvider>
          <UniversalAuthProvider>
            <CurrencyProvider>
              <ErrorBoundary
                fallback={(error, reset) => <DefaultErrorFallback error={error} onReset={reset} />}
                resetKeys={resetKeys}
              >
                <Component {...pageProps} />
              </ErrorBoundary>
              <Toaster />
              <SpeedInsights />
            </CurrencyProvider>
          </UniversalAuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </I18nProvider>
  );
}
