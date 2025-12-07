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
  formatNumber,
  getInitialLanguage
} from "@/lib/i18n";

interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, options?: any) => string;
  dir: "ltr" | "rtl";
  isRTL: boolean;
  isClient: boolean;
  isReady: boolean;
  // Formatting utilities
  formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatTime: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatRelativeTime: (date: Date | string) => string;
  formatCurrency: (amount: number, currency?: string) => string;
  formatNumber: (num: number, options?: Intl.NumberFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { t, i18n: i18nInstance, ready } = useTranslation();
  
  // CRITICAL: Start with English to match SSR, then hydrate to client language
  const [language, setLanguageState] = useState<SupportedLanguage>("en");
  const [isClient, setIsClient] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // Step 1: Mark as client-side after mount
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Step 2: Detect and apply client language AFTER hydration
  useEffect(() => {
    if (!isClient) return;
    
    const clientLang = getInitialLanguage();
    
    // Only change language if different from SSR default
    if (clientLang !== "en") {
      // Apply language without triggering re-render during hydration
      i18nInstance.changeLanguage(clientLang).then(() => {
        setLanguageState(clientLang);
        
        // Update HTML attributes
        document.documentElement.lang = clientLang;
        document.documentElement.dir = languageConfig[clientLang].dir;
        
        setIsReady(true);
      });
    } else {
      setIsReady(true);
    }
  }, [isClient, i18nInstance]);

  // Step 3: Listen for language changes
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
      
      // Change language
      await i18nInstance.changeLanguage(lang);
    }
  };

  // Enhanced translation function that handles namespace properly
  const enhancedT = (key: string, options?: any): string => {
    // Check if key contains namespace separator (:)
    if (key.includes(":")) {
      return t(key, options);
    }
    
    // Check if key starts with known namespace prefix (nav., user., etc)
    const parts = key.split(".");
    if (parts.length > 1) {
      const possibleNs = parts[0];
      const knownNamespaces = ["nav", "user", "auth", "exercises", "home", "pillars", "journeys", "profile", "milestones", "settings", "aiCoach", "time", "footer", "misc"];
      
      if (knownNamespaces.includes(possibleNs)) {
        // Try namespace-specific translation first
        const nsKey = parts.slice(1).join(".");
        const result = t(nsKey, { ...options, ns: possibleNs });
        
        // If translation is missing (returns the key), try common namespace
        if (result === nsKey || result.startsWith("missing:")) {
          return t(key, { ...options, ns: "common" });
        }
        
        return result;
      }
    }
    
    // Default to common namespace
    return t(key, { ...options, ns: "common" });
  };

  const dir = languageConfig[language]?.dir || "ltr";
  const isRTL = dir === "rtl";

  const value: I18nContextValue = {
    language,
    setLanguage,
    t: enhancedT,
    dir,
    isRTL,
    isClient,
    isReady,
    formatDate: (date, options) => formatDate(date, language, options),
    formatTime: (date, options) => formatTime(date, language, options),
    formatRelativeTime: (date) => formatRelativeTime(date, language),
    formatCurrency: (amount, currency) => formatCurrency(amount, language, currency),
    formatNumber: (num, options) => formatNumber(num, language, options)
  };

  return (
    <I18nContext.Provider value={value}>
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