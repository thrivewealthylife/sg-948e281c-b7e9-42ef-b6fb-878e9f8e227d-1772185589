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

// Updated interface for clarity
interface I18nContextValue {
  language: Language;
  dir: Direction;
  changeLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number> | string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

interface I18nProviderProps {
  children: ReactNode;
  defaultLang?: Language;
}

export function I18nProvider({ children, defaultLang = "en" }: I18nProviderProps) {
  const [lang, setLangState] = useState<Language>(defaultLang);
  const dir: Direction = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("app_lang") as Language | null;
    if (stored && ["en", "fr", "es", "ar"].includes(stored)) {
      setLangState(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  // Renamed for clarity
  const changeLanguage = useCallback((newLang: Language) => {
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
        if (typeof params === 'string') return params; // params is fallback
        return fallback ?? key;
      }

      let result: string = val;

      // Handle interpolation
      if (params && typeof params === 'object') {
        Object.entries(params).forEach(([k, v]) => {
          result = result.replace(new RegExp(`{{${k}}}`, "g"), String(v));
        });
      }

      return result;
    },
    [lang]
  );

  // Updated value to match new interface
  const value: I18nContextValue = useMemo(
    () => ({ language: lang, dir, changeLanguage, t }),
    [lang, dir, changeLanguage, t]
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
