import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// Import translation files
import enCommon from "@/locales/en/common.json";
import frCommon from "@/locales/fr/common.json";
import esCommon from "@/locales/es/common.json";
import arCommon from "@/locales/ar/common.json";

// Define supported languages
export const supportedLanguages = ["en", "fr", "es", "ar"] as const;
export type SupportedLanguage = typeof supportedLanguages[number];

// Language configuration with native names
export const languageConfig: Record<SupportedLanguage, { nativeName: string; dir: "ltr" | "rtl" }> = {
  en: { nativeName: "English", dir: "ltr" },
  fr: { nativeName: "Français", dir: "ltr" },
  es: { nativeName: "Español", dir: "ltr" },
  ar: { nativeName: "العربية", dir: "rtl" }
};

// Date/Time formatting helpers
export const formatDate = (date: Date | string, language: SupportedLanguage, options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options
  };
  return new Intl.DateTimeFormat(language, defaultOptions).format(dateObj);
};

export const formatTime = (date: Date | string, language: SupportedLanguage, options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const defaultOptions: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    ...options
  };
  return new Intl.DateTimeFormat(language, defaultOptions).format(dateObj);
};

export const formatRelativeTime = (date: Date | string, language: SupportedLanguage): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);
  
  const rtf = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  
  if (diffInSeconds < 60) return rtf.format(-diffInSeconds, 'second');
  if (diffInSeconds < 3600) return rtf.format(-Math.floor(diffInSeconds / 60), 'minute');
  if (diffInSeconds < 86400) return rtf.format(-Math.floor(diffInSeconds / 3600), 'hour');
  if (diffInSeconds < 604800) return rtf.format(-Math.floor(diffInSeconds / 86400), 'day');
  if (diffInSeconds < 2592000) return rtf.format(-Math.floor(diffInSeconds / 604800), 'week');
  if (diffInSeconds < 31536000) return rtf.format(-Math.floor(diffInSeconds / 2592000), 'month');
  return rtf.format(-Math.floor(diffInSeconds / 31536000), 'year');
};

// Currency formatting helpers
export const formatCurrency = (amount: number, language: SupportedLanguage, currency: string = 'USD'): string => {
  return new Intl.NumberFormat(language, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  }).format(amount);
};

export const formatNumber = (num: number, language: SupportedLanguage, options?: Intl.NumberFormatOptions): string => {
  return new Intl.NumberFormat(language, options).format(num);
};

// Initialize i18next
i18n
  .use(LanguageDetector) // Detect user language
  .use(initReactI18next) // Pass i18n instance to react-i18next
  .init({
    resources: {
      en: { common: enCommon },
      fr: { common: frCommon },
      es: { common: esCommon },
      ar: { common: arCommon }
    },
    
    // Default namespace
    defaultNS: "common",
    ns: ["common"],
    
    // Fallback language
    fallbackLng: "en",
    
    // Supported languages
    supportedLngs: supportedLanguages,
    
    // Language detection order
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "twl-language"
    },
    
    // Interpolation options
    interpolation: {
      escapeValue: false, // React already escapes values
      formatSeparator: ","
    },
    
    // React options
    react: {
      useSuspense: false // Disable suspense for SSR compatibility
    },
    
    // Debug in development
    debug: process.env.NODE_ENV === "development",
    
    // Missing key handling
    saveMissing: true,
    missingKeyHandler: (lngs, ns, key) => {
      if (process.env.NODE_ENV === "development") {
        console.warn(`Missing translation key: ${key} for language: ${lngs[0]}`);
      }
    },
    
    // Pluralization
    pluralSeparator: "_",
    contextSeparator: "_",
    
    // Return objects for nested translations
    returnObjects: true,
    returnEmptyString: false,
    returnNull: false
  });

export default i18n;