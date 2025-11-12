import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { I18nProvider } from "@/contexts/I18nContext";
import { FloatingLanguageSwitcher } from "@/components/FloatingLanguageSwitcher";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <I18nProvider>
          <Component {...pageProps} />
          <FloatingLanguageSwitcher />
        </I18nProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
