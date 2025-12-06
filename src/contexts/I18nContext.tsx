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
  isClient: boolean;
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
  
  // CRITICAL: Always start with 'en' to match SSR
  const [language, setLanguageState] = useState<SupportedLanguage>("en");
  const [isClient, setIsClient] = useState(false);
  const [renderKey, setRenderKey] = useState(0);

  // Mark as client-side after mount
  useEffect(() => {
    setIsClient(true);
    
    // Only detect language on client after mount
    const storedLang = localStorage.getItem("twl-language");
    const browserLang = navigator.language.split('-')[0];
    const detectedLang = (storedLang || browserLang) as SupportedLanguage;
    
    if (supportedLanguages.includes(detectedLang) && detectedLang !== "en") {
      // Apply detected language after initial render to avoid hydration mismatch
      i18nInstance.changeLanguage(detectedLang);
      setLanguageState(detectedLang);
      document.documentElement.lang = detectedLang;
      document.documentElement.dir = languageConfig[detectedLang].dir;
    }
  }, [i18nInstance]);

  // Listen for language changes from i18next
  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      const newLang = lng as SupportedLanguage;
      if (supportedLanguages.includes(newLang)) {
        setLanguageState(newLang);
        
        // Update HTML attributes
        if (typeof document !== "undefined") {
          document.documentElement.lang = newLang;
          document.documentElement.dir = languageConfig[newLang].dir;
        }
        
        // Force re-render to update all translations
        setRenderKey(prev => prev + 1);
      }
    };

    i18nInstance.on("languageChanged", handleLanguageChange);
    return () => {
      i18nInstance.off("languageChanged", handleLanguageChange);
    };
  }, [i18nInstance]);

  const setLanguage = async (lang: SupportedLanguage) => {
    if (supportedLanguages.includes(lang)) {
      // Store preference
      if (typeof window !== "undefined") {
        localStorage.setItem("twl-language", lang);
      }
      
      // Change language (will trigger languageChanged event)
      await i18nInstance.changeLanguage(lang);
    }
  };

  const dir = languageConfig[language]?.dir || "ltr";
  const isRTL = dir === "rtl";

  const value: I18nContextValue = {
    language,
    setLanguage,
    t: t as any,
    dir,
    isRTL,
    isClient,
    formatDate: (date, options) => formatDate(date, language, options),
    formatTime: (date, options) => formatTime(date, language, options),
    formatRelativeTime: (date) => formatRelativeTime(date, language),
    formatCurrency: (amount, currency) => formatCurrency(amount, language, currency),
    formatNumber: (num, options) => formatNumber(num, language, options)
  };

  return (
    <I18nContext.Provider value={value} key={renderKey}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return context;
}