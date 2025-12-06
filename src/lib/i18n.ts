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