import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import { Toaster } from "@/components/ui/toaster";
import { I18nProvider } from "@/contexts/I18nContext";
import { UniversalAuthProvider } from "@/contexts/UniversalAuthContext";

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <I18nProvider>
        <UniversalAuthProvider>
          <Component {...pageProps} />
          <Toaster />
        </UniversalAuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

export default MyApp;