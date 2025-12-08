import i18n from "i18next";
import { initReactI18next } from "react-i18next";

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

// Import French translations
import frCommon from "@/locales/fr/common.json";
import frAuth from "@/locales/fr/auth.json";
import frExercises from "@/locales/fr/exercises.json";
import frHome from "@/locales/fr/home.json";
import frPillars from "@/locales/fr/pillars.json";
import frJourneys from "@/locales/fr/journeys.json";
import frProfile from "@/locales/fr/profile.json";
import frMilestones from "@/locales/fr/milestones.json";
import frNav from "@/locales/fr/nav.json";
import frSettings from "@/locales/fr/settings.json";
import frAiCoach from "@/locales/fr/aiCoach.json";
import frUser from "@/locales/fr/user.json";
import frTime from "@/locales/fr/time.json";
import frFooter from "@/locales/fr/footer.json";
import frMisc from "@/locales/fr/misc.json";

// Import Spanish translations
import esCommon from "@/locales/es/common.json";
import esAuth from "@/locales/es/auth.json";
import esExercises from "@/locales/es/exercises.json";
import esHome from "@/locales/es/home.json";
import esPillars from "@/locales/es/pillars.json";
import esJourneys from "@/locales/es/journeys.json";
import esProfile from "@/locales/es/profile.json";
import esMilestones from "@/locales/es/milestones.json";
import esNav from "@/locales/es/nav.json";
import esSettings from "@/locales/es/settings.json";
import esAiCoach from "@/locales/es/aiCoach.json";
import esUser from "@/locales/es/user.json";
import esTime from "@/locales/es/time.json";
import esFooter from "@/locales/es/footer.json";
import esMisc from "@/locales/es/misc.json";

// Import Arabic translations
import arCommon from "@/locales/ar/common.json";
import arAuth from "@/locales/ar/auth.json";
import arExercises from "@/locales/ar/exercises.json";
import arHome from "@/locales/ar/home.json";
import arPillars from "@/locales/ar/pillars.json";
import arJourneys from "@/locales/ar/journeys.json";
import arProfile from "@/locales/ar/profile.json";
import arMilestones from "@/locales/ar/milestones.json";
import arNav from "@/locales/ar/nav.json";
import arSettings from "@/locales/ar/settings.json";
import arAiCoach from "@/locales/ar/aiCoach.json";
import arUser from "@/locales/ar/user.json";
import arTime from "@/locales/ar/time.json";
import arFooter from "@/locales/ar/footer.json";
import arMisc from "@/locales/ar/misc.json";

// Define supported languages - TEMPORARILY showing only EN and FR
// Full list: ["en", "fr", "es", "ar"] - ES and AR ready but hidden until translations are complete
export const supportedLanguages = ["en", "fr"] as const;
export type SupportedLanguage = typeof supportedLanguages[number];

// Language configuration with native names
export const languageConfig: Record<SupportedLanguage, { nativeName: string; dir: "ltr" | "rtl" }> = {
  en: { nativeName: "English", dir: "ltr" },
  fr: { nativeName: "Français", dir: "ltr" }
  // Temporarily hidden until translations are complete:
  // es: { nativeName: "Español", dir: "ltr" },
  // ar: { nativeName: "العربية", dir: "rtl" }
};

// Date/Time formatting helpers
export const formatDate = (date: Date | string, language: SupportedLanguage, options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...options
  };
  return new Intl.DateTimeFormat(language, defaultOptions).format(dateObj);
};

export const formatTime = (date: Date | string, language: SupportedLanguage, options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  const defaultOptions: Intl.DateTimeFormatOptions = {
    hour: "2-digit",
    minute: "2-digit",
    ...options
  };
  return new Intl.DateTimeFormat(language, defaultOptions).format(dateObj);
};

export const formatRelativeTime = (date: Date | string, language: SupportedLanguage): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);
  
  const rtf = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  
  if (diffInSeconds < 60) return rtf.format(-diffInSeconds, "second");
  if (diffInSeconds < 3600) return rtf.format(-Math.floor(diffInSeconds / 60), "minute");
  if (diffInSeconds < 86400) return rtf.format(-Math.floor(diffInSeconds / 3600), "hour");
  if (diffInSeconds < 604800) return rtf.format(-Math.floor(diffInSeconds / 86400), "day");
  if (diffInSeconds < 2592000) return rtf.format(-Math.floor(diffInSeconds / 604800), "week");
  if (diffInSeconds < 31536000) return rtf.format(-Math.floor(diffInSeconds / 2592000), "month");
  return rtf.format(-Math.floor(diffInSeconds / 31536000), "year");
};

// Currency formatting helpers
export const formatCurrency = (amount: number, language: SupportedLanguage, currency: string = "USD"): string => {
  return new Intl.NumberFormat(language, {
    style: "currency",
    currency: currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  }).format(amount);
};

export const formatNumber = (num: number, language: SupportedLanguage, options?: Intl.NumberFormatOptions): string => {
  return new Intl.NumberFormat(language, options).format(num);
};

// Get initial language for SSR - MUST be deterministic
export const getInitialLanguage = (): SupportedLanguage => {
  // Server-side: always return English for consistent SSR
  if (typeof window === "undefined") {
    return "en";
  }
  
  // Client-side: detect from storage or browser
  try {
    const stored = localStorage.getItem("twl-language");
    if (stored && supportedLanguages.includes(stored as SupportedLanguage)) {
      return stored as SupportedLanguage;
    }
  } catch (e) {
    // Ignore localStorage errors
  }
  
  // Fallback to browser language
  const browserLang = navigator.language.split("-")[0];
  return supportedLanguages.includes(browserLang as SupportedLanguage) 
    ? (browserLang as SupportedLanguage) 
    : "en";
};

// Initialize i18next with all resources pre-loaded
i18n
  .use(initReactI18next)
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
      fr: { 
        common: frCommon,
        auth: frAuth,
        exercises: frExercises,
        home: frHome,
        pillars: frPillars,
        journeys: frJourneys,
        profile: frProfile,
        milestones: frMilestones,
        nav: frNav,
        settings: frSettings,
        aiCoach: frAiCoach,
        user: frUser,
        time: frTime,
        footer: frFooter,
        misc: frMisc
      },
      es: { 
        common: esCommon,
        auth: esAuth,
        exercises: esExercises,
        home: esHome,
        pillars: esPillars,
        journeys: esJourneys,
        profile: esProfile,
        milestones: esMilestones,
        nav: esNav,
        settings: esSettings,
        aiCoach: esAiCoach,
        user: esUser,
        time: esTime,
        footer: esFooter,
        misc: esMisc
      },
      ar: { 
        common: arCommon,
        auth: arAuth,
        exercises: arExercises,
        home: arHome,
        pillars: arPillars,
        journeys: arJourneys,
        profile: arProfile,
        milestones: arMilestones,
        nav: arNav,
        settings: arSettings,
        aiCoach: arAiCoach,
        user: arUser,
        time: arTime,
        footer: arFooter,
        misc: arMisc
      }
    },
    
    // CRITICAL: Always start with English on SSR to prevent hydration mismatch
    lng: "en",
    
    // Fallback language
    fallbackLng: "en",
    
    // Supported languages
    supportedLngs: supportedLanguages,
    
    // Default namespace - use "common" to allow dot notation without explicit namespace
    defaultNS: "common",
    
    // All available namespaces
    ns: ["common", "auth", "exercises", "home", "pillars", "journeys", "profile", "milestones", "nav", "settings", "aiCoach", "user", "time", "footer", "misc"],
    
    // Fallback to common namespace
    fallbackNS: "common",
    
    // Interpolation options
    interpolation: {
      escapeValue: false, // React already escapes values
      formatSeparator: ","
    },
    
    // React options
    react: {
      useSuspense: false, // Disable suspense for SSR compatibility
      bindI18n: "languageChanged loaded",
      bindI18nStore: "added",
      transEmptyNodeValue: "",
      transSupportBasicHtmlNodes: true,
      transKeepBasicHtmlNodesFor: ["br", "strong", "i", "p", "span"]
    },
    
    // Debug only in development
    debug: false,
    
    // Missing key handling
    saveMissing: false,
    missingKeyHandler: (lngs, ns, key) => {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[i18n] Missing translation - Language: ${lngs[0]}, Namespace: ${ns}, Key: ${key}`);
      }
    },
    
    // Key separator for nested translations
    keySeparator: ".",
    nsSeparator: ":",
    
    // Return options
    returnObjects: false,
    returnEmptyString: false,
    returnNull: false,
    
    // Load settings
    load: "currentOnly",
    preload: ["en"],
    
    // Namespace loading
    partialBundledLanguages: false,
  });

export default i18n;