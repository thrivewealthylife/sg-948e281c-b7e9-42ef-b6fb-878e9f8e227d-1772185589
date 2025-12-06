import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import en from "@/locales/en/common.json";
import fr from "@/locales/fr/common.json";
import es from "@/locales/es/common.json";
import ar from "@/locales/ar/common.json";

type Language = "en" | "fr" | "es" | "ar";
type Direction = "ltr" | "rtl";

const dictionaries: Record<Language, Record<string, any>> = {
  en,
  fr,
  es,
  ar
};

function getNested(obj: Record<string, any>, path: string): string | undefined {
  return path.split(".").reduce<any>((acc, key) => {
    if (acc && typeof acc === "object" && key in acc) return acc[key];
    return undefined;
  }, obj);
}

interface I18nContextValue {
  language: Language;
  dir: 'ltr' | 'rtl';
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number> | string, defaultValue?: string) => string;
  isRtl: boolean;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

interface I18nProviderProps {
  children: ReactNode;
  defaultLang?: Language;
}

export function I18nProvider({ children, defaultLang = "en" }: I18nProviderProps) {
  const [lang, setLangState] = useState<Language>(defaultLang);
  const [mounted, setMounted] = useState(false);
  const dir: Direction = lang === "ar" ? "rtl" : "ltr";
  const isRtl = dir === "rtl";

  // Mark as mounted on client-side only
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load language from localStorage only after mounting (client-side only)
  useEffect(() => {
    if (!mounted) return;
    if (typeof window === "undefined") return;
    
    const stored = window.localStorage.getItem("app_lang") as Language | null;
    if (stored && ["en", "fr", "es", "ar"].includes(stored)) {
      setLangState(stored);
    }
  }, [mounted]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLanguage = useCallback((newLang: Language) => {
    setLangState(newLang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("app_lang", newLang);
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number> | string, fallback?: string) => {
      const dict = dictionaries[lang] || dictionaries.en;
      const val = getNested(dict, key);
      
      // Handle fallback if val is missing
      if (typeof val !== "string") {
        // If the second arg was a string, treat it as fallback if not used for interpolation logic
        if (typeof params === 'string') return params; 
        return fallback ?? key;
      }

      let result: string = val;

      // Handle interpolation - CRITICAL FIX: Ensure we always return a string, never an object
      if (params && typeof params === 'object') {
        try {
          Object.entries(params).forEach(([k, v]) => {
            result = result.replace(new RegExp(`{{${k}}}`, "g"), String(v));
          });
        } catch (e) {
          // In case of any interpolation error, return the template string as is or simple fallback
          console.error("Interpolation error", e);
        }
      }

      // Final safety check - ensure we never return an object
      if (typeof result !== 'string') {
        return String(result || fallback || key);
      }
      
      return result;
    },
    [lang]
  );

  const value: I18nContextValue = useMemo(
    () => ({ language: lang, dir, setLanguage, t, isRtl }),
    [lang, dir, setLanguage, t, isRtl]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}