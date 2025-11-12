import type { AppProps } from "next/app";
import "@/styles/globals.css";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/toaster";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { I18nProvider } from "@/contexts/I18nContext";

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>
          <CurrencyProvider>
            <Component {...pageProps} />
            <Toaster />
          </CurrencyProvider>
        </AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
