import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// Import all namespace translation files for English
import enCommon from "@/locales/en/common.json";
import enAuth from "@/locales/en/auth.json";
import enExercises from "@/locales/en/exercises.json";
import enHome from "@/locales/en/home.json";
import enPillars from "@/locales/en/pillars.json";
import enJourneys from "@/locales/en/journeys.json";
import enProfile from "@/locales/en/profile.json";
import enMilestones from "@/locales/en/milestones.json";
import enNav from "@/locales/en/nav.json";
import enSettings from "@/locales/en/settings.json";
import enAiCoach from "@/locales/en/aiCoach.json";
import enUser from "@/locales/en/user.json";
import enTime from "@/locales/en/time.json";
import enFooter from "@/locales/en/footer.json";
import enMisc from "@/locales/en/misc.json";

// Import French (keeping common for now, will migrate others later)
import frCommon from "@/locales/fr/common.json";

// Import Spanish (keeping common for now, will migrate others later)
import esCommon from "@/locales/es/common.json";

// Import Arabic (keeping common for now, will migrate others later)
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
      en: { 
        common: enCommon,
        auth: enAuth,
        exercises: enExercises,
        home: enHome,
        pillars: enPillars,
        journeys: enJourneys,
        profile: enProfile,
        milestones: enMilestones,
        nav: enNav,
        settings: enSettings,
        aiCoach: enAiCoach,
        user: enUser,
        time: enTime,
        footer: enFooter,
        misc: enMisc
      },
      fr: { common: frCommon },
      es: { common: esCommon },
      ar: { common: arCommon }
    },
    
    // Default namespace
    defaultNS: "common",
    ns: ["common", "auth", "exercises", "home", "pillars", "journeys", "profile", "milestones", "nav", "settings", "aiCoach", "user", "time", "footer", "misc"],
    
    // Fallback language
    fallbackLng: "en",
    
    // Supported languages
    supportedLngs: supportedLanguages,
    
    // CRITICAL FIX: Always start with English on SSR to prevent hydration mismatch
    lng: typeof window === 'undefined' ? 'en' : undefined,
    
    // Language detection order - only on client side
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
      useSuspense: false, // Disable suspense for SSR compatibility
      bindI18n: "languageChanged loaded", // Bind to language change and resource load events
      bindI18nStore: "added removed", // Bind to resource store changes
      transEmptyNodeValue: "", // What to return for empty Trans nodes
      transSupportBasicHtmlNodes: true, // Support basic HTML nodes in Trans
      transKeepBasicHtmlNodesFor: ["br", "strong", "i", "p"] // Keep these HTML nodes
    },
    
    // Debug in development
    debug: false, // Disabled to reduce console noise
    
    // Missing key handling
    saveMissing: true,
    missingKeyHandler: (lngs, ns, key) => {
      if (process.env.NODE_ENV === "development") {
        console.warn(`Missing translation key: ${key} in namespace: ${ns} for language: ${lngs[0]}`);
      }
    },
    
    // Pluralization
    pluralSeparator: "_",
    contextSeparator: "_",
    
    // Return objects for nested translations
    returnObjects: true,
    returnEmptyString: false,
    returnNull: false,
    
    // Load all namespaces at once for better performance
    load: "currentOnly", // Only load current language, not all fallback chains
    preload: ["en"], // Preload English for SSR
    
    // Namespace loading
    partialBundledLanguages: false, // Load all namespaces for a language at once
  });

// Initialize client-side language detection after hydration
if (typeof window !== 'undefined') {
  // Wait for React hydration to complete before detecting language
  const initClientLanguage = () => {
    const storedLang = localStorage.getItem('twl-language');
    const browserLang = navigator.language.split('-')[0];
    const targetLang = storedLang || browserLang;
    
    // Only change if different from default 'en' and is supported
    if (targetLang !== 'en' && supportedLanguages.includes(targetLang as SupportedLanguage)) {
      // Use setTimeout to ensure this happens after hydration
      setTimeout(() => {
        i18n.changeLanguage(targetLang);
      }, 0);
    }
  };
  
  // Run after hydration is complete
  if (document.readyState === 'complete') {
    initClientLanguage();
  } else {
    window.addEventListener('load', initClientLanguage);
  }
}

export default i18n;