import React, { createContext, useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n, { 
  supportedLanguages, 
  type SupportedLanguage, 
  languageConfig,
  formatDate,
  formatTime,
  formatRelativeTime,
  formatCurrency,
  formatNumber
} from "@/lib/i18n";

interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, options?: any) => string;
  dir: "ltr" | "rtl";
  isRTL: boolean;
  // Formatting utilities
  formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatTime: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatRelativeTime: (date: Date | string) => string;
  formatCurrency: (amount: number, currency?: string) => string;
  formatNumber: (num: number, options?: Intl.NumberFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { t, i18n: i18nInstance } = useTranslation("common");
  const [language, setLanguageState] = useState<SupportedLanguage>("en"); // Always start with English for SSR
  const [mounted, setMounted] = useState(false);
  const [, forceUpdate] = useState({}); // Force re-render trigger

  // Mark as mounted on client
  useEffect(() => {
    setMounted(true);
    
    // Detect and set language only on client after mount
    const currentLang = i18nInstance.language as SupportedLanguage;
    if (supportedLanguages.includes(currentLang)) {
      setLanguageState(currentLang);
      
      // Update HTML attributes
      if (typeof document !== "undefined") {
        document.documentElement.lang = currentLang;
        document.documentElement.dir = languageConfig[currentLang].dir;
      }
    }
  }, [i18nInstance]);

  // Sync with i18next language changes and force re-render
  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      const newLang = lng as SupportedLanguage;
      if (supportedLanguages.includes(newLang)) {
        setLanguageState(newLang);
        
        // Update HTML lang and dir attributes
        if (typeof document !== "undefined") {
          document.documentElement.lang = newLang;
          document.documentElement.dir = languageConfig[newLang].dir;
        }
        
        // Force all components to re-render with new translations
        forceUpdate({});
      }
    };

    i18nInstance.on("languageChanged", handleLanguageChange);

    return () => {
      i18nInstance.off("languageChanged", handleLanguageChange);
    };
  }, [i18nInstance]);

  const setLanguage = async (lang: SupportedLanguage) => {
    if (supportedLanguages.includes(lang)) {
      // Change language in i18next (this will trigger the languageChanged event)
      await i18nInstance.changeLanguage(lang);
      
      // Store in localStorage for persistence
      if (typeof window !== "undefined") {
        localStorage.setItem("twl-language", lang);
      }
      
      // Force immediate re-render
      forceUpdate({});
    }
  };

  const dir = languageConfig[language]?.dir || "ltr";
  const isRTL = dir === "rtl";

  const value: I18nContextValue = {
    language,
    setLanguage,
    // Cast t to any to avoid strict type mismatch with simple interface
    t: t as any,
    dir,
    isRTL,
    // Formatting utilities bound to current language
    formatDate: (date, options) => formatDate(date, language, options),
    formatTime: (date, options) => formatTime(date, language, options),
    formatRelativeTime: (date) => formatRelativeTime(date, language),
    formatCurrency: (amount, currency) => formatCurrency(amount, language, currency),
    formatNumber: (num, options) => formatNumber(num, language, options)
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return context;
}